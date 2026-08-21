import AsyncStorage from '@react-native-async-storage/async-storage';

import type { FitCheckDraft, PublishedFitCheck } from './FitCheckContext';

const STORAGE_KEY = '@fitcheck/portfolio-state';
const STORAGE_VERSION = 1;

export type PersistedFitCheckState = {
  version: typeof STORAGE_VERSION;
  draft: FitCheckDraft;
  published: PublishedFitCheck[];
};

export async function loadFitCheckState(): Promise<PersistedFitCheckState | null> {
  const serialized = await AsyncStorage.getItem(STORAGE_KEY);
  if (!serialized) return null;

  try {
    const parsed = JSON.parse(serialized) as Partial<PersistedFitCheckState>;
    if (parsed.version !== STORAGE_VERSION || !parsed.draft || !Array.isArray(parsed.published)) return null;
    return parsed as PersistedFitCheckState;
  } catch {
    return null;
  }
}

export async function saveFitCheckState(state: Omit<PersistedFitCheckState, 'version'>) {
  const payload: PersistedFitCheckState = { version: STORAGE_VERSION, ...state };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export async function clearFitCheckState() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
