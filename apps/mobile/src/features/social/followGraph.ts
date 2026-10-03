/**
 * Follow relationships between members. Kept free of React and storage so the same rules
 * can move to the API unchanged.
 *
 * A follow request to a private profile is stored as `pending` and only counts once the
 * creator approves it, so private-profile approval needs no change to this model.
 */
export type ProfileVisibility = 'public' | 'private';
export type FollowStatus = 'active' | 'pending';
export type RelationshipStatus = FollowStatus | 'none';

export type Follow = {
  followerId: string;
  followeeId: string;
  status: FollowStatus;
  createdAt: string;
};

export type FollowGraph = Follow[];

export type FollowTarget = { id: string; visibility: ProfileVisibility };

function findFollow(graph: FollowGraph, followerId: string, followeeId: string) {
  return graph.find((follow) => follow.followerId === followerId && follow.followeeId === followeeId);
}

export function relationshipStatus(graph: FollowGraph, followerId: string, followeeId: string): RelationshipStatus {
  return findFollow(graph, followerId, followeeId)?.status ?? 'none';
}

/** Follow a public profile, or request to follow a private one. Repeating it changes nothing. */
export function follow(graph: FollowGraph, followerId: string, target: FollowTarget, now = new Date()): FollowGraph {
  if (followerId === target.id || findFollow(graph, followerId, target.id)) return graph;
  return [...graph, { followerId, followeeId: target.id, status: target.visibility === 'private' ? 'pending' : 'active', createdAt: now.toISOString() }];
}

/** Unfollow, or withdraw a pending request. */
export function unfollow(graph: FollowGraph, followerId: string, followeeId: string): FollowGraph {
  return findFollow(graph, followerId, followeeId)
    ? graph.filter((item) => !(item.followerId === followerId && item.followeeId === followeeId))
    : graph;
}

/** Creator-side approval of a pending request. */
export function approveFollow(graph: FollowGraph, followerId: string, followeeId: string): FollowGraph {
  return graph.map((item) => (item.followerId === followerId && item.followeeId === followeeId && item.status === 'pending' ? { ...item, status: 'active' } : item));
}

/** Followers recorded in this graph; pending requests never count. */
export function followerCount(graph: FollowGraph, userId: string): number {
  return graph.filter((item) => item.followeeId === userId && item.status === 'active').length;
}

export function followingCount(graph: FollowGraph, userId: string): number {
  return graph.filter((item) => item.followerId === userId && item.status === 'active').length;
}

export function followingIds(graph: FollowGraph, userId: string): string[] {
  return graph.filter((item) => item.followerId === userId && item.status === 'active').map((item) => item.followeeId);
}
