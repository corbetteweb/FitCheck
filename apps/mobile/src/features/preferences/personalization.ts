import type { Post } from '../feed/posts.ts';
import { STYLE_TAGS, type StyleTag } from '../feed/styleTags.ts';

/**
 * Everything a member has told us about what they want to see. All of it is explicit:
 * declared interests and direct feedback on posts. Nothing is inferred.
 */
export type Personalization = {
  styleInterests: StyleTag[];
  interestsPromptDone: boolean;
  /** Styles the member muted; distinct from blocking a person. */
  mutedTags: StyleTag[];
  /** Posts marked "Not interested". */
  hiddenPostIds: string[];
  /** Net "Show me more" (+) / "Show me less" (−) per style, clamped to ±FEEDBACK_LIMIT. */
  tagFeedback: Partial<Record<StyleTag, number>>;
  /** Knowledge-library materials the member saved, newest first. */
  savedMaterialIds: string[];
};

export const PERSONALIZATION_VERSION = 2;
export const FEEDBACK_LIMIT = 3;

export const DEFAULT_PERSONALIZATION: Personalization = {
  styleInterests: [],
  interestsPromptDone: false,
  mutedTags: [],
  hiddenPostIds: [],
  tagFeedback: {},
  savedMaterialIds: [],
};

function isStyleTag(value: unknown): value is StyleTag {
  return typeof value === 'string' && value in STYLE_TAGS;
}

function clampFeedback(value: number) {
  return Math.max(-FEEDBACK_LIMIT, Math.min(FEEDBACK_LIMIT, value));
}

/** Read v1 (interests only) or v2; anything unreadable falls back to defaults. */
export function parsePersonalization(serialized: string | null): Personalization {
  if (!serialized) return DEFAULT_PERSONALIZATION;
  try {
    const parsed = JSON.parse(serialized) as Record<string, unknown>;
    if (parsed.version !== 1 && parsed.version !== PERSONALIZATION_VERSION) return DEFAULT_PERSONALIZATION;
    const feedback: Personalization['tagFeedback'] = {};
    if (parsed.tagFeedback && typeof parsed.tagFeedback === 'object') {
      for (const [tag, value] of Object.entries(parsed.tagFeedback as Record<string, unknown>)) {
        if (isStyleTag(tag) && typeof value === 'number' && Number.isFinite(value) && value !== 0) feedback[tag] = clampFeedback(value);
      }
    }
    return {
      styleInterests: Array.isArray(parsed.styleInterests) ? parsed.styleInterests.filter(isStyleTag) : [],
      interestsPromptDone: parsed.interestsPromptDone === true,
      mutedTags: Array.isArray(parsed.mutedTags) ? parsed.mutedTags.filter(isStyleTag) : [],
      hiddenPostIds: Array.isArray(parsed.hiddenPostIds) ? parsed.hiddenPostIds.filter((id): id is string => typeof id === 'string') : [],
      tagFeedback: feedback,
      savedMaterialIds: Array.isArray(parsed.savedMaterialIds) ? [...new Set(parsed.savedMaterialIds.filter((id): id is string => typeof id === 'string'))] : [],
    };
  } catch {
    return DEFAULT_PERSONALIZATION;
  }
}

export function serializePersonalization(state: Personalization) {
  return JSON.stringify({ version: PERSONALIZATION_VERSION, ...state });
}

function adjustFeedback(state: Personalization, tags: StyleTag[], delta: number): Personalization {
  const tagFeedback = { ...state.tagFeedback };
  for (const tag of tags) {
    const next = clampFeedback((tagFeedback[tag] ?? 0) + delta);
    if (next === 0) delete tagFeedback[tag];
    else tagFeedback[tag] = next;
  }
  return { ...state, tagFeedback };
}

export function showMoreLike(state: Personalization, post: Post) {
  return adjustFeedback(state, post.styleTags, 1);
}

export function showLessLike(state: Personalization, post: Post) {
  return adjustFeedback(state, post.styleTags, -1);
}

export function markNotInterested(state: Personalization, post: Post): Personalization {
  return state.hiddenPostIds.includes(post.id) ? state : { ...state, hiddenPostIds: [...state.hiddenPostIds, post.id] };
}

export function muteTag(state: Personalization, tag: StyleTag): Personalization {
  return state.mutedTags.includes(tag) ? state : { ...state, mutedTags: [...state.mutedTags, tag] };
}

export function unmuteTag(state: Personalization, tag: StyleTag): Personalization {
  return { ...state, mutedTags: state.mutedTags.filter((item) => item !== tag) };
}

export function clearTagFeedback(state: Personalization, tag?: StyleTag): Personalization {
  if (!tag) return { ...state, tagFeedback: {} };
  const tagFeedback = { ...state.tagFeedback };
  delete tagFeedback[tag];
  return { ...state, tagFeedback };
}

export function restoreHiddenPosts(state: Personalization): Personalization {
  return { ...state, hiddenPostIds: [] };
}

/** Clears interests, feedback, mutes and hidden posts. The first-run prompt and saved items stay. */
export function resetPersonalization(state: Personalization): Personalization {
  return { ...DEFAULT_PERSONALIZATION, interestsPromptDone: state.interestsPromptDone, savedMaterialIds: state.savedMaterialIds };
}

/** Save a material, or unsave it if it is already saved. */
export function toggleSavedMaterial(state: Personalization, materialId: string): Personalization {
  return state.savedMaterialIds.includes(materialId)
    ? { ...state, savedMaterialIds: state.savedMaterialIds.filter((id) => id !== materialId) }
    : { ...state, savedMaterialIds: [materialId, ...state.savedMaterialIds] };
}

export function hasPersonalization(state: Personalization) {
  return Boolean(state.styleInterests.length || state.mutedTags.length || state.hiddenPostIds.length || Object.keys(state.tagFeedback).length);
}
