/**
 * The outfit model, without React: an outfit has one or more photos (the first is the
 * cover) and tagged garments, each tag pinned to a point on one of the photos. Kept free
 * of app imports so the rules can be tested directly.
 */
import type { PhotoScreening } from './screening';

/** One photo of an outfit, for example worn, on a hanger, or laid flat. */
export type OutfitImage = {
  id: string;
  uri: string;
  /** What the photo shows, read out by screen readers. */
  description?: string;
};

/** Where a garment is in a photo: x and y from 0 to 1, on the photo with `imageId`. */
export type ImageTag = { x: number; y: number; imageId?: string };

export type GarmentDraft = {
  id: string;
  category: string;
  imageTag?: ImageTag;
  /** Dedicated flat-lay photo of this individual item, separate from the outfit cover. */
  flatLayImageId?: string;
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
  construction?: string;
  footwearType?: string;
  size?: string;
  sizeSystem?: string;
  upperMaterial?: string;
  liningMaterial?: string;
  soleMaterial?: string;
  styleCode?: string;
  madeIn?: string;
  careText?: string;
  styleTags?: string;
  price?: string;
  sourceType?: 'owned' | 'thrifted' | 'borrowed' | 'new';
};

export type FitCheckDraft = { images: OutfitImage[]; garments: GarmentDraft[]; flowStartedAt?: string };
/** Who can see a saved outfit (features/fitcheck/closets.ts). */
export type Visibility = 'private' | 'community';
/**
 * A saved outfit, in one closet. `screening` covers all of its photos and is only done for
 * outfits being shared (features/fitcheck/screening.ts).
 */
export type PublishedFitCheck = { id: string; closetId: string; visibility: Visibility; images: OutfitImage[]; garments: GarmentDraft[]; publishedAt: string; title?: string; isFavorite?: boolean; viewCount?: number; screening?: PhotoScreening };
export type WardrobeItem = { id: string; closetId: string; garment: GarmentDraft; photo: OutfitImage };
export type OutfitState = { draft: FitCheckDraft; published: PublishedFitCheck[]; wardrobeItems?: WardrobeItem[] };

export const MAX_OUTFIT_IMAGES = 20;
export const MAX_IMAGE_DESCRIPTION = 200;

export const emptyDraft = (): FitCheckDraft => ({ images: [], garments: [] });

export function newImageId(now = Date.now(), random = Math.random()) {
  return `img-${now.toString(36)}-${Math.floor(random * 36 ** 5).toString(36)}`;
}

/** The cover photo: the first one. */
export function coverOf(outfit: { images: OutfitImage[] }): OutfitImage | undefined {
  return outfit.images[0];
}

/** Stored category IDs stay as saved ('Shoes'); members see Footwear. */
export function categoryLabel(category: string) {
  return category === 'Shoes' ? 'Footwear' : category;
}

/** A garment's name as members see it. */
export function garmentName(garment: Pick<GarmentDraft, 'productName' | 'category'>) {
  return garment.productName?.trim() || categoryLabel(garment.category);
}

export type OutfitFilter = { category?: string; footwearType?: string };

/** An outfit matches when any of its garments does; a footwear type narrows Shoes garments only. */
export function matchesOutfitFilter(outfit: { garments: GarmentDraft[] }, filter: OutfitFilter) {
  if (!filter.category) return true;
  return outfit.garments.some((garment) => garment.category === filter.category
    && (!filter.footwearType || garment.footwearType === filter.footwearType));
}

/** The photo a tag is on. Tags saved before outfits had several photos are on the cover. */
export function tagImageId(tag: ImageTag | undefined, images: OutfitImage[]) {
  if (!tag) return undefined;
  return tag.imageId && images.some((image) => image.id === tag.imageId) ? tag.imageId : images[0]?.id;
}

/** Garments tagged on one photo, with their number in the outfit (1-based). */
export function garmentsOnImage(garments: GarmentDraft[], imageId: string, images: OutfitImage[]) {
  return garments.flatMap((garment, index) => (garment.imageTag && tagImageId(garment.imageTag, images) === imageId ? [{ garment, number: index + 1, tag: garment.imageTag }] : []));
}

/** Where a tag is, in words: "top left" … "bottom right". */
export function regionName(tag: { x: number; y: number }) {
  const columns = ['left', 'centre', 'right'];
  const rows = ['top', 'middle', 'bottom'];
  const column = columns[Math.min(2, Math.floor(tag.x * 3))];
  const row = rows[Math.min(2, Math.floor(tag.y * 3))];
  if (row === 'middle' && column === 'centre') return 'centre';
  return row === 'middle' ? `middle ${column}` : column === 'centre' ? `${row} centre` : `${row} ${column}`;
}

/** A plain description of a photo for screen readers. */
export function imageLabel(image: OutfitImage, index: number, count: number) {
  const position = count > 1 ? `Photo ${index + 1} of ${count}${index === 0 ? ', cover' : ''}` : 'Outfit photo';
  return image.description?.trim() ? `${position}: ${image.description.trim()}` : position;
}

// ---- Editing a draft's photos ----

export function addImage(images: OutfitImage[], uri: string, id = newImageId()): OutfitImage[] {
  if (images.length >= MAX_OUTFIT_IMAGES) return images;
  return [...images, { id, uri }];
}

/** Remove a photo; garments tagged on it lose their tag (the garment details stay). */
export function removeImage(draft: FitCheckDraft, imageId: string): FitCheckDraft {
  if (!draft.images.some((image) => image.id === imageId)) return draft;
  // Tags that relied on "the cover" first say which photo they are on, before the cover changes.
  const pinned = pinTags(draft);
  const garments = pinned.garments.map((garment): GarmentDraft => {
    const next = { ...garment };
    if (next.imageTag?.imageId === imageId) delete next.imageTag;
    if (next.flatLayImageId === imageId) delete next.flatLayImageId;
    return next;
  });
  return { images: draft.images.filter((image) => image.id !== imageId), garments };
}

/** Move a photo earlier (-1) or later (+1). */
export function moveImage(images: OutfitImage[], imageId: string, delta: -1 | 1): OutfitImage[] {
  const index = images.findIndex((image) => image.id === imageId);
  const target = index + delta;
  if (index < 0 || target < 0 || target >= images.length) return images;
  const next = [...images];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Make a photo the cover by moving it first. */
export function makeCover(images: OutfitImage[], imageId: string): OutfitImage[] {
  const image = images.find((item) => item.id === imageId);
  return image ? [image, ...images.filter((item) => item.id !== imageId)] : images;
}

export function describeImage(images: OutfitImage[], imageId: string, description: string): OutfitImage[] {
  const text = description.slice(0, MAX_IMAGE_DESCRIPTION);
  return images.map((image) => (image.id === imageId ? { ...image, description: text || undefined } : image));
}

/** Pin every tag to an explicit photo, so reordering photos never moves a tag. */
export function pinTags(draft: FitCheckDraft): FitCheckDraft {
  return { ...draft, garments: draft.garments.map((garment) => (garment.imageTag && !garment.imageTag.imageId ? { ...garment, imageTag: { ...garment.imageTag, imageId: tagImageId(garment.imageTag, draft.images) } } : garment)) };
}

// ---- Photos across all outfits ----

/** Every photo address the draft and outfits use. */
export function photoUrisInUse(state: OutfitState) {
  return [...new Set([...state.draft.images, ...state.published.flatMap((fit) => fit.images), ...(state.wardrobeItems ?? []).map(item => item.photo)].map((image) => image.uri))];
}

/** The outfits with one photo address replaced by another (after the photo is kept). */
export function movePhoto<T extends OutfitState>(state: T, from: string, to: string): T {
  const swap = (images: OutfitImage[]) => (images.some((image) => image.uri === from) ? images.map((image) => (image.uri === from ? { ...image, uri: to } : image)) : images);
  return {
    ...state,
    wardrobeItems: state.wardrobeItems?.map(item => ({ ...item, photo: swap([item.photo])[0] })),
    draft: { ...state.draft, images: swap(state.draft.images) },
    published: state.published.map((fit) => ({ ...fit, images: swap(fit.images) })),
  };
}

/** The outfits without one published outfit, and its photos nothing else uses any more. */
export function withoutOutfit<T extends OutfitState>(state: T, id: string): { state: T; unusedPhotos: string[] } {
  const removed = state.published.find((fit) => fit.id === id);
  if (!removed) return { state, unusedPhotos: [] };
  const next = { ...state, published: state.published.filter((fit) => fit.id !== id) };
  const stillUsed = new Set(photoUrisInUse(next));
  return { state: next, unusedPhotos: [...new Set(removed.images.map((image) => image.uri))].filter((uri) => !stillUsed.has(uri)) };
}

// ---- Screening an outfit's photos ----

const SEVERITY = { blocked: 4, limited: 3, pending: 2, unscreened: 1, allowed: 0 } as const;

/** One result for an outfit: the strictest of its photos' results. */
export function combineScreenings(results: PhotoScreening[]): PhotoScreening {
  if (!results.length) return { status: 'pending' };
  return results.reduce((worst, result) => (SEVERITY[result.status] > SEVERITY[worst.status] ? result : worst));
}

// ---- Saved data from earlier versions ----

type LegacyDraft = { imageUri?: string; images?: OutfitImage[]; garments?: GarmentDraft[]; flowStartedAt?: string };
type LegacyOutfit = Omit<PublishedFitCheck, 'images' | 'closetId' | 'visibility'> & { imageUri?: string; images?: OutfitImage[]; closetId?: string; visibility?: Visibility };

/** Outfits saved before several photos were allowed had one `imageUri`; it becomes the cover. */
export function upgradeOutfitState(raw: { draft?: LegacyDraft; published?: LegacyOutfit[] }): OutfitState {
  const toImages = (item: { imageUri?: string; images?: OutfitImage[] }, id: string) =>
    Array.isArray(item.images) ? item.images : item.imageUri ? [{ id, uri: item.imageUri }] : [];
  const draftImages = toImages(raw.draft ?? {}, 'img-draft');
  const draft = pinTags({
    images: draftImages,
    garments: raw.draft?.garments ?? [],
    ...(raw.draft?.flowStartedAt ? { flowStartedAt: raw.draft.flowStartedAt } : {}),
  });
  const published = (raw.published ?? []).map((fit) => {
    const { imageUri: _legacy, ...rest } = fit;
    const images = toImages(fit, `img-${fit.id}`);
    return { ...rest, ...pinTags({ images, garments: fit.garments ?? [] }) } as PublishedFitCheck;
  });
  return { draft, published };
}

/** Require a separate full-outfit cover and one distinct flat-lay photo per item. */
export function itemPhotoProblem(draft: FitCheckDraft): string | undefined {
  const used = new Set<string>();
  for (const garment of draft.garments) {
    if (!garment.flatLayImageId || !draft.images.some(image => image.id === garment.flatLayImageId)) return 'Choose a flat-lay photo for each clothing item and accessory.';
    if (garment.flatLayImageId === draft.images[0]?.id) return 'Keep a full outfit photo as the cover, separate from individual item photos.';
    if (used.has(garment.flatLayImageId)) return 'Each item needs its own flat-lay photo.';
    used.add(garment.flatLayImageId);
  }
}

/** Reuse an item from this closet, preserving identity but not its old outfit tag. */
export function reuseWardrobeItem(draft: FitCheckDraft, source: PublishedFitCheck, itemId: string): FitCheckDraft {
  const garment = source.garments.find(item => item.id === itemId);
  if (!garment || draft.garments.some(item => item.id === itemId)) return draft;
  const photo = source.images.find(image => image.id === garment.flatLayImageId);
  if (!photo) return draft;
  const existing = draft.images.find(image => image.uri === photo.uri);
  if (!existing && draft.images.length >= MAX_OUTFIT_IMAGES) return draft;
  const image = existing ?? { ...photo, id: newImageId() };
  return {
    ...draft,
    images: existing ? draft.images : [...draft.images, image],
    garments: [...draft.garments, { ...garment, imageTag: undefined, flatLayImageId: image.id }],
  };
}

/** Only search outfits already scoped to the active closet by the caller. */
export function outfitsUsingItem(outfits: PublishedFitCheck[], itemId: string): PublishedFitCheck[] {
  return outfits.filter(outfit => outfit.garments.some(item => item.id === itemId));
}

/** Promote existing outfit-backed items without discarding independent inventory. */
export function collectWardrobeItems(state: OutfitState): WardrobeItem[] {
  const items = new Map<string, WardrobeItem>();
  for (const fit of state.published) for (const garment of fit.garments) {
    const photo = fit.images.find(image => image.id === garment.flatLayImageId);
    const key = fit.closetId + ':' + garment.id;
    if (photo && !items.has(key)) items.set(key, { id: garment.id, closetId: fit.closetId, garment: { ...garment, imageTag: undefined }, photo });
  }
  for (const item of state.wardrobeItems ?? []) items.set(item.closetId + ':' + item.id, item);
  return [...items.values()];
}

/** Update shared item details while keeping each outfit's photo and tag snapshot. */
export function saveWardrobeItem<T extends OutfitState>(state: T, item: WardrobeItem): T {
  const items = collectWardrobeItems(state).filter(old => old.id !== item.id || old.closetId !== item.closetId);
  return { ...state, wardrobeItems: [...items, item], published: state.published.map(fit => fit.closetId !== item.closetId ? fit : {
    ...fit, garments: fit.garments.map(garment => garment.id !== item.id ? garment : {
      ...item.garment, id: item.id, imageTag: garment.imageTag, flatLayImageId: garment.flatLayImageId,
    }),
  }) };
}
