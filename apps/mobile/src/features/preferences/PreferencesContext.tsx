import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { STYLE_TAGS, type StyleTag } from '@/features/feed/styleTags';

const STORAGE_KEY = '@fitcheck/preferences';
const STORAGE_VERSION = 1;

export type Preferences = {
  /** Declared by the member; never inferred from behaviour. */
  styleInterests: StyleTag[];
  /** The Home prompt to pick interests was answered or dismissed. */
  interestsPromptDone: boolean;
};

const DEFAULT_PREFERENCES: Preferences = { styleInterests: [], interestsPromptDone: false };

function parsePreferences(serialized: string | null): Preferences {
  if (!serialized) return DEFAULT_PREFERENCES;
  try {
    const parsed = JSON.parse(serialized) as { version?: number; styleInterests?: unknown; interestsPromptDone?: unknown };
    if (parsed.version !== STORAGE_VERSION) return DEFAULT_PREFERENCES;
    const interests = Array.isArray(parsed.styleInterests)
      ? parsed.styleInterests.filter((tag): tag is StyleTag => typeof tag === 'string' && tag in STYLE_TAGS)
      : [];
    return { styleInterests: interests, interestsPromptDone: parsed.interestsPromptDone === true };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

type PreferencesContextValue = Preferences & {
  isHydrated: boolean;
  storageError?: string;
  setStyleInterests: (interests: StyleTag[]) => void;
  dismissInterestsPrompt: () => void;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string>();

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((serialized) => {
        if (!active) return;
        setPreferences(parsePreferences(serialized));
        setIsHydrated(true);
      })
      // Stay unhydrated so a failed read is never followed by a save that erases preferences.
      .catch(() => { if (active) setStorageError('Your style interests could not be loaded on this device.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, ...preferences }))
      .then(() => setStorageError(undefined))
      .catch(() => setStorageError('Your style interests could not be saved on this device.'));
  }, [isHydrated, preferences]);

  const setStyleInterests = useCallback((interests: StyleTag[]) => setPreferences((current) => ({ ...current, styleInterests: interests, interestsPromptDone: true })), []);
  const dismissInterestsPrompt = useCallback(() => setPreferences((current) => ({ ...current, interestsPromptDone: true })), []);

  const value = useMemo<PreferencesContextValue>(() => ({
    ...preferences,
    isHydrated,
    storageError,
    setStyleInterests,
    dismissInterestsPrompt,
  }), [dismissInterestsPrompt, isHydrated, preferences, setStyleInterests, storageError]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences must be used inside PreferencesProvider.');
  return value;
}
