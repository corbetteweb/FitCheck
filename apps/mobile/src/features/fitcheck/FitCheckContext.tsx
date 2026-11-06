import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';

import { useAccount } from '@/features/account/AccountContext';
import { AppError, toAppError } from '@/features/errors/appError';
import { useNetworkStatus } from '@/features/network/useNetworkStatus';
import { deletePhoto, forgetUnusedPhotos, keepPhoto, photoAvailable, resolvePhoto } from '@/features/photos/photoStore';

import { loadFitCheckState, saveFitCheckState } from './FitCheckStorage';
import { addChildCloset, canShareFrom, type Closet, closetOf, type ClosetState, DEFAULT_VISIBILITY, needsScreeningFor, outfitsIn, OWN_CLOSET_ID, ownCloset, renameCloset, setVisibility, type Visibility, withoutCloset } from './closets';
import { collectWardrobeItems, saveWardrobeItem, type WardrobeItem, itemPhotoProblem, combineScreenings, emptyDraft, type FitCheckDraft, type OutfitImage, movePhoto, photoUrisInUse, type PublishedFitCheck, withoutOutfit } from './outfits';
import { favoriteLook, renameLook, viewedLook } from './looks';
import { BLOCKED_PHOTO_MESSAGE, type PhotoScreening } from './screening';
import { screenPhoto } from './screeningService';

export type { Closet, Visibility } from './closets';
export type { FitCheckDraft, GarmentDraft, ImageTag, OutfitImage, PublishedFitCheck } from './outfits';

type State = ClosetState;
type Action =
  | { type: 'renameLook'; id: string; title: string }
  | { type: 'favoriteLook'; id: string; favorite: boolean }
  | { type: 'viewedLook'; id: string }
  | { type: 'hydrate'; state: State }
  | { type: 'setDraft'; draft: FitCheckDraft }
  | { type: 'resetDraft' }
  | { type: 'publish'; fitCheck: PublishedFitCheck }
  | { type: 'updatePublished'; fitCheck: PublishedFitCheck }
  | { type: 'screened'; id: string; screening: PhotoScreening }
  | { type: 'photoKept'; from: string; to: string }
  | { type: 'deletePublished'; id: string }
  | { type: 'setVisibility'; id: string; visibility: Visibility }
  | { type: 'addChildCloset'; name: string }
  | { type: 'renameCloset'; id: string; name: string }
  | { type: 'deleteCloset'; id: string }
  | { type: 'setActiveCloset'; id: string };

const initialState: State = { draft: emptyDraft(), published: [], closets: [ownCloset()], activeClosetId: OWN_CLOSET_ID };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'renameLook': return { ...state, published: renameLook(state.published, action.id, action.title) };
    case 'favoriteLook': return { ...state, published: favoriteLook(state.published, action.id, action.favorite) };
    case 'viewedLook': return { ...state, published: viewedLook(state.published, action.id) };
    case 'hydrate': return action.state;
    case 'setDraft': return action.draft.images === state.draft.images && action.draft.garments === state.draft.garments ? state : { ...state, draft: action.draft };
    case 'resetDraft': return { ...state, draft: emptyDraft() };
    case 'publish': { const next = { ...state, published: [action.fitCheck, ...state.published] }; return { ...next, wardrobeItems: collectWardrobeItems(next) }; }
    case 'updatePublished': { const next = { ...state, published: state.published.map((fit) => (fit.id === action.fitCheck.id ? action.fitCheck : fit)) }; return { ...next, wardrobeItems: collectWardrobeItems(next) }; }
    case 'screened': return { ...state, published: state.published.map((fit) => (fit.id === action.id ? { ...fit, screening: action.screening } : fit)) };
    case 'photoKept': return movePhoto(state, action.from, action.to);
    case 'deletePublished': return withoutOutfit(state, action.id).state;
    case 'setVisibility': return setVisibility(state, action.id, action.visibility);
    case 'addChildCloset': return addChildCloset(state, action.name);
    case 'renameCloset': return renameCloset(state, action.id, action.name);
    case 'deleteCloset': return withoutCloset(state, action.id).state;
    case 'setActiveCloset': return state.closets.some((closet) => closet.id === action.id) ? { ...state, activeClosetId: action.id } : state;
    default: return state;
  }
}

type FitCheckContextValue = State & {
  isHydrated: boolean;
  inventory: WardrobeItem[];
  saveItem: (item: WardrobeItem) => Promise<void>;
  renameLook: (id: string, title: string) => void;
  setFavoriteLook: (id: string, favorite: boolean) => void;
  recordLookView: (id: string) => void;
  /** Set when loading or saving on this device failed; `retryStorage` repeats that operation. */
  storageError?: StorageError;
  retryStorage: () => Promise<void>;
  /** Replace the draft's photos and garments (screens autosave through this). */
  setDraft: (draft: FitCheckDraft) => void;
  /** Save the draft to the active closet: private unless shared (never shared from a child's closet). */
  publishDraft: (options?: { visibility?: Visibility }) => Promise<PublishedFitCheck>;
  /** The published outfit currently loaded into the editable draft. */
  editingPublishedId?: string;
  /** Load a published outfit into the existing photo and garment editor. */
  editPublished: (id: string) => void;
  /** Remove a published outfit, and its photos when nothing else uses them. */
  deletePublished: (id: string) => void;
  /** Make an outfit private or share it; the outfit is kept either way. */
  setOutfitVisibility: (id: string, visibility: Visibility) => void;
  /** The closet outfits are saved to and shown from. */
  activeCloset: Closet;
  /** The active closet's outfits. */
  closetOutfits: PublishedFitCheck[];
  setActiveCloset: (id: string) => void;
  /** Add a child's closet. The caller has checked `childClosetProblem` (an adult, confirmed guardian). */
  addChildCloset: (name: string) => void;
  renameCloset: (id: string, name: string) => void;
  /** Delete a child's closet with all its outfits, and their photos. */
  deleteCloset: (id: string) => void;
  resetDraft: () => void;
  getPublishedFitCheck: (id: string) => PublishedFitCheck | undefined;
};

export type StorageError = { operation: 'load' | 'save'; error: AppError };

const FitCheckContext = createContext<FitCheckContextValue | null>(null);

export function FitCheckProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<StorageError>();
  const [editingPublishedId, setEditingPublishedId] = useState<string>();
  const account = useAccount();
  const teen = account.ageBand === 'teen';
  const { isOffline } = useNetworkStatus();
  const checking = useRef(false);

  const load = useCallback(async () => {
    try {
      const persisted = await loadFitCheckState();
      if (persisted) dispatch({ type: 'hydrate', state: { draft: persisted.draft, published: persisted.published, closets: persisted.closets, activeClosetId: persisted.activeClosetId, wardrobeItems: persisted.wardrobeItems } });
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
  const setDraft = useCallback((draft: FitCheckDraft) => dispatch({ type: 'setDraft', draft }), []);
  const renamePublishedLook = useCallback((id: string, title: string) => {
    if (isHydrated) dispatch({ type: 'renameLook', id, title });
  }, [isHydrated]);
  const setFavoriteLook = useCallback((id: string, favorite: boolean) => {
    if (isHydrated) dispatch({ type: 'favoriteLook', id, favorite });
  }, [isHydrated]);
  const recordLookView = useCallback((id: string) => {
    if (isHydrated) dispatch({ type: 'viewedLook', id });
  }, [isHydrated]);
  const resetDraft = useCallback(() => {
    dispatch({ type: 'resetDraft' });
    setEditingPublishedId(undefined);
  }, []);

  useEffect(() => {
    if (isHydrated) void save(state);
  }, [isHydrated, save, state]);

  // Once per launch: copy photos saved by older versions (which kept only the camera's
  // temporary address) into Wearence's storage while they still exist, then delete kept
  // photos that no draft or outfit uses any more.
  const tidied = useRef(false);
  useEffect(() => {
    // The profile photo lives in the same folder, so wait for the account too.
    if (!isHydrated || !account.isHydrated || tidied.current) return;
    tidied.current = true;
    const uris = photoUrisInUse(state);
    void (async () => {
      const referenced: string[] = [];
      for (const uri of uris) {
        let current = uri;
        // Saved under the app's old folder path (iOS moves it on update): point at the file now.
        const moved = resolvePhoto(uri);
        if (moved !== uri && photoAvailable(moved)) {
          dispatch({ type: 'photoKept', from: uri, to: moved });
          referenced.push(moved);
          continue;
        }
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
      await forgetUnusedPhotos([...referenced, account.profilePhotoUri, account.profilePortrait?.uri, account.sideProfilePhotoUri]).catch(() => 0);
    })();
    // Runs once, with the outfits as first loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, account.isHydrated]);

  // Check the photos of outfits being shared that were saved offline (or shared after being
  // private) once online. Private outfits' photos are never sent.
  const toCheck = () => state.published.filter((fit) => needsScreeningFor(fit, closetOf(state.closets, fit)));
  const unchecked = toCheck().map((fit) => fit.id).join();
  useEffect(() => {
    if (!isHydrated || isOffline || !unchecked || checking.current) return;
    checking.current = true;
    void (async () => {
      for (const fit of toCheck()) {
        try {
          const screening = combineScreenings(await screenImages(fit.images, teen));
          if (screening.status === 'pending') break; // Still unreachable: try again later.
          dispatch({ type: 'screened', id: fit.id, screening });
        } catch {
          // A photo itself could not be checked; keep the outfit private to its owner.
          dispatch({ type: 'screened', id: fit.id, screening: { status: 'limited', checkedAt: new Date().toISOString() } });
        }
      }
      checking.current = false;
    })();
    // Only re-run when the set of unchecked outfits or connectivity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, isOffline, unchecked, teen]);

  const value = useMemo<FitCheckContextValue>(() => {
    const activeCloset = state.closets.find((closet) => closet.id === state.activeClosetId) ?? state.closets[0] ?? ownCloset();
    const deleteFiles = (uris: string[]) => {
      // If deleting a file fails, the launch-time tidy-up removes it later.
      for (const uri of uris) void deletePhoto(uri).catch(() => undefined);
    };
    return {
      ...state,
      renameLook: renamePublishedLook,
      setFavoriteLook,
      recordLookView,
      activeCloset,
      inventory: collectWardrobeItems(state).filter(item => item.closetId === activeCloset.id),
      saveItem: async (item) => {
        if (!isHydrated || item.closetId !== activeCloset.id || !item.photo.uri || !item.garment.category) throw new AppError('validation', 'Choose an item photo and category in this closet.');
        const next = saveWardrobeItem(state, item);
        await saveFitCheckState(next);
        dispatch({ type: 'hydrate', state: next });
      },
      closetOutfits: outfitsIn(state.published, activeCloset.id),
      setActiveCloset: (id) => dispatch({ type: 'setActiveCloset', id }),
      addChildCloset: (name) => dispatch({ type: 'addChildCloset', name }),
      renameCloset: (id, name) => dispatch({ type: 'renameCloset', id, name }),
      deleteCloset: (id) => {
        const { unusedPhotos } = withoutCloset(state, id);
        dispatch({ type: 'deleteCloset', id });
        deleteFiles(unusedPhotos);
      },
      editingPublishedId,
      editPublished: (id) => {
        const fit = state.published.find((item) => item.id === id);
        if (!fit) return;
        dispatch({ type: 'setDraft', draft: { images: [...fit.images], garments: [...fit.garments] } });
        setEditingPublishedId(id);
      },
      setOutfitVisibility: (id, visibility) => {
        const fit = state.published.find((item) => item.id === id);
        if (!fit || (visibility === 'community' && !canShareFrom(closetOf(state.closets, fit)))) return;
        dispatch({ type: 'setVisibility', id, visibility });
      },
      isHydrated,
      storageError,
      retryStorage: () => (storageError?.operation === 'load' ? load() : save(state)),
      setDraft,
      resetDraft,
      getPublishedFitCheck: (id) => state.published.find((fit) => fit.id === id),
      deletePublished: (id) => {
        const { unusedPhotos } = withoutOutfit(state, id);
        dispatch({ type: 'deletePublished', id });
        deleteFiles(unusedPhotos);
      },
      publishDraft: async ({ visibility: chosen = DEFAULT_VISIBILITY } = {}) => {
        const { images, garments } = state.draft;
        if (!images.length) {
          throw new AppError('validation', 'Add an outfit photo before publishing.', { fields: { images: 'An outfit photo is required.' } });
        }
        const photoProblem = itemPhotoProblem(state.draft);
        if (photoProblem) throw new AppError('validation', photoProblem);
        if (!isHydrated) {
          // Saving now would replace outfits that are still on the device but not yet loaded.
          throw new AppError('storage', 'Saved outfits have not finished loading.');
        }
        const visibility = canShareFrom(activeCloset) ? chosen : 'private';
        // Photos are checked only when sharing. A blocked photo is not shared and the draft
        // stays so it can be removed, replaced or kept private; if they cannot be checked now,
        // the outfit stays visible only to its owner until they are.
        let screening: PhotoScreening | undefined;
        if (visibility === 'community') {
          const results = await screenImages(images, teen);
          const blocked = results.findIndex((result) => result.status === 'blocked');
          if (blocked >= 0) {
            throw new AppError('validation', images.length > 1 ? `Photo ${blocked + 1}: ${BLOCKED_PHOTO_MESSAGE}` : BLOCKED_PHOTO_MESSAGE, { code: 'photo_blocked' });
          }
          screening = combineScreenings(results);
        }
        const existing = editingPublishedId ? state.published.find((item) => item.id === editingPublishedId) : undefined;
        const fitCheck: PublishedFitCheck = existing
          ? { ...existing, visibility, images, garments, ...(screening ? { screening } : {}) }
          : { id: `fit-${Date.now()}`, closetId: activeCloset.id, visibility, images, garments, publishedAt: new Date().toISOString(), ...(screening ? { screening } : {}) };
        if (!screening) delete fitCheck.screening;
        const published = existing
          ? state.published.map((item) => (item.id === existing.id ? fitCheck : item))
          : [fitCheck, ...state.published];
        // Persist before committing so a failed save leaves the draft untouched for a retry.
        try {
          await saveFitCheckState({ ...state, draft: emptyDraft(), published, wardrobeItems: collectWardrobeItems({ ...state, published }) });
        } catch (error) {
          throw toAppError(error, { fallback: 'storage' });
        }
        dispatch({ type: existing ? 'updatePublished' : 'publish', fitCheck });
        dispatch({ type: 'resetDraft' });
        setEditingPublishedId(undefined);
        if (existing) {
          const kept = new Set(photoUrisInUse({ ...state, draft: emptyDraft(), published, wardrobeItems: collectWardrobeItems({ ...state, published }) }));
          deleteFiles(existing.images.filter((image) => !kept.has(image.uri)).map((image) => image.uri));
        }
        return fitCheck;
      },
    };
  }, [renamePublishedLook, setFavoriteLook, recordLookView, editingPublishedId, isHydrated, load, resetDraft, save, setDraft, state, storageError, teen]);

  return <FitCheckContext.Provider value={value}>{children}</FitCheckContext.Provider>;
}

/** Check an outfit's photos one at a time (each is an upload), in order. */
async function screenImages(images: OutfitImage[], teen: boolean) {
  const results: PhotoScreening[] = [];
  for (const image of images) results.push(await screenPhoto(image.uri, { teen }));
  return results;
}

export function useFitCheck() {
  const value = useContext(FitCheckContext);
  if (!value) throw new Error('useFitCheck must be used inside FitCheckProvider.');
  return value;
}
