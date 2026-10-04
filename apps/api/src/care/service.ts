import { type CareProvider, type CareProviderCategory, filterCareProviders } from '@fitcheck/catalog';

import { ApiError } from '../http.ts';
import { buildOverpassQuery, type Place, placesFromNominatim, providersFromOverpass } from './osm.ts';

export type Fetcher = (url: string, init: { method?: string; headers: Record<string, string>; body?: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export type CareConfig = {
  overpassUrl: string;
  nominatimUrl: string;
  /** Identifies the app to OSM's services, as their usage policies require. */
  userAgent: string;
  /** How long an area's providers are reused before OSM is asked again. */
  providerTtlHours: number;
  /** Minimum gap between requests to OSM's services (Nominatim allows one a second). */
  minRequestGapMs: number;
};

export const DEFAULT_CARE_CONFIG: CareConfig = {
  overpassUrl: 'https://overpass-api.de/api/interpreter',
  nominatimUrl: 'https://nominatim.openstreetmap.org/search',
  userAgent: 'FitCheck/0.1',
  providerTtlHours: 24 * 7,
  minRequestGapMs: 1100,
};

export const MAX_RADIUS_KM = 25;
/** Areas are cached on a grid of this many degrees (about 5 km), so nearby searches share one OSM query. */
const CELL_DEGREES = 0.05;
/** Half the diagonal of a cell, so a search anywhere in it is covered. */
const CELL_MARGIN_KM = 4;
const PLACE_TTL_MS = 30 * 86_400_000;
const MAX_RESULTS = 50;
const MAX_CACHED_AREAS = 5000;

type CachedArea = { providers: CareProvider[]; fetchedAt: number; radiusKm: number };

/**
 * Local care providers from OpenStreetMap, cached per area so repeat searches never reach
 * OSM, and served stale (rather than failing) if OSM is unavailable.
 */
export class CareProviderService {
  private readonly areas = new Map<string, CachedArea>();
  private readonly pending = new Map<string, Promise<CachedArea>>();
  private readonly places = new Map<string, { places: Place[]; fetchedAt: number }>();
  private lastRequest = 0;

  private readonly fetcher: Fetcher;
  private readonly config: CareConfig;
  private readonly clock: () => Date;

  constructor(fetcher: Fetcher, config: CareConfig = DEFAULT_CARE_CONFIG, clock: () => Date = () => new Date()) {
    this.fetcher = fetcher;
    this.config = config;
    this.clock = clock;
  }

  /** Space out requests to OSM's free services, including ones made at the same moment. */
  private async politely<T>(request: () => Promise<T>) {
    const slot = Math.max(Date.now(), this.lastRequest + this.config.minRequestGapMs);
    this.lastRequest = slot;
    const wait = slot - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    return request();
  }

  private async upstream(url: string, init: { method?: string; body?: string; headers?: Record<string, string> } = {}) {
    const response = await this.politely(() => this.fetcher(url, { ...init, headers: { 'User-Agent': this.config.userAgent, Accept: 'application/json', ...init.headers } }));
    if (!response.ok) throw new ApiError(503, 'care_unavailable', `The provider directory is unavailable (${response.status}). Try again later.`);
    return response.json();
  }

  private async loadArea(key: string, latitude: number, longitude: number, radiusKm: number): Promise<CachedArea> {
    const body = await this.upstream(this.config.overpassUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(buildOverpassQuery(latitude, longitude, radiusKm * 1000))}`,
    });
    const area = { providers: providersFromOverpass(body, this.clock()), fetchedAt: this.clock().getTime(), radiusKm };
    this.areas.delete(key);
    this.areas.set(key, area);
    // Keep memory bounded: drop the least recently fetched areas.
    while (this.areas.size > MAX_CACHED_AREAS) this.areas.delete(this.areas.keys().next().value!);
    return area;
  }

  /** Providers within `radiusKm` of a point, nearest first. */
  async nearby(latitude: number, longitude: number, radiusKm: number, categories: CareProviderCategory[] = []) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      throw new ApiError(400, 'invalid_location', 'lat and lon must be a valid location.');
    }
    if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > MAX_RADIUS_KM) throw new ApiError(400, 'invalid_radius', `radiusKm must be more than 0 and at most ${MAX_RADIUS_KM}.`);

    const cellLat = Math.round(latitude / CELL_DEGREES) * CELL_DEGREES;
    const cellLon = Math.round(longitude / CELL_DEGREES) * CELL_DEGREES;
    const queryRadius = Math.ceil(radiusKm + CELL_MARGIN_KM);
    const key = `${cellLat.toFixed(2)},${cellLon.toFixed(2)}`;
    const cached = this.areas.get(key);
    const fresh = cached && cached.radiusKm >= queryRadius && this.clock().getTime() - cached.fetchedAt < this.config.providerTtlHours * 3_600_000;

    let area = fresh ? cached : undefined;
    if (!area) {
      const inFlight = this.pending.get(key) ?? this.loadArea(key, cellLat, cellLon, Math.max(queryRadius, cached?.radiusKm ?? 0)).finally(() => this.pending.delete(key));
      this.pending.set(key, inFlight);
      try {
        area = await inFlight;
      } catch (error) {
        // Serve what we had rather than nothing.
        if (!cached) throw error instanceof ApiError ? error : new ApiError(503, 'care_unavailable', 'The provider directory is unavailable. Try again later.');
        area = cached;
      }
    }
    const providers = filterCareProviders(area.providers, { latitude, longitude, radiusKm, categories }).slice(0, MAX_RESULTS);
    return { providers, retrievedAt: new Date(area.fetchedAt).toISOString() };
  }

  /** Look up a town, city or postcode. */
  async findPlaces(query: string) {
    const q = query.trim().replace(/\s+/g, ' ').slice(0, 100);
    if (q.length < 2) throw new ApiError(400, 'invalid_query', 'Enter a town, city or postcode.');
    const key = q.toLowerCase();
    const cached = this.places.get(key);
    if (cached && this.clock().getTime() - cached.fetchedAt < PLACE_TTL_MS) return cached.places;
    const url = `${this.config.nominatimUrl}?${new URLSearchParams({ q, format: 'jsonv2', limit: '5', addressdetails: '0' })}`;
    try {
      const places = placesFromNominatim(await this.upstream(url));
      this.places.set(key, { places, fetchedAt: this.clock().getTime() });
      return places;
    } catch (error) {
      if (cached) return cached.places;
      throw error instanceof ApiError ? error : new ApiError(503, 'care_unavailable', 'Place search is unavailable. Try again later.');
    }
  }
}
