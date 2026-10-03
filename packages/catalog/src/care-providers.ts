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

/**
 * Seed providers are intentionally not hardcoded here. Discovery should ingest
 * current provider records from an approved local/business data source and cache
 * normalized CareProvider records. This avoids shipping stale businesses.
 */
export function filterCareProviders(providers: CareProvider[], query: CareProviderSearch) {
  const categories = new Set(query.categories ?? []);
  return providers.filter((provider) => {
    if (categories.size && !provider.categories.some((category) => categories.has(category))) return false;
    if (query.city && provider.city?.toLowerCase() !== query.city.toLowerCase()) return false;
    if (query.region && provider.region?.toLowerCase() !== query.region.toLowerCase()) return false;
    if (query.countryCode && provider.countryCode?.toLowerCase() !== query.countryCode.toLowerCase()) return false;
    return true;
  });
}
