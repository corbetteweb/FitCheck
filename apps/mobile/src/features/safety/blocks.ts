import { type FollowGraph, unfollow } from '../social/followGraph.ts';

/** Matches the Block record in docs/data-model.md. */
export type Block = { blockerUserId: string; blockedUserId: string; createdAt: string };

export function isBlocking(blocks: Block[], blockerUserId: string, blockedUserId: string) {
  return blocks.some((block) => block.blockerUserId === blockerUserId && block.blockedUserId === blockedUserId);
}

/** True when either account has blocked the other. Discovery and interaction checks use this. */
export function isBlockedEitherWay(blocks: Block[], a: string, b: string) {
  return isBlocking(blocks, a, b) || isBlocking(blocks, b, a);
}

/**
 * Block an account: record the block and remove follows (and pending requests) in both
 * directions. Nothing is sent to the blocked account.
 */
export function block(state: { blocks: Block[]; follows: FollowGraph }, blockerUserId: string, blockedUserId: string, now = new Date()) {
  if (blockerUserId === blockedUserId || isBlocking(state.blocks, blockerUserId, blockedUserId)) return state;
  return {
    blocks: [...state.blocks, { blockerUserId, blockedUserId, createdAt: now.toISOString() }],
    follows: unfollow(unfollow(state.follows, blockerUserId, blockedUserId), blockedUserId, blockerUserId),
  };
}

/** Unblocking does not restore follows; either side can follow again if they choose. */
export function unblock(blocks: Block[], blockerUserId: string, blockedUserId: string) {
  return blocks.filter((item) => !(item.blockerUserId === blockerUserId && item.blockedUserId === blockedUserId));
}

export type Interaction = 'follow' | 'comment' | 'react' | 'message' | 'view-profile-content';

/**
 * Single gate for every interaction between two accounts, including surfaces that do not
 * exist yet (comments, reactions, messages), so they inherit blocking when they are built.
 */
export function canInteract(blocks: Block[], actorId: string, targetId: string, _interaction: Interaction) {
  return actorId !== targetId ? !isBlockedEitherWay(blocks, actorId, targetId) : true;
}
