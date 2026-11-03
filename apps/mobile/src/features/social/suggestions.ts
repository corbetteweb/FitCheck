import { posts } from '../feed/posts.ts';
import { styleTagLabel, type StyleTag } from '../feed/styleTags.ts';

import type { CreatorProfile } from './creators.ts';

const SAMPLE_LIMIT = 3;

function list(labels: string[]) {
  return labels.length > 1 ? `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}` : labels[0] ?? '';
}

/** Style interests the member and the creator share, in the creator's order. */
export function sharedInterests(creator: CreatorProfile, interests: StyleTag[]) {
  return creator.styleTags.filter((tag) => interests.includes(tag));
}

/** One line saying why this creator is suggested. Based only on style tags they chose to show. */
export function suggestionReason(creator: CreatorProfile, interests: StyleTag[]) {
  if (creator.isOfficial) return 'From the Wearence team';
  const shared = sharedInterests(creator, interests);
  if (shared.length) return `You both like ${list(shared.slice(0, 2).map(styleTagLabel))}`;
  return `Posts about ${list(creator.styleTags.slice(0, 2).map(styleTagLabel))}`;
}

/** Creators who share more of the member's interests first; otherwise the original order. */
export function rankSuggestions(candidates: CreatorProfile[], interests: StyleTag[]) {
  return candidates
    .map((creator, index) => ({ creator, index, shared: sharedInterests(creator, interests).length }))
    .sort((a, b) => b.shared - a.shared || a.index - b.index)
    .map((item) => item.creator);
}

/**
 * Photos from a creator's published posts, for a glimpse of their style. Private profiles
 * show none until the member is approved to follow; removed posts never appear.
 */
export function suggestionSamples(creator: CreatorProfile, removedPostIds: string[] = []) {
  if (creator.visibility !== 'public') return [];
  const ids = posts
    .filter((post) => post.creatorId === creator.id && post.moderationStatus !== 'removed' && !removedPostIds.includes(post.id))
    .flatMap((post) => post.garmentAssetIds ?? []);
  return [...new Set(ids)].slice(0, SAMPLE_LIMIT);
}
