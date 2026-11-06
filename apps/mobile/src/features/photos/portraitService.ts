import { apiUrl } from '@/features/api/client';
import { AppError, appErrorFromResponse } from '@/features/errors/appError';
import { keepPng, uploadPhoto } from './photoStore';

export async function isolateProfilePortrait(uri: string, token?: string): Promise<string> {
  const url = apiUrl('/content/profile-portrait');
  if (!url || !token) throw new AppError('server', 'Portrait background removal is not available yet. Your original photo is unchanged.');
  const response = await uploadPhoto(url, uri, { Authorization: `Bearer ${token}` });
  let body: Record<string, unknown>;
  try { body = JSON.parse(response.body); } catch { throw new AppError('server', 'The portrait could not be processed. Try again.'); }
  if (response.status < 200 || response.status >= 300) throw appErrorFromResponse(response.status, body);
  if (typeof body.pngBase64 !== 'string' || body.pngBase64.length > 12 * 1024 * 1024 || !body.pngBase64.startsWith('iVBORw0KGgo') || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.pngBase64)) throw new AppError('server', 'The portrait could not be processed. Your original photo is unchanged.');
  return keepPng(body.pngBase64);
}
