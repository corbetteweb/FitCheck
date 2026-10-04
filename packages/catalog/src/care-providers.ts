export type CareProviderCategory =
  | 'tailor'
  | 'alterations'
  | 'dry_cleaner'
  | 'cobbler'
  | 'leather_repair'
  | 'textile_repair'
  | 'restoration'
  | 'specialty_care';

export type CareProvider = {
  id: string;
  name: string;
  categories: CareProviderCategory[];
  serviceSpecialties: string[];
  addressLine1?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  countryCode?: string;
  website?: string;
  phone?: string;
  latitude?: number;
  longitude?: number;
  source: {
    provider: string;
    sourceUrl?: string;
    retrievedAt?: string;
  };
  verification: 'unverified' | 'source_verified' | 'owner_verified';
};

export type CareProviderSearch = {
  categories?: CareProviderCategory[];
  city?: string;
  region?: string;
  countryCode?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
};

export const CARE_CATEGORY_LABELS: Record<CareProviderCategory, string> = {
  tailor: 'Tailor',
  alterations: 'Alterations',
  dry_cleaner: 'Dry cleaner',
  cobbler: 'Shoe repair',
  leather_repair: 'Leather repair',
  textile_repair: 'Textile repair',
  restoration: 'Restoration',
  specialty_care: 'Specialty care',
};

/** Great-circle distance in kilometres. */
export function distanceKm(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Seed providers are intentionally not hardcoded here. Discovery should ingest
 * current provider records from an approved local/business data source and cache
 * normalized CareProvider records. This avoids shipping stale businesses.
 */
/** Within the search area and categories, nearest first when a location is given. */
export function filterCareProviders(providers: CareProvider[], query: CareProviderSearch) {
  const categories = new Set(query.categories ?? []);
  const origin = query.latitude !== undefined && query.longitude !== undefined ? { latitude: query.latitude, longitude: query.longitude } : undefined;
  const away = (provider: CareProvider) => (origin && provider.latitude !== undefined && provider.longitude !== undefined ? distanceKm(origin, { latitude: provider.latitude, longitude: provider.longitude }) : Infinity);
  const matches = providers.filter((provider) => {
    if (categories.size && !provider.categories.some((category) => categories.has(category))) return false;
    if (query.city && provider.city?.toLowerCase() !== query.city.toLowerCase()) return false;
    if (query.region && provider.region?.toLowerCase() !== query.region.toLowerCase()) return false;
    if (query.countryCode && provider.countryCode?.toLowerCase() !== query.countryCode.toLowerCase()) return false;
    if (query.latitude !== undefined && query.longitude !== undefined && query.radiusKm !== undefined) {
      if (provider.latitude === undefined || provider.longitude === undefined) return false;
      if (distanceKm({ latitude: query.latitude, longitude: query.longitude }, { latitude: provider.latitude, longitude: provider.longitude }) > query.radiusKm) return false;
    }
    return true;
  });
  return origin ? matches.sort((a, b) => away(a) - away(b)) : matches;
}
