import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { apiCall, apiEnabled } from '@/features/api/client';

import { accountRestriction, type ContentStatus, contentStatus, EMPTY_ENFORCEMENT, type Enforcement, type EnforcementTargetType, isContentRemoved, parseEnforcement, removedPostIds } from './enforcement';

const STORAGE_KEY = '@fitcheck/enforcement';
const STORAGE_VERSION = 1;

type EnforcementContextValue = {
  isRemoved: (type: EnforcementTargetType, id: string) => boolean;
  /** Why content is hidden: removed by a moderator, or held while a report is reviewed. */
  statusOf: (type: EnforcementTargetType, id: string) => ContentStatus | undefined;
  /** Suspended or banned accounts are shown as unavailable. */
  isUnavailable: (userId: string) => boolean;
  removedPostIds: string[];
};

const EnforcementContext = createContext<EnforcementContextValue | null>(null);

/**
 * Loads the cached moderation actions, then refreshes them from the API. Without the API,
 * or offline, the cached list keeps applying.
 */
export function EnforcementProvider({ children }: { children: ReactNode }) {
  const [enforcement, setEnforcement] = useState<Enforcement>(EMPTY_ENFORCEMENT);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        const parsed = stored ? JSON.parse(stored) as { version?: number; enforcement?: unknown } : null;
        if (active && parsed?.version === STORAGE_VERSION && parsed.enforcement) {
          const cached = parsed.enforcement as Enforcement;
          setEnforcement(parseEnforcement(cached, new Date(cached.fetchedAt || 0)));
        }
      } catch {
        // No cache; the API refresh below still applies.
      }
      if (!apiEnabled) return;
      try {
        const next = parseEnforcement(await apiCall('/moderation/enforcement'), new Date());
        if (!active) return;
        setEnforcement(next);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, enforcement: next })).catch(() => {});
      } catch {
        // Offline or unreachable: keep the cached list.
      }
    })();
    return () => { active = false; };
  }, []);

  const value = useMemo<EnforcementContextValue>(() => ({
    isRemoved: (type, id) => isContentRemoved(enforcement, type, id),
    statusOf: (type, id) => contentStatus(enforcement, type, id),
    isUnavailable: (userId) => Boolean(accountRestriction(enforcement, userId)),
    removedPostIds: removedPostIds(enforcement),
  }), [enforcement]);

  return <EnforcementContext.Provider value={value}>{children}</EnforcementContext.Provider>;
}

export function useEnforcement() {
  const value = useContext(EnforcementContext);
  if (!value) throw new Error('useEnforcement must be used inside EnforcementProvider.');
  return value;
}
