import type { ProfileVisibility } from './followGraph';

export type CreatorLook = { id: string; title: string; description: string; reaction: string };

export type CreatorProfile = {
  id: string;
  displayName: string;
  handle: string;
  location: string;
  bio: string;
  styleTags: string[];
  visibility: ProfileVisibility;
  /** Followers from outside this device's graph (demo data until the API provides counts). */
  baseFollowerCount: number;
  baseFollowingCount: number;
  looks: CreatorLook[];
  isOfficial?: boolean;
};

/** The signed-in member. Replaced by the authenticated user id once auth exists. */
export const CURRENT_USER_ID = 'me';

// Demo community. Counts and looks are illustrative.
export const creators: CreatorProfile[] = [
  {
    id: 'creator-wearence',
    displayName: 'Wearence Editorial',
    handle: 'wearence',
    location: 'Everywhere',
    bio: 'Trends, garment stories, maker spotlights and care know-how from the Wearence team.',
    styleTags: ['editorial', 'care', 'makers'],
    visibility: 'public',
    baseFollowerCount: 1280,
    baseFollowingCount: 12,
    isOfficial: true,
    looks: [
      { id: 'look-wearence-1', title: 'The life of a wool coat', description: 'How a well-made coat is cared for, repaired and passed on.', reaction: 'Worth keeping · 96' },
    ],
  },
  {
    id: 'creator-maya',
    displayName: 'Maya',
    handle: 'maya.layers',
    location: 'Boston',
    bio: 'Thrift-first layering. Mending what I love so I can keep wearing it.',
    styleTags: ['vintage', 'layering', 'thrifted'],
    visibility: 'public',
    baseFollowerCount: 342,
    baseFollowingCount: 88,
    looks: [
      { id: 'look-maya-1', title: 'Vintage layers for a cool evening', description: 'Thrifted wool blazer · repaired denim · leather loafers', reaction: 'Great reuse · 24' },
    ],
  },
  {
    id: 'creator-andre',
    displayName: 'Andre',
    handle: 'andre.workwear',
    location: 'Providence',
    bio: 'Workwear that gets better with age. Canvas, denim, boots.',
    styleTags: ['workwear', 'denim', 'heritage'],
    visibility: 'public',
    baseFollowerCount: 518,
    baseFollowingCount: 140,
    looks: [
      { id: 'look-andre-1', title: 'Workwear that gets better with age', description: 'Canvas chore coat · heavyweight tee · selvedge denim', reaction: 'Great fit · 18' },
    ],
  },
  {
    id: 'creator-noor',
    displayName: 'Noor',
    handle: 'noor.tailored',
    location: 'Montréal',
    bio: 'Tailoring, alterations and modest everyday dressing.',
    styleTags: ['tailored', 'modest', 'minimal'],
    visibility: 'private',
    baseFollowerCount: 96,
    baseFollowingCount: 61,
    looks: [],
  },
];

export function findCreator(id?: string) {
  return id ? creators.find((creator) => creator.id === id) : undefined;
}
