import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { useAccount } from '@/features/account/AccountContext';
import { AppError, toAppError } from '@/features/errors/appError';
import { useNetworkStatus } from '@/features/network/useNetworkStatus';
import { movePhoto, withoutOutfit } from '@/features/photos/photoFiles';
import { deletePhoto, forgetUnusedPhotos, keepPhoto, photoAvailable } from '@/features/photos/photoStore';

import { loadFitCheckState, saveFitCheckState } from './FitCheckStorage';
import { BLOCKED_PHOTO_MESSAGE, needsScreening, type PhotoScreening } from './screening';
import { screenPhoto } from './screeningService';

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
/** `screening` decides who may see the photo (features/fitcheck/screening.ts). */
export type PublishedFitCheck = { id: string; imageUri: string; garments: GarmentDraft[]; publishedAt: string; screening?: PhotoScreening };

type State = { draft: FitCheckDraft; published: PublishedFitCheck[] };
type Action =
  | { type: 'hydrate'; state: State }
  | { type: 'setImage'; imageUri: string }
  | { type: 'setGarments'; garments: GarmentDraft[] }
  | { type: 'resetDraft' }
  | { type: 'publish'; fitCheck: PublishedFitCheck }
  | { type: 'screened'; id: string; screening: PhotoScreening }
  | { type: 'photoKept'; from: string; to: string }
  | { type: 'deletePublished'; id: string };

const initialState: State = { draft: { garments: [] }, published: [] };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'hydrate': return action.state;
    case 'setImage': return action.imageUri === state.draft.imageUri ? state : { ...state, draft: { ...state.draft, imageUri: action.imageUri } };
    case 'setGarments': return action.garments === state.draft.garments ? state : { ...state, draft: { ...state.draft, garments: action.garments } };
    case 'resetDraft': return { ...state, draft: { garments: [] } };
    case 'publish': return { ...state, published: [action.fitCheck, ...state.published] };
    case 'screened': return { ...state, published: state.published.map((fit) => (fit.id === action.id ? { ...fit, screening: action.screening } : fit)) };
    case 'photoKept': return movePhoto(state, action.from, action.to);
    case 'deletePublished': return withoutOutfit(state, action.id).state;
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
  /** Remove a published outfit, and its photo when nothing else uses it. */
  deletePublished: (id: string) => void;
  resetDraft: () => void;
  getPublishedFitCheck: (id: string) => PublishedFitCheck | undefined;
};

export type StorageError = { operation: 'load' | 'save'; error: AppError };

const FitCheckContext = createContext<FitCheckContextValue | null>(null);

export function FitCheckProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<StorageError>();
  const account = useAccount();
  const teen = account.ageBand === 'teen';
  const { isOffline } = useNetworkStatus();
  const checking = useRef(false);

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

  // Once per launch: copy photos saved by older versions (which kept only the camera's
  // temporary address) into Wearence's storage while they still exist, then delete kept
  // photos that no draft or outfit uses any more.
  const tidied = useRef(false);
  useEffect(() => {
    if (!isHydrated || tidied.current) return;
    tidied.current = true;
    const uris = [...new Set([state.draft.imageUri, ...state.published.map((fit) => fit.imageUri)].filter((uri): uri is string => Boolean(uri)))];
    void (async () => {
      const referenced: string[] = [];
      for (const uri of uris) {
        let current = uri;
        if (photoAvailable(uri)) {
          try {
            current = await keepPhoto(uri);
            if (current !== uri) dispatch({ type: 'photoKept', from: uri, to: current });
          } catch {
            // Leave it where it is; it is tried again next launch.
          }
        }
        referenced.push(current);
      }
      await forgetUnusedPhotos(referenced).catch(() => 0);
    })();
    // Runs once, with the outfits as first loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated]);

  // Check photos that were published offline (or before screening existed) once online.
  const unchecked = state.published.filter((fit) => needsScreening(fit.screening)).map((fit) => fit.id).join();
  useEffect(() => {
    if (!isHydrated || isOffline || !unchecked || checking.current) return;
    checking.current = true;
    void (async () => {
      for (const fit of state.published.filter((item) => needsScreening(item.screening))) {
        try {
          const screening = await screenPhoto(fit.imageUri, { teen });
          if (screening.status === 'pending') break; // Still unreachable: try again later.
          dispatch({ type: 'screened', id: fit.id, screening });
        } catch {
          // The photo itself could not be checked; keep it private to its owner.
          dispatch({ type: 'screened', id: fit.id, screening: { status: 'limited', checkedAt: new Date().toISOString() } });
        }
      }
      checking.current = false;
    })();
    // Only re-run when the set of unchecked outfits or connectivity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, isOffline, unchecked, teen]);

  const value = useMemo<FitCheckContextValue>(() => ({
    ...state,
    isHydrated,
    storageError,
    retryStorage: () => (storageError?.operation === 'load' ? load() : save(state)),
    setDraftImage,
    setDraftGarments,
    resetDraft,
    getPublishedFitCheck: (id) => state.published.find((fit) => fit.id === id),
    deletePublished: (id) => {
      const { unusedPhoto } = withoutOutfit(state, id);
      dispatch({ type: 'deletePublished', id });
      // The photo file goes too; if that fails, the launch-time tidy-up removes it later.
      if (unusedPhoto) void deletePhoto(unusedPhoto).catch(() => undefined);
    },
    publishDraft: async () => {
      if (!state.draft.imageUri) {
        throw new AppError('validation', 'Add an outfit photo before publishing.', { fields: { imageUri: 'An outfit photo is required.' } });
      }
      if (!isHydrated) {
        // Saving now would replace outfits that are still on the device but not yet loaded.
        throw new AppError('storage', 'Saved outfits have not finished loading.');
      }
      // Check the photo first. A blocked photo is not published and the draft stays for a
      // different photo; if it cannot be checked now, it publishes privately until it is.
      const screening = await screenPhoto(state.draft.imageUri, { teen });
      if (screening.status === 'blocked') throw new AppError('validation', BLOCKED_PHOTO_MESSAGE, { code: 'photo_blocked' });
      const fitCheck: PublishedFitCheck = { id: `fit-${Date.now()}`, imageUri: state.draft.imageUri, garments: state.draft.garments, publishedAt: new Date().toISOString(), screening };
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
  }), [isHydrated, load, resetDraft, save, setDraftGarments, setDraftImage, state, storageError, teen]);

  return <FitCheckContext.Provider value={value}>{children}</FitCheckContext.Provider>;
}

export function useFitCheck() {
  const value = useContext(FitCheckContext);
  if (!value) throw new Error('useFitCheck must be used inside FitCheckProvider.');
  return value;
}
