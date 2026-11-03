import type { StyleTag } from '@/features/feed/styleTags';

import type { ProfileVisibility } from './followGraph';

export type CreatorProfile = {
  id: string;
  displayName: string;
  handle: string;
  location: string;
  bio: string;
  styleTags: StyleTag[];
  visibility: ProfileVisibility;
  /** Followers from outside this device's graph (demo data until the API provides counts). */
  baseFollowerCount: number;
  baseFollowingCount: number;
  isOfficial?: boolean;
  /** A professional role shown on suggestion cards, e.g. "Tailor". */
  role?: string;
};

/** The signed-in member. Replaced by the authenticated user id once auth exists. */
export const CURRENT_USER_ID = 'me';

// Demo community. Counts are illustrative; posts live in features/feed/posts.ts.
export const creators: CreatorProfile[] = [
  {
    id: 'creator-wearence',
    displayName: 'Wearence Editorial',
    handle: 'wearence',
    location: 'Everywhere',
    bio: 'Trends, garment stories, maker spotlights and care know-how from the Wearence team.',
    styleTags: ['craft'],
    visibility: 'public',
    baseFollowerCount: 1280,
    baseFollowingCount: 12,
    isOfficial: true,
  },
  {
    id: 'creator-maya',
    displayName: 'Maya',
    handle: 'maya.layers',
    location: 'Boston',
    bio: 'Thrift-first layering. Mending what I love so I can keep wearing it.',
    styleTags: ['vintage', 'layering'],
    visibility: 'public',
    baseFollowerCount: 342,
    baseFollowingCount: 88,
  },
  {
    id: 'creator-andre',
    displayName: 'Andre',
    handle: 'andre.workwear',
    location: 'Providence',
    bio: 'Workwear that gets better with age. Canvas, denim, boots.',
    styleTags: ['workwear', 'denim'],
    visibility: 'public',
    baseFollowerCount: 518,
    baseFollowingCount: 140,
  },
  {
    id: 'creator-noor',
    displayName: 'Noor',
    handle: 'noor.tailored',
    location: 'Montréal',
    bio: 'Tailoring, alterations and modest everyday dressing.',
    role: 'Tailor',
    styleTags: ['tailored', 'modest', 'minimalist'],
    visibility: 'private',
    baseFollowerCount: 96,
    baseFollowingCount: 61,
  },
];

export function findCreator(id?: string) {
  return id ? creators.find((creator) => creator.id === id) : undefined;
}

/** Creators every new member follows once; they can unfollow at any time. */
export function defaultFollowCreators() {
  return creators.filter((creator) => creator.isOfficial);
}
