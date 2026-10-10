import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import type { Post } from '@/features/feed/posts';
import type { RankingSignals } from '@/features/feed/ranking';
import { type StyleTag, styleTagLabel } from '@/features/feed/styleTags';
import { useEnforcement } from '@/features/safety/EnforcementContext';
import { useReports } from '@/features/safety/ReportsContext';
import { creators } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';

import * as P from './personalization';

const STORAGE_KEY = '@fitcheck/preferences';

/** The most recent feedback action, kept so it can be undone. */
export type LastChange = { message: string; previous: P.Personalization };

type PreferencesContextValue = P.Personalization & {
  isHydrated: boolean;
  storageError?: string;
  lastChange?: LastChange;
  setStyleInterests: (interests: StyleTag[]) => void;
  dismissInterestsPrompt: () => void;
  showMoreLike: (post: Post) => void;
  showLessLike: (post: Post) => void;
  markNotInterested: (post: Post) => void;
  muteTag: (tag: StyleTag) => void;
  unmuteTag: (tag: StyleTag) => void;
  clearTagFeedback: (tag?: StyleTag) => void;
  restoreHiddenPosts: () => void;
  resetPersonalization: () => void;
  toggleSavedMaterial: (materialId: string) => void;
  undoLastChange: () => void;
  dismissLastChange: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function tagList(post: Post) {
  return post.styleTags.map(styleTagLabel).join(' and ');
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<P.Personalization>(P.DEFAULT_PERSONALIZATION);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string>();
  const [lastChange, setLastChange] = useState<LastChange>();

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((serialized) => {
        if (!active) return;
        setState(P.parsePersonalization(serialized));
        setIsHydrated(true);
      })
      // Stay unhydrated so a failed read is never followed by a save that erases preferences.
      .catch(() => { if (active) setStorageError('Your personalization settings could not be loaded on this device.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, P.serializePersonalization(state))
      .then(() => setStorageError(undefined))
      .catch(() => setStorageError('Your personalization settings could not be saved on this device.'));
  }, [isHydrated, state]);

  const value = useMemo<PreferencesContextValue>(() => {
    /** Apply a change and remember the previous state so it can be undone. */
    const change = (update: (current: P.Personalization) => P.Personalization, message: string) => {
      setLastChange({ message, previous: state });
      setState(update(state));
    };
    return {
    ...state,
    isHydrated,
    storageError,
    lastChange,
    setStyleInterests: (interests) => setState((current) => ({ ...current, styleInterests: interests, interestsPromptDone: true })),
    dismissInterestsPrompt: () => setState((current) => ({ ...current, interestsPromptDone: true })),
    showMoreLike: (post) => change((current) => P.showMoreLike(current, post), `Got it. You'll see more ${tagList(post)}.`),
    showLessLike: (post) => change((current) => P.showLessLike(current, post), `Got it. You'll see less ${tagList(post)}.`),
    markNotInterested: (post) => change((current) => P.markNotInterested(current, post), `Hidden "${post.title}" from your feeds.`),
    muteTag: (tag) => change((current) => P.muteTag(current, tag), `Muted ${styleTagLabel(tag)}. Posts in this style are hidden, except from people you follow.`),
    unmuteTag: (tag) => change((current) => P.unmuteTag(current, tag), `Unmuted ${styleTagLabel(tag)}.`),
    clearTagFeedback: (tag) => change((current) => P.clearTagFeedback(current, tag), tag ? `Cleared feedback for ${styleTagLabel(tag)}.` : 'Cleared all more and less feedback.'),
    restoreHiddenPosts: () => change(P.restoreHiddenPosts, 'Hidden posts will show again.'),
    resetPersonalization: () => change(P.resetPersonalization, 'Personalization reset. Your feed is ordered by who you follow and what is new.'),
    toggleSavedMaterial: (materialId) => setState((current) => P.toggleSavedMaterial(current, materialId)),
    undoLastChange: () => {
      if (!lastChange) return;
      setState(lastChange.previous);
      setLastChange(undefined);
    },
    dismissLastChange: () => setLastChange(undefined),
    };
  }, [isHydrated, lastChange, state, storageError]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider.');
  return value;
}

/** Everything the feed ranking needs from follows and personalization. */
export function useRankingSignals(): RankingSignals {
  const { followingIds, isBlocked } = useSocial();
  const { styleInterests, tagFeedback, mutedTags, hiddenPostIds } = usePreferences();
  const { reportedPostIds } = useReports();
  const { isUnavailable, removedPostIds } = useEnforcement();
  // Blocked accounts and accounts suspended or banned by moderation never appear in feeds.
  const excludedCreatorIds = creators.filter((creator) => isBlocked(creator.id) || isUnavailable(creator.id)).map((creator) => creator.id);
  const excludedKey = excludedCreatorIds.join();
  return useMemo(() => ({
    interests: styleInterests,
    followingIds,
    tagFeedback,
    mutedTags,
    hiddenPostIds: [...hiddenPostIds, ...reportedPostIds, ...removedPostIds],
    excludedCreatorIds: excludedKey ? excludedKey.split(',') : [],
  }), [excludedKey, followingIds, hiddenPostIds, mutedTags, removedPostIds, reportedPostIds, styleInterests, tagFeedback]);
}
