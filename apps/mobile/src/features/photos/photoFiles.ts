/**
 * Naming and bookkeeping for photos Wearence keeps on the device. Kept photos live in one
 * folder of the app's document directory, which the system does not clear, unlike the
 * camera and image-picker cache the picked file starts in.
 */
export const PHOTO_FOLDER = 'wearence-photos';

const EXTENSIONS: Record<string, string> = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/heic': 'heic', 'image/heif': 'heif', 'image/webp': 'webp' };
const KNOWN = new Set(Object.values(EXTENSIONS));
const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp' };

/** The file extension to keep a photo under, from its type or its name; JPEG if unknown. */
export function photoExtension(uri: string, mimeType?: string) {
  const fromType = mimeType ? EXTENSIONS[mimeType.toLowerCase()] : undefined;
  if (fromType) return fromType;
  const match = uri.split(/[?#]/)[0].match(/\.([a-z0-9]+)$/i);
  const ext = match?.[1].toLowerCase();
  if (ext === 'jpeg') return 'jpg';
  return ext && KNOWN.has(ext) ? ext : 'jpg';
}

/** The content type to send a kept photo with. */
export function photoMimeType(uri: string) {
  return MIME[photoExtension(uri)] ?? 'image/jpeg';
}

/** A new, unique file name for a kept photo. */
export function newPhotoName(extension: string, now = Date.now(), random = Math.random()) {
  return `photo-${now.toString(36)}-${Math.floor(random * 36 ** 6).toString(36).padStart(6, '0')}.${extension}`;
}

const folderPrefix = (folderUri: string) => (folderUri.endsWith('/') ? folderUri : `${folderUri}/`);

/** Whether a photo is already one Wearence keeps (inside its photo folder). */
export function isKeptPhoto(uri: string | undefined, folderUri: string) {
  return Boolean(uri && uri.startsWith(folderPrefix(folderUri)));
}

/** When a kept photo was saved, from its name; undefined for names Wearence did not give. */
export function photoKeptAt(uri: string) {
  const match = uri.match(/\/photo-([0-9a-z]+)-[0-9a-z]+\.[a-z0-9]+$/);
  return match ? parseInt(match[1], 36) : undefined;
}

/** The file name of a photo Wearence kept, from any address it was saved under. */
export function keptPhotoName(uri: string | undefined) {
  return uri?.match(new RegExp(`/${PHOTO_FOLDER}/(photo-[0-9a-z]+-[0-9a-z]+\\.[a-z0-9]+)$`))?.[1];
}

/**
 * A kept photo's address in the app's current photo folder. iOS moves the app's folder to a
 * new path whenever the app is updated or reinstalled, so a saved address can point to the
 * old place while the file is in the new one. Other addresses are returned unchanged.
 */
export function currentPhotoUri(uri: string, folderUri: string) {
  const name = keptPhotoName(uri);
  return name ? `${folderPrefix(folderUri)}${name}` : uri;
}

/** Photos kept in the last day are never tidied away: one may be on its way into a draft. */
export const RECENT_PHOTO_MS = 86_400_000;

/**
 * Kept photos no draft or published outfit refers to any more, which can be deleted. Recent
 * photos, and files Wearence did not name, are left alone.
 */
export function unreferencedPhotos(fileUris: string[], referenced: (string | undefined)[], now = Date.now()) {
  // Compared by file name, so a photo saved under an older folder path still counts.
  const keep = new Set(referenced.filter((uri): uri is string => Boolean(uri)).map((uri) => keptPhotoName(uri) ?? uri));
  return fileUris.filter((uri) => {
    if (keep.has(keptPhotoName(uri) ?? uri)) return false;
    const keptAt = photoKeptAt(uri);
    return keptAt !== undefined && now - keptAt > RECENT_PHOTO_MS;
  });
}
