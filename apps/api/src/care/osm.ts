import type { CareProvider, CareProviderCategory } from '@fitcheck/catalog';

/**
 * OpenStreetMap is the source for local care providers (docs/care-providers.md). Data is
 * © OpenStreetMap contributors under the ODbL, so every response carries attribution.
 */
export const OSM_ATTRIBUTION = { text: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright' };

type Tags = Record<string, string>;
export type OverpassElement = { type: 'node' | 'way' | 'relation'; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Tags };

/** OSM tags that mark a clothing-care business (see the OSM wiki for each tag). */
const SELECTORS = [
  '["shop"="tailor"]',
  '["craft"="tailor"]',
  '["craft"="dressmaker"]',
  '["craft"="shoemaker"]',
  '["shop"="shoe_repair"]',
  '["shop"="dry_cleaning"]',
  '["shop"="laundry"]["dry_cleaning"="yes"]',
];

/** One Overpass query for every care-provider tag within `radiusMeters` of a point. */
export function buildOverpassQuery(latitude: number, longitude: number, radiusMeters: number) {
  const around = `(around:${Math.round(radiusMeters)},${latitude.toFixed(5)},${longitude.toFixed(5)})`;
  return `[out:json][timeout:25];(${SELECTORS.map((selector) => `nwr${selector}${around};`).join('')});out center tags;`;
}

export function categoriesForTags(tags: Tags): CareProviderCategory[] {
  const categories = new Set<CareProviderCategory>();
  if (tags.shop === 'tailor' || tags.craft === 'tailor') {
    categories.add('tailor');
    if (tags['tailor:alteration_service'] !== 'no') categories.add('alterations');
  }
  if (tags.craft === 'dressmaker') categories.add('alterations');
  if (tags.craft === 'shoemaker' || tags.shop === 'shoe_repair') categories.add('cobbler');
  if (tags.shop === 'dry_cleaning' || (tags.shop === 'laundry' && tags.dry_cleaning === 'yes')) categories.add('dry_cleaner');
  return [...categories];
}

function specialtiesFor(tags: Tags) {
  const specialties: string[] = [];
  if (tags['tailor:alteration_service'] === 'yes') specialties.push('alterations');
  if (tags['tailor:bespoke_tailoring'] === 'yes') specialties.push('bespoke tailoring');
  if (tags.dry_cleaning === 'yes' && tags.shop !== 'dry_cleaning') specialties.push('dry cleaning');
  return specialties;
}

function webUrl(value?: string) {
  if (!value) return undefined;
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    return new URL(url).protocol.startsWith('http') ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Normalize Overpass results; unnamed or unlocated places are skipped. */
export function providersFromOverpass(body: unknown, retrievedAt: Date): CareProvider[] {
  const elements = (body && typeof body === 'object' && Array.isArray((body as { elements?: unknown }).elements) ? (body as { elements: OverpassElement[] }).elements : []);
  const seen = new Set<string>();
  return elements.flatMap((element): CareProvider[] => {
    const tags = element.tags ?? {};
    const name = tags.name?.trim();
    const latitude = element.lat ?? element.center?.lat;
    const longitude = element.lon ?? element.center?.lon;
    const categories = categoriesForTags(tags);
    const id = `osm:${element.type}/${element.id}`;
    if (!name || latitude === undefined || longitude === undefined || !categories.length || seen.has(id)) return [];
    seen.add(id);
    const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
    const website = webUrl(tags.website ?? tags['contact:website']);
    const phone = tags.phone ?? tags['contact:phone'];
    return [{
      id,
      name,
      categories,
      serviceSpecialties: specialtiesFor(tags),
      ...(street ? { addressLine1: street } : {}),
      ...(tags['addr:city'] ? { city: tags['addr:city'] } : {}),
      ...(tags['addr:state'] ? { region: tags['addr:state'] } : {}),
      ...(tags['addr:postcode'] ? { postalCode: tags['addr:postcode'] } : {}),
      ...(tags['addr:country'] ? { countryCode: tags['addr:country'] } : {}),
      ...(website ? { website } : {}),
      ...(phone ? { phone } : {}),
      latitude,
      longitude,
      source: { provider: 'openstreetmap', sourceUrl: `https://www.openstreetmap.org/${element.type}/${element.id}`, retrievedAt: retrievedAt.toISOString() },
      verification: 'unverified',
    }];
  });
}

export type Place = { label: string; latitude: number; longitude: number };

/** Normalize Nominatim (jsonv2) search results. */
export function placesFromNominatim(body: unknown): Place[] {
  if (!Array.isArray(body)) return [];
  return body.flatMap((item): Place[] => {
    const entry = (item ?? {}) as Record<string, unknown>;
    const latitude = Number(entry.lat);
    const longitude = Number(entry.lon);
    const label = typeof entry.display_name === 'string' ? entry.display_name : '';
    return label && Number.isFinite(latitude) && Number.isFinite(longitude) ? [{ label, latitude, longitude }] : [];
  });
}
