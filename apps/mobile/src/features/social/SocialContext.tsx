import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CURRENT_USER_ID, type CreatorProfile } from './creators';
import { follow as addFollow, type FollowGraph, followerCount, followingCount, followingIds, type RelationshipStatus, relationshipStatus, unfollow as removeFollow } from './followGraph';

const STORAGE_KEY = '@fitcheck/social-state';
const STORAGE_VERSION = 1;

type PersistedSocialState = { version: typeof STORAGE_VERSION; follows: FollowGraph };

async function loadFollows(): Promise<FollowGraph | null> {
  const serialized = await AsyncStorage.getItem(STORAGE_KEY);
  if (!serialized) return null;
  try {
    const parsed = JSON.parse(serialized) as Partial<PersistedSocialState>;
    return parsed.version === STORAGE_VERSION && Array.isArray(parsed.follows) ? parsed.follows : null;
  } catch {
    return null;
  }
}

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
  const [follows, setFollows] = useState<FollowGraph>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string>();

  useEffect(() => {
    let active = true;
    loadFollows()
      .then((persisted) => {
        if (!active) return;
        if (persisted) setFollows(persisted);
        setIsHydrated(true);
      })
      // Stay unhydrated so a failed read is never followed by a save that erases follows.
      .catch(() => { if (active) setStorageError('Your follows could not be loaded on this device.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    const payload: PersistedSocialState = { version: STORAGE_VERSION, follows };
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
      .then(() => setStorageError(undefined))
      .catch(() => setStorageError('Your latest follow changes could not be saved on this device.'));
  }, [follows, isHydrated]);

  const follow = useCallback((creator: CreatorProfile) => setFollows((graph) => addFollow(graph, CURRENT_USER_ID, creator)), []);
  const unfollow = useCallback((creatorId: string) => setFollows((graph) => removeFollow(graph, CURRENT_USER_ID, creatorId)), []);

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
