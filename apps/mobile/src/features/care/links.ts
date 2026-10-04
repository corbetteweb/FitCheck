import type { CareProvider, CareProviderCategory } from '@fitcheck/catalog';

/**
 * "More details" opens a Google search for the business in the browser. It needs no API
 * key, and Google's listing usually shows current hours, reviews and photos.
 */
export function googleSearchUrl(provider: Pick<CareProvider, 'name' | 'addressLine1' | 'city' | 'region'>) {
  const query = [provider.name, provider.addressLine1, provider.city, provider.region].filter(Boolean).join(' ');
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function telUrl(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** Distance in both units, since members are in metric and imperial countries. */
export function formatDistance(km: number) {
  const miles = km * 0.621371;
  const kmText = km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
  return `${kmText} (${miles < 0.1 ? '<0.1' : miles.toFixed(1)} mi)`;
}

export function addressLine(provider: Pick<CareProvider, 'addressLine1' | 'city' | 'region' | 'postalCode'>) {
  return [provider.addressLine1, provider.city, [provider.region, provider.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ');
}

/** Filters offered on the screen; each covers the OSM categories members think of together. */
export const CARE_FILTERS: { id: string; label: string; categories: CareProviderCategory[] }[] = [
  { id: 'all', label: 'All', categories: [] },
  { id: 'tailoring', label: 'Tailoring & alterations', categories: ['tailor', 'alterations'] },
  { id: 'shoes', label: 'Shoe & leather repair', categories: ['cobbler', 'leather_repair'] },
  { id: 'cleaning', label: 'Dry cleaning', categories: ['dry_cleaner'] },
];

export function filterForCategories(categories: CareProviderCategory[]) {
  return CARE_FILTERS.find((filter) => filter.categories.length && categories.some((category) => filter.categories.includes(category))) ?? CARE_FILTERS[0];
}
