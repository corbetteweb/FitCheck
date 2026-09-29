import {
  brands,
  products,
  retailers,
  searchCatalog,
  storeLocations,
  type Brand,
  type Product,
  type Retailer,
  type StoreLocation,
} from './catalog';

export type CatalogSearchKind = 'brand' | 'retailer' | 'location' | 'product';

export type CatalogSearchParams = {
  kind: CatalogSearchKind;
  query: string;
  retailerId?: string;
  brandId?: string;
  category?: string;
  limit?: number;
};

export type CatalogSearchResult = Brand | Retailer | StoreLocation | Product;

const API_URL = process.env.EXPO_PUBLIC_CATALOG_API_URL?.replace(/\/$/, '');

export const catalogSearchMode = API_URL ? 'remote-with-local-fallback' : 'local';

function localSearch({ kind, query, retailerId, brandId, category, limit = 5 }: CatalogSearchParams): CatalogSearchResult[] {
  if (kind === 'brand') return searchCatalog(brands, query, limit);
  if (kind === 'retailer') return searchCatalog(retailers, query, limit);
  if (kind === 'location') {
    return searchCatalog(storeLocations.filter((item) => !retailerId || item.retailerId === retailerId), query, limit);
  }
  return searchCatalog(
    products.filter((item) => (!brandId || item.brandId === brandId) && (!category || item.category === category)),
    query,
    limit,
  );
}

/**
 * Search the canonical fashion catalog.
 * A configured API is preferred; local catalog data remains the offline/demo fallback.
 */
export async function searchCatalogService(params: CatalogSearchParams): Promise<CatalogSearchResult[]> {
  if (!params.query.trim()) return [];
  if (!API_URL) return localSearch(params);

  try {
    const search = new URLSearchParams({
      kind: params.kind,
      q: params.query.trim(),
      limit: String(params.limit || 5),
    });
    if (params.retailerId) search.set('retailerId', params.retailerId);
    if (params.brandId) search.set('brandId', params.brandId);
    if (params.category) search.set('category', params.category);

    const response = await fetch(`${API_URL}/catalog/search?${search.toString()}`);
    if (!response.ok) throw new Error(`Catalog search failed: ${response.status}`);
    const payload = await response.json() as { results?: CatalogSearchResult[] };
    return Array.isArray(payload.results) ? payload.results : [];
  } catch {
    return localSearch(params);
  }
}
