import {
  type CatalogSearchParams,
  type CatalogSearchResult,
  MAX_SEARCH_LIMIT,
  searchCatalogEntities,
} from '@fitcheck/catalog';

export type { CatalogSearchKind, CatalogSearchParams, CatalogSearchResult } from '@fitcheck/catalog';

const API_URL = process.env.EXPO_PUBLIC_CATALOG_API_URL?.replace(/\/$/, '');
const REQUEST_TIMEOUT_MS = 4000;

export const catalogSearchMode = API_URL ? 'remote-with-local-fallback' : 'local';

export type CatalogSearchSource = 'remote' | 'local';
export type CatalogSearchResponse = { results: CatalogSearchResult[]; source: CatalogSearchSource };

/** Instant on-device search over the bundled seed catalog. */
export function searchLocalCatalog(params: CatalogSearchParams): CatalogSearchResult[] {
  return searchCatalogEntities(params);
}

function isCatalogResult(value: unknown): value is CatalogSearchResult {
  return typeof value === 'object' && value !== null
    && typeof (value as { id?: unknown }).id === 'string'
    && typeof (value as { name?: unknown }).name === 'string';
}

/**
 * Search the canonical fashion catalog.
 * The API is the primary source when EXPO_PUBLIC_CATALOG_API_URL is configured; the bundled
 * seed catalog answers when it is not, or when the request fails, times out, or is malformed.
 */
export async function searchCatalogService(params: CatalogSearchParams, signal?: AbortSignal): Promise<CatalogSearchResponse> {
  if (!params.query.trim()) return { results: [], source: 'local' };
  if (!API_URL) return { results: searchLocalCatalog(params), source: 'local' };

  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort);
  const timeout = setTimeout(abort, REQUEST_TIMEOUT_MS);

  try {
    const search = new URLSearchParams({
      kind: params.kind,
      q: params.query.trim(),
      limit: String(Math.min(params.limit || 5, MAX_SEARCH_LIMIT)),
    });
    if (params.retailerId) search.set('retailerId', params.retailerId);
    if (params.brandId) search.set('brandId', params.brandId);
    if (params.category) search.set('category', params.category);

    const response = await fetch(`${API_URL}/catalog/search?${search.toString()}`, { signal: controller.signal });
    if (!response.ok) throw new Error(`Catalog search failed: ${response.status}`);
    const payload = await response.json() as { results?: unknown };
    if (!Array.isArray(payload.results)) throw new Error('Catalog search returned an unexpected response.');
    return { results: payload.results.filter(isCatalogResult), source: 'remote' };
  } catch (error) {
    if (signal?.aborted) throw error;
    return { results: searchLocalCatalog(params), source: 'local' };
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}
