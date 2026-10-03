import { brands, makers, products, retailers, storeLocations } from './data.ts';
import type { CatalogEntityStatus, CatalogSearchParams, CatalogSearchResult } from './types.ts';

const SEARCHABLE_STATUSES: CatalogEntityStatus[] = ['verified', 'unverified'];
export const MAX_SEARCH_LIMIT = 20;

/**
 * Canonical form for matching: accents folded, case dropped, "&" read as "and",
 * apostrophes and dots removed, every other run of punctuation treated as a space.
 * "FACE À FACE", "Face-a-Face" and "face a face" all normalize to "face a face".
 */
export function normalizeCatalogText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’`.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function compact(value: string) {
  return value.replace(/ /g, '');
}

/** Levenshtein distance, bailing out once `max` is exceeded. */
function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, current[j]);
    }
    if (rowMin > max) return max + 1;
    previous = current;
  }
  return previous[b.length];
}

/**
 * Score how well one catalog value matches the query; 0 means no match.
 * Exact > prefix > word prefix > substring > near-miss spelling.
 */
function scoreValue(value: string, query: string): number {
  const text = normalizeCatalogText(value);
  const flat = compact(text);
  const flatQuery = compact(query);
  if (text === query || flat === flatQuery) return 100;
  if (text.startsWith(query) || flat.startsWith(flatQuery)) return 80;
  if (` ${text}`.includes(` ${query}`)) return 60;
  if (flat.includes(flatQuery)) return 40;
  if (flatQuery.length >= 4) {
    const tolerance = flatQuery.length >= 8 ? 2 : 1;
    const candidates = [flat, ...text.split(' ')];
    if (candidates.some((candidate) => editDistance(candidate.slice(0, flatQuery.length + tolerance), flatQuery, tolerance) <= tolerance
      || editDistance(candidate, flatQuery, tolerance) <= tolerance)) return 20;
  }
  return 0;
}

type Searchable = { name: string; aliases?: string[]; status?: CatalogEntityStatus };

export type RankOptions<T> = {
  limit?: number;
  /** Extra points for items that fit the surrounding context (category, retailer). */
  boost?: (item: T) => number;
};

export function rankCatalog<T extends Searchable>(items: T[], query: string, { limit = 5, boost }: RankOptions<T> = {}): T[] {
  const needle = normalizeCatalogText(query);
  if (!needle) return [];

  return items
    .filter((item) => !item.status || SEARCHABLE_STATUSES.includes(item.status))
    .map((item) => {
      const nameScore = scoreValue(item.name, needle);
      // Aliases match slightly below the canonical name so the canonical spelling wins ties.
      const aliasScore = Math.max(0, ...(item.aliases || []).map((alias) => scoreValue(alias, needle) - 5));
      const score = Math.max(nameScore, aliasScore);
      return { item, score: score > 0 ? score + (boost?.(item) || 0) : 0 };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, Math.max(1, Math.min(limit, MAX_SEARCH_LIMIT)))
    .map(({ item }) => item);
}

/** Backwards-compatible plain search used by older callers. */
export function searchCatalog<T extends Searchable>(items: T[], query: string, limit = 5): T[] {
  return rankCatalog(items, query, { limit });
}

/**
 * Search one kind of catalog entity. This is the single implementation behind both the
 * API's /catalog/search endpoint and the app's offline fallback, so results match.
 */
export function searchCatalogEntities({ kind, query, retailerId, brandId, category, limit = 5 }: CatalogSearchParams): CatalogSearchResult[] {
  if (kind === 'brand') {
    const retailer = retailerId ? retailers.find((item) => item.id === retailerId) : undefined;
    return rankCatalog([...brands, ...makers], query, {
      limit,
      boost: (item) => (category && item.categories.some((value) => value === category) ? 10 : 0)
        + (retailer?.brandIds.includes(item.id) ? 10 : 0),
    });
  }
  if (kind === 'retailer') {
    return rankCatalog(retailers, query, {
      limit,
      boost: (item) => (brandId && item.brandIds.includes(brandId) ? 10 : 0),
    });
  }
  if (kind === 'location') {
    return rankCatalog(storeLocations.filter((item) => !retailerId || item.retailerId === retailerId), query, { limit });
  }
  return rankCatalog(
    products.filter((item) => (!brandId || item.brandId === brandId) && (!category || item.category === category)),
    query,
    { limit },
  );
}
