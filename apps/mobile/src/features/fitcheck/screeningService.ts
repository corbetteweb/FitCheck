import { apiEnabled, apiUrl } from '@/features/api/client';
import { AppError } from '@/features/errors/appError';
import { photoAvailable, uploadPhoto } from '@/features/photos/photoStore';

import { type PhotoScreening, screeningFromReply } from './screening';

/**
 * Check a photo before it is shared. The photo is the copy Wearence keeps on the device
 * (features/photos), sent natively so screening never depends on JavaScript reading a
 * temporary camera file.
 *
 * Returns 'pending' when the service cannot be reached now (offline, busy), so publishing
 * still works and the check happens later, and 'limited' when the photo is no longer on the
 * device. Throws a validation AppError when the service says the photo itself is unusable
 * (too large, unsupported type).
 */
export async function screenPhoto(uri: string, { teen = false }: { teen?: boolean } = {}): Promise<PhotoScreening> {
  const url = apiUrl('/content/screen');
  if (!apiEnabled || !url) return { status: 'unscreened' };
  // A missing photo is kept private to its owner rather than blocking with a confusing error.
  if (!photoAvailable(uri)) return { status: 'limited', checkedAt: new Date().toISOString() };

  let reply: { status: number; body: string };
  try {
    reply = await uploadPhoto(url, uri, teen ? { 'X-Age-Band': 'teen' } : {});
  } catch {
    return { status: 'pending' };
  }
  const result = screeningFromReply(reply.status, reply.body);
  if (result.status === 'photo_problem') {
    throw new AppError('validation', result.message || 'This photo could not be checked. Try a JPEG or PNG photo.', { code: result.code, status: reply.status });
  }
  return result;
}
