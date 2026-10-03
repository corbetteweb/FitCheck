import { useEffect, useMemo, useState } from 'react';

import { type CatalogSearchParams, type CatalogSearchResult, catalogSearchMode, searchCatalogService, searchLocalCatalog } from './catalogService';

const DEBOUNCE_MS = 200;

/**
 * Autocomplete suggestions for one catalog field. Local seed matches show immediately so
 * typing never waits on the network; API results replace them once they arrive.
 */
export function useCatalogSearch<T extends CatalogSearchResult = CatalogSearchResult>({ kind, query, retailerId, brandId, category, limit }: CatalogSearchParams): T[] {
  const params = useMemo(() => ({ kind, query, retailerId, brandId, category, limit }), [kind, query, retailerId, brandId, category, limit]);
  const localResults = useMemo(() => searchLocalCatalog(params), [params]);
  const [remote, setRemote] = useState<{ params: CatalogSearchParams; results: CatalogSearchResult[] }>();

  useEffect(() => {
    if (catalogSearchMode === 'local' || !params.query.trim()) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchCatalogService(params, controller.signal)
        .then(({ results }) => setRemote({ params, results }))
        .catch(() => undefined);
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [params]);

  return (remote?.params === params ? remote.results : localResults) as T[];
}
