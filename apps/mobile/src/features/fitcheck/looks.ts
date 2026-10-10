import { garmentName, type PublishedFitCheck } from './outfits.ts';

export const MAX_LOOK_TITLE = 80;

export function lookTitle(fit: PublishedFitCheck) {
  return fit.title?.trim() || (fit.garments[0] ? garmentName(fit.garments[0]) : 'Outfit');
}

export function renameLook(looks: PublishedFitCheck[], id: string, title: string) {
  const value = title.trim().slice(0, MAX_LOOK_TITLE);
  return looks.map((look) => look.id === id ? { ...look, title: value || undefined } : look);
}

/** One chosen favorite in each closet; other closets are untouched. */
export function favoriteLook(looks: PublishedFitCheck[], id: string, favorite: boolean) {
  const target = looks.find((look) => look.id === id);
  if (!target) return looks;
  return looks.map((look) => look.id === id ? { ...look, isFavorite: favorite }
    : favorite && look.closetId === target.closetId && look.isFavorite ? { ...look, isFavorite: false } : look);
}

export function lookViews(look: PublishedFitCheck) {
  return Number.isSafeInteger(look.viewCount) && (look.viewCount ?? 0) > 0 ? look.viewCount! : 0;
}

export function viewedLook(looks: PublishedFitCheck[], id: string) {
  return looks.map((look) => look.id === id ? { ...look, viewCount: Math.min(Number.MAX_SAFE_INTEGER, lookViews(look) + 1) } : look);
}

export type FeaturedLook = { fit: PublishedFitCheck; labels: string[] };

/** Exactly three unique features when possible. Inputs are already scoped to the active closet. */
export function featuredLooks(looks: PublishedFitCheck[], interests: readonly string[] = []): FeaturedLook[] {
  if (!looks.length) return [];
  const result: FeaturedLook[] = [];
  const add = (fit: PublishedFitCheck, label: string) => {
    const existing = result.find((item) => item.fit.id === fit.id);
    if (existing) existing.labels.push(label);
    else result.push({ fit, labels: [label] });
  };
  const mostViewed = [...looks].sort((a, b) => lookViews(b) - lookViews(a) || b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id))[0];
  add(mostViewed, lookViews(mostViewed) ? 'Most viewed' : 'Latest look');
  const favorite = looks.find((look) => look.isFavorite);
  if (favorite) add(favorite, 'Favorite');
  const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const score = (look: PublishedFitCheck) => {
    const tags = ' ' + normalized(look.garments.map((garment) => garment.styleTags || '').join(' ')) + ' ';
    return interests.filter((interest) => tags.includes(' ' + normalized(interest) + ' ')).length;
  };
  const suggestions = looks.filter((look) => !result.some((item) => item.fit.id === look.id))
    .sort((a, b) => score(b) - score(a) || lookViews(a) - lookViews(b) || b.publishedAt.localeCompare(a.publishedAt) || a.id.localeCompare(b.id));
  for (const fit of suggestions) {
    if (result.length >= 3) break;
    add(fit, 'Suggested');
  }
  return result;
}
