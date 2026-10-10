import { Directory, File, Paths, UploadType } from 'expo-file-system';

import { AppError } from '@/features/errors/appError';

import { currentPhotoUri, isKeptPhoto, keptPhotoName, newPhotoName, PHOTO_FOLDER, photoExtension, photoMimeType, unreferencedPhotos } from './photoFiles';

/**
 * Keeping photos on Android and iOS. The camera and image picker return files in a cache
 * the system may clear, so each photo is copied into Wearence's own folder in the app's
 * document directory the moment it is chosen. Drafts, screening and published outfits all
 * use that copy.
 */
export const photosAreDurable = true;

const folder = () => new Directory(Paths.document, PHOTO_FOLDER);

/** Where a saved photo is now (iOS changes the app's folder path on update or reinstall). */
export function resolvePhoto(uri: string): string;
export function resolvePhoto(uri: string | undefined): string | undefined;
export function resolvePhoto(uri: string | undefined) {
  return uri ? currentPhotoUri(uri, folder().uri) : uri;
}

/** Keep a photo the member took or picked, returning the address to save with the draft. */
export async function keepPhoto(uri: string, mimeType?: string): Promise<string> {
  const dir = folder();
  if (isKeptPhoto(uri, dir.uri)) return uri;
  // Kept before the app's folder moved: the file is in the current folder under the same name.
  if (keptPhotoName(uri) && new File(resolvePhoto(uri)).exists) return resolvePhoto(uri);
  try {
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    const destination = new File(dir, newPhotoName(photoExtension(uri, mimeType)));
    await new File(uri).copy(destination);
    return destination.uri;
  } catch (error) {
    throw new AppError('storage', "Wearence couldn't save this photo on your device. Check there is free space, then try again.", { cause: error });
  }
}

/** Keep a processed alpha PNG in app documents, independent of cache lifetimes. */
export async function keepPng(base64: string): Promise<string> {
  const dir = folder();
  const file = new File(dir, newPhotoName('png'));
  try {
    if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
    file.create();
    file.write(base64, { encoding: 'base64' });
    return file.uri;
  } catch (error) {
    if (file.exists) file.delete();
    throw new AppError('storage', 'The portrait could not be saved. Your original photo is unchanged.', { cause: error });
  }
}

/** Whether the photo is still on the device. */
export function photoAvailable(uri: string | undefined): boolean {
  if (!uri) return false;
  try {
    return new File(resolvePhoto(uri)).exists;
  } catch {
    return false;
  }
}

/**
 * Send a photo's bytes to `url` (photo screening), read natively from the kept file rather
 * than through JavaScript, which is unreliable for local files on Android.
 */
export async function uploadPhoto(url: string, uri: string, headers: Record<string, string>): Promise<{ status: number; body: string }> {
  const result = await new File(resolvePhoto(uri)).upload(url, { httpMethod: 'POST', uploadType: UploadType.BINARY_CONTENT, headers: { 'Content-Type': photoMimeType(uri), ...headers } });
  return { status: result.status, body: result.body };
}

/** Delete kept photos no outfit refers to (discarded drafts). Returns how many were deleted. */
export async function forgetUnusedPhotos(referenced: (string | undefined)[]): Promise<number> {
  const dir = folder();
  if (!dir.exists) return 0;
  const files = dir.list().filter((entry): entry is File => entry instanceof File);
  const unused = new Set(unreferencedPhotos(files.map((file) => file.uri), referenced));
  let removed = 0;
  for (const file of files) {
    if (!unused.has(file.uri)) continue;
    try {
      file.delete();
      removed += 1;
    } catch {
      // Try again next time.
    }
  }
  return removed;
}

/** Delete one kept photo. Photos outside Wearence's folder are never touched. */
export async function deletePhoto(uri: string): Promise<void> {
  const current = resolvePhoto(uri);
  if (!isKeptPhoto(current, folder().uri)) return;
  const file = new File(current);
  if (file.exists) file.delete();
}

/** Delete every photo Wearence kept on this device (starting over). */
export async function deleteAllPhotos(): Promise<void> {
  const dir = folder();
  if (dir.exists) dir.delete();
}
