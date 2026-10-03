import type { Block } from '../safety/blocks.ts';

import { follow, type FollowGraph, type FollowTarget } from './followGraph.ts';

export const SOCIAL_STORAGE_VERSION = 3;

export type SocialState = {
  follows: FollowGraph;
  /** Default follows are applied once per account; after that, unfollowing sticks. */
  defaultsApplied: boolean;
  blocks: Block[];
};

export const EMPTY_SOCIAL_STATE: SocialState = { follows: [], defaultsApplied: false, blocks: [] };

/** Read any stored version; null means nothing usable was stored. */
export function parseSocialState(serialized: string | null): SocialState | null {
  if (!serialized) return null;
  try {
    const parsed = JSON.parse(serialized) as { version?: number; follows?: unknown; defaultsApplied?: unknown; blocks?: unknown };
    if (!Array.isArray(parsed.follows)) return null;
    const follows = parsed.follows as FollowGraph;
    // v1 predates default follows, so those members still receive them once; v1 and v2 predate blocks.
    if (parsed.version === 1) return { follows, defaultsApplied: false, blocks: [] };
    if (parsed.version === 2) return { follows, defaultsApplied: parsed.defaultsApplied === true, blocks: [] };
    if (parsed.version === SOCIAL_STORAGE_VERSION) {
      return { follows, defaultsApplied: parsed.defaultsApplied === true, blocks: Array.isArray(parsed.blocks) ? parsed.blocks as Block[] : [] };
    }
    return null;
  } catch {
    return null;
  }
}

export function serializeSocialState(state: SocialState) {
  return JSON.stringify({ version: SOCIAL_STORAGE_VERSION, ...state });
}

export function applyDefaultFollows(state: SocialState, userId: string, defaults: FollowTarget[], now = new Date()): SocialState {
  if (state.defaultsApplied) return state;
  return {
    ...state,
    follows: defaults.reduce((graph, target) => follow(graph, userId, target, now), state.follows),
    defaultsApplied: true,
  };
}
