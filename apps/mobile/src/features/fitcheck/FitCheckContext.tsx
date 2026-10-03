import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';

import { AppError, toAppError } from '@/features/errors/appError';

import { loadFitCheckState, saveFitCheckState } from './FitCheckStorage';

export type GarmentDraft = {
  id: string;
  category: string;
  imageTag?: { x: number; y: number };
  brandId?: string;
  customBrandName?: string;
  makerId?: string;
  retailerId?: string;
  customRetailerName?: string;
  storeLocationId?: string;
  customStoreLocationName?: string;
  productId?: string;
  productName?: string;
  color?: string;
  material?: string;
  styleTags?: string;
  price?: string;
  sourceType?: 'owned' | 'thrifted' | 'borrowed' | 'new';
};

export type FitCheckDraft = { imageUri?: string; garments: GarmentDraft[] };
export type PublishedFitCheck = { id: string; imageUri: string; garments: GarmentDraft[]; publishedAt: string };

type State = { draft: FitCheckDraft; published: PublishedFitCheck[] };
type Action =
  | { type: 'hydrate'; state: State }
  | { type: 'setImage'; imageUri: string }
  | { type: 'setGarments'; garments: GarmentDraft[] }
  | { type: 'resetDraft' }
  | { type: 'publish'; fitCheck: PublishedFitCheck };

const initialState: State = { draft: { garments: [] }, published: [] };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate': return action.state;
    case 'setImage': return action.imageUri === state.draft.imageUri ? state : { ...state, draft: { ...state.draft, imageUri: action.imageUri } };
    case 'setGarments': return action.garments === state.draft.garments ? state : { ...state, draft: { ...state.draft, garments: action.garments } };
    case 'resetDraft': return { ...state, draft: { garments: [] } };
    case 'publish': return { ...state, published: [action.fitCheck, ...state.published] };
    default: return state;
  }
}

type FitCheckContextValue = State & {
  isHydrated: boolean;
  /** Set when loading or saving on this device failed; `retryStorage` repeats that operation. */
  storageError?: StorageError;
  retryStorage: () => Promise<void>;
  setDraftImage: (imageUri: string) => void;
  setDraftGarments: (garments: GarmentDraft[]) => void;
  publishDraft: () => Promise<PublishedFitCheck>;
  resetDraft: () => void;
  getPublishedFitCheck: (id: string) => PublishedFitCheck | undefined;
};

export type StorageError = { operation: 'load' | 'save'; error: AppError };

const FitCheckContext = createContext<FitCheckContextValue | null>(null);

export function FitCheckProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<StorageError>();

  const load = useCallback(async () => {
    try {
      const persisted = await loadFitCheckState();
      if (persisted) dispatch({ type: 'hydrate', state: { draft: persisted.draft, published: persisted.published } });
      setStorageError(undefined);
      setIsHydrated(true);
    } catch (error) {
      // Stay unhydrated: autosaving now would overwrite the saved outfits we failed to read.
      setStorageError({ operation: 'load', error: toAppError(error, { fallback: 'storage' }) });
    }
  }, []);

  const save = useCallback(async (next: State) => {
    try {
      await saveFitCheckState(next);
      setStorageError(undefined);
    } catch (error) {
      setStorageError({ operation: 'save', error: toAppError(error, { fallback: 'storage' }) });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Stable identities so screens can autosave from effects without re-running them every render.
  const setDraftImage = useCallback((imageUri: string) => dispatch({ type: 'setImage', imageUri }), []);
  const setDraftGarments = useCallback((garments: GarmentDraft[]) => dispatch({ type: 'setGarments', garments }), []);
  const resetDraft = useCallback(() => dispatch({ type: 'resetDraft' }), []);

  useEffect(() => {
    if (isHydrated) void save(state);
  }, [isHydrated, save, state]);

  const value = useMemo<FitCheckContextValue>(() => ({
    ...state,
    isHydrated,
    storageError,
    retryStorage: () => (storageError?.operation === 'load' ? load() : save(state)),
    setDraftImage,
    setDraftGarments,
    resetDraft,
    getPublishedFitCheck: (id) => state.published.find((fit) => fit.id === id),
    publishDraft: async () => {
      if (!state.draft.imageUri) {
        throw new AppError('validation', 'Add an outfit photo before publishing.', { fields: { imageUri: 'An outfit photo is required.' } });
      }
      if (!isHydrated) {
        // Saving now would replace outfits that are still on the device but not yet loaded.
        throw new AppError('storage', 'Saved outfits have not finished loading.');
      }
      const fitCheck: PublishedFitCheck = { id: `fit-${Date.now()}`, imageUri: state.draft.imageUri, garments: state.draft.garments, publishedAt: new Date().toISOString() };
      // Persist before committing so a failed save leaves the draft untouched for a retry.
      try {
        await saveFitCheckState({ draft: { garments: [] }, published: [fitCheck, ...state.published] });
      } catch (error) {
        throw toAppError(error, { fallback: 'storage' });
      }
      dispatch({ type: 'publish', fitCheck });
      dispatch({ type: 'resetDraft' });
      return fitCheck;
    },
  }), [isHydrated, load, resetDraft, save, setDraftGarments, setDraftImage, state, storageError]);

  return <FitCheckContext.Provider value={value}>{children}</FitCheckContext.Provider>;
}

export function useFitCheck() {
  const value = useContext(FitCheckContext);
  if (!value) throw new Error('useFitCheck must be used inside FitCheckProvider.');
  return value;
}
