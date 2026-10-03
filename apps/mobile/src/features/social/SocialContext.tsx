import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CURRENT_USER_ID, type CreatorProfile, defaultFollowCreators } from './creators';
import { follow as addFollow, followerCount, followingCount, followingIds, type RelationshipStatus, relationshipStatus, unfollow as removeFollow } from './followGraph';
import { applyDefaultFollows, EMPTY_SOCIAL_STATE, parseSocialState, serializeSocialState, type SocialState } from './socialState';

const STORAGE_KEY = '@fitcheck/social-state';

type SocialContextValue = {
  isHydrated: boolean;
  storageError?: string;
  statusFor: (creatorId: string) => RelationshipStatus;
  follow: (creator: CreatorProfile) => void;
  unfollow: (creatorId: string) => void;
  followerCountFor: (creator: CreatorProfile) => number;
  followingCountFor: (creator: CreatorProfile) => number;
  /** Creators the current member actively follows. */
  followingIds: string[];
  myFollowingCount: number;
};

const SocialContext = createContext<SocialContextValue | null>(null);

export function SocialProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SocialState>(EMPTY_SOCIAL_STATE);
  const { follows } = state;
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string>();

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((serialized) => {
        if (!active) return;
        // New members start by following the official editorial account so Home is never empty.
        setState(applyDefaultFollows(parseSocialState(serialized) ?? EMPTY_SOCIAL_STATE, CURRENT_USER_ID, defaultFollowCreators()));
        setIsHydrated(true);
      })
      // Stay unhydrated so a failed read is never followed by a save that erases follows.
      .catch(() => { if (active) setStorageError('Your follows could not be loaded on this device.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, serializeSocialState(state))
      .then(() => setStorageError(undefined))
      .catch(() => setStorageError('Your latest follow changes could not be saved on this device.'));
  }, [isHydrated, state]);

  const follow = useCallback((creator: CreatorProfile) => setState((current) => ({ ...current, follows: addFollow(current.follows, CURRENT_USER_ID, creator) })), []);
  const unfollow = useCallback((creatorId: string) => setState((current) => ({ ...current, follows: removeFollow(current.follows, CURRENT_USER_ID, creatorId) })), []);

  const value = useMemo<SocialContextValue>(() => ({
    isHydrated,
    storageError,
    statusFor: (creatorId) => relationshipStatus(follows, CURRENT_USER_ID, creatorId),
    follow,
    unfollow,
    followerCountFor: (creator) => creator.baseFollowerCount + followerCount(follows, creator.id),
    followingCountFor: (creator) => creator.baseFollowingCount + followingCount(follows, creator.id),
    followingIds: followingIds(follows, CURRENT_USER_ID),
    myFollowingCount: followingCount(follows, CURRENT_USER_ID),
  }), [follow, follows, isHydrated, storageError, unfollow]);

  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
}

export function useSocial() {
  const value = useContext(SocialContext);
  if (!value) throw new Error('useSocial must be used inside SocialProvider.');
  return value;
}
