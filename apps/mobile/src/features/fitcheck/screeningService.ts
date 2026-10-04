import { apiEnabled, apiUpload } from '@/features/api/client';
import { AppError, isAppError } from '@/features/errors/appError';

import type { PhotoScreening } from './screening';

/** Problems with the photo itself: retrying will not help, so the member needs to know. */
const PHOTO_PROBLEMS = new Set([413, 415, 422]);

/**
 * Check a photo before it is shared. Returns 'pending' when the service cannot be reached
 * now (offline, busy), so publishing still works and the check happens later, and
 * 'limited' when the photo cannot be read for checking. Throws a validation AppError when
 * the service says the photo itself is unusable (too large, unsupported type).
 */
export async function screenPhoto(uri: string, { teen = false }: { teen?: boolean } = {}): Promise<PhotoScreening> {
  if (!apiEnabled) return { status: 'unscreened' };
  let blob: Blob;
  try {
    blob = await (await fetch(uri)).blob();
  } catch {
    // The photo cannot be read for checking, so it is kept private to its owner rather
    // than blocking publishing with a confusing error.
    return { status: 'limited', checkedAt: new Date().toISOString() };
  }
  try {
    const result = await apiUpload('/content/screen', blob, blob.type || 'image/jpeg', teen ? { 'X-Age-Band': 'teen' } : {});
    const outcome = result.outcome;
    if (outcome === 'allowed' || outcome === 'limited' || outcome === 'blocked') return { status: outcome, checkedAt: new Date().toISOString() };
    return { status: 'pending' };
  } catch (error) {
    if (isAppError(error) && error.status && PHOTO_PROBLEMS.has(error.status)) {
      throw new AppError('validation', error.message || 'This photo could not be checked. Try a JPEG or PNG photo.', { code: error.code, status: error.status });
    }
    return { status: 'pending' };
  }
}
