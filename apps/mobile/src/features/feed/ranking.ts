import type { Post } from './posts.ts';
import { type StyleTag, styleTagLabel } from './styleTags.ts';

/**
 * Feed ranking from explicit signals only: declared style interests and follows. Nothing
 * here infers traits about a member from what they view or wear.
 */
export type RankingSignals = {
  interests: StyleTag[];
  followingIds: string[];
  /** Used for recency; injectable for tests. */
  now?: Date;
};

export type RecommendationReason =
  | { type: 'following'; creatorId: string }
  | { type: 'interest'; tags: StyleTag[] }
  | { type: 'discovery' }
  | { type: 'recent' };

export type RankedPost = { post: Post; score: number; reason: RecommendationReason };

const WEIGHTS = {
  following: 3,
  interestMatch: 2,
  maxInterestMatches: 2,
  /** Reduces, never removes: unrelated posts sink but stay in the list. */
  unrelatedPenalty: -2,
  recencyPerDay: -0.05,
  maxRecencyPenalty: -1.5,
};

/** Every Nth slot goes to the best post outside the member's interests, for serendipity. */
export const DISCOVERY_EVERY = 4;

function daysOld(post: Post, now: Date) {
  return Math.max(0, (now.getTime() - new Date(post.publishedAt).getTime()) / 86_400_000);
}

export function scorePost(post: Post, { interests, followingIds, now = new Date() }: RankingSignals): RankedPost {
  const matches = post.styleTags.filter((tag) => interests.includes(tag));
  const isFollowed = followingIds.includes(post.creatorId);
  const hasInterests = interests.length > 0;

  let score = Math.max(WEIGHTS.maxRecencyPenalty, daysOld(post, now) * WEIGHTS.recencyPerDay);
  if (isFollowed) score += WEIGHTS.following;
  score += Math.min(matches.length, WEIGHTS.maxInterestMatches) * WEIGHTS.interestMatch;
  if (hasInterests && !matches.length) score += WEIGHTS.unrelatedPenalty;

  const reason: RecommendationReason = matches.length
    ? { type: 'interest', tags: matches }
    : isFollowed
      ? { type: 'following', creatorId: post.creatorId }
      : hasInterests ? { type: 'discovery' } : { type: 'recent' };
  return { post, score, reason };
}

/**
 * Rank posts best first. With interests set, every DISCOVERY_EVERY-th slot is given to the
 * highest-scoring post that matches none of them, so the feed never narrows to one style.
 */
export function rankPosts(posts: Post[], signals: RankingSignals): RankedPost[] {
  const scored = posts.map((post) => scorePost(post, signals))
    .sort((a, b) => b.score - a.score || b.post.publishedAt.localeCompare(a.post.publishedAt));
  if (!signals.interests.length) return scored;

  const related = scored.filter((item) => item.reason.type === 'interest');
  const other = scored.filter((item) => item.reason.type !== 'interest');
  const ranked: RankedPost[] = [];
  while (related.length || other.length) {
    const takeOther = (ranked.length + 1) % DISCOVERY_EVERY === 0 || !related.length;
    const next = takeOther ? other.shift() ?? related.shift() : related.shift() ?? other.shift();
    if (next) ranked.push(next);
  }
  return ranked;
}

/** Short, honest explanation of why a post is shown. */
export function describeReason(reason: RecommendationReason, creatorName?: string): string {
  switch (reason.type) {
    case 'interest':
      return `Because you like ${reason.tags.map(styleTagLabel).join(' and ')}`;
    case 'following':
      return `Because you follow ${creatorName ?? 'this creator'}`;
    case 'discovery':
      return 'Something different from your usual styles';
    default:
      return 'Recently posted';
  }
}
