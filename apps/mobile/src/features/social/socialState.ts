import { follow, type FollowGraph, type FollowTarget } from './followGraph.ts';

export const SOCIAL_STORAGE_VERSION = 2;

export type SocialState = {
  follows: FollowGraph;
  /** Default follows are applied once per account; after that, unfollowing sticks. */
  defaultsApplied: boolean;
};

export const EMPTY_SOCIAL_STATE: SocialState = { follows: [], defaultsApplied: false };

/** Read any stored version; null means nothing usable was stored. */
export function parseSocialState(serialized: string | null): SocialState | null {
  if (!serialized) return null;
  try {
    const parsed = JSON.parse(serialized) as { version?: number; follows?: unknown; defaultsApplied?: unknown };
    if (!Array.isArray(parsed.follows)) return null;
    // v1 predates default follows, so those members still receive them once.
    if (parsed.version === 1) return { follows: parsed.follows as FollowGraph, defaultsApplied: false };
    if (parsed.version === SOCIAL_STORAGE_VERSION) return { follows: parsed.follows as FollowGraph, defaultsApplied: parsed.defaultsApplied === true };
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
    follows: defaults.reduce((graph, target) => follow(graph, userId, target, now), state.follows),
    defaultsApplied: true,
  };
}
