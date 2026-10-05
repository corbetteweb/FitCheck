import { appErrorFromResponse, toAppError } from '@/features/errors/appError';

/** The FitCheck API (apps/api). Falls back to the catalog API URL for single-server setups. */
const API_URL = (process.env.EXPO_PUBLIC_API_URL || process.env.EXPO_PUBLIC_CATALOG_API_URL)?.replace(/\/$/, '');
const TIMEOUT_MS = 8000;
const UPLOAD_TIMEOUT_MS = 30_000;

export const apiEnabled = Boolean(API_URL);

/** The full address of an API path, or undefined when no API is configured. */
export function apiUrl(path: string) {
  return API_URL ? `${API_URL}${path}` : undefined;
}

/** Call the API with a timeout; failures become AppErrors the UI can describe. */
export async function apiCall(path: string, init: { method?: string; token?: string; body?: unknown; unavailable?: string } = {}): Promise<Record<string, unknown>> {
  if (!API_URL) throw toAppError(new Error(init.unavailable ?? 'This is not available yet.'), { fallback: 'server' });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: init.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
    });
    const body = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) throw appErrorFromResponse(response.status, body);
    return body;
  } catch (error) {
    throw toAppError(error);
  } finally {
    clearTimeout(timeout);
  }
}

/** Upload raw bytes (for example a photo) and read the JSON reply, with the same errors as apiCall. */
export async function apiUpload(path: string, body: Blob, contentType: string, headers: Record<string, string> = {}): Promise<Record<string, unknown>> {
  if (!API_URL) throw toAppError(new Error('This is not available yet.'), { fallback: 'server' });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, { method: 'POST', headers: { 'Content-Type': contentType, ...headers }, body, signal: controller.signal });
    const json = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) throw appErrorFromResponse(response.status, json);
    return json;
  } catch (error) {
    throw toAppError(error);
  } finally {
    clearTimeout(timeout);
  }
}
