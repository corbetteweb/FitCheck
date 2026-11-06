import AsyncStorage from '@react-native-async-storage/async-storage';

import { type Closet, upgradeClosets } from './closets';
import { collectWardrobeItems, type WardrobeItem, type FitCheckDraft, type PublishedFitCheck, upgradeOutfitState } from './outfits';

const STORAGE_KEY = '@fitcheck/portfolio-state';
/**
 * 3: closets, and each outfit's closet and visibility. 2: several photos per outfit.
 * 1: one `imageUri`. Older versions are upgraded when loaded.
 */
const STORAGE_VERSION = 3;
const READABLE_VERSIONS = new Set([1, 2, 3]);

export type PersistedFitCheckState = {
  version: typeof STORAGE_VERSION;
  draft: FitCheckDraft;
  published: PublishedFitCheck[];
  closets: Closet[];
  activeClosetId: string;
  wardrobeItems?: WardrobeItem[];
};

export async function loadFitCheckState(): Promise<PersistedFitCheckState | null> {
  const serialized = await AsyncStorage.getItem(STORAGE_KEY);
  if (!serialized) return null;

  try {
    const parsed = JSON.parse(serialized) as { version?: number; draft?: unknown; published?: unknown; closets?: Closet[]; activeClosetId?: string; wardrobeItems?: WardrobeItem[] };
    if (!READABLE_VERSIONS.has(parsed.version ?? 0) || !parsed.draft || !Array.isArray(parsed.published)) return null;
    const state = upgradeClosets(parsed, upgradeOutfitState(parsed as Parameters<typeof upgradeOutfitState>[0]));
    const wardrobeItems = collectWardrobeItems({ ...state, wardrobeItems: Array.isArray(parsed.wardrobeItems) ? parsed.wardrobeItems.filter(item => item && typeof item.id === 'string' && typeof item.closetId === 'string' && item.garment && typeof item.photo?.uri === 'string' && state.closets.some(closet => closet.id === item.closetId)) : [] });
    return { version: STORAGE_VERSION, ...state, wardrobeItems };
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
