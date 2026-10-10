/**
 * Keeping photos on the device: the web fallback. Browsers have no app file storage, so
 * picked photos keep their own address (web is a preview build; the Android and iOS
 * version is photoStore.native.ts, which copies each photo into app storage).
 */
export const photosAreDurable = false;

/** Where a saved photo is now (web addresses never move). */
export function resolvePhoto(uri: string): string;
export function resolvePhoto(uri: string | undefined): string | undefined;
export function resolvePhoto(uri: string | undefined) {
  return uri;
}

/** Keep a photo the member took or picked, returning the address to save with the draft. */
export async function keepPhoto(uri: string, _mimeType?: string): Promise<string> {
  return uri;
}

/** Persist the small alpha PNG returned by the private portrait worker. */
export async function keepPng(base64: string): Promise<string> {
  return `data:image/png;base64,${base64}`;
}

/** Whether the photo can still be read. */
export function photoAvailable(uri: string | undefined): boolean {
  return Boolean(uri);
}

/** Send a photo's bytes to `url` (photo screening). Throws if it cannot be sent. */
export async function uploadPhoto(url: string, uri: string, headers: Record<string, string>): Promise<{ status: number; body: string }> {
  const blob = await (await fetch(uri)).blob();
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg', ...headers }, body: blob });
  return { status: response.status, body: await response.text() };
}

/** Delete kept photos no outfit refers to. Returns how many were deleted. */
export async function forgetUnusedPhotos(_referenced: (string | undefined)[]): Promise<number> {
  return 0;
}

/** Delete one kept photo (web keeps no files). */
export async function deletePhoto(_uri: string): Promise<void> {}

/** Delete every kept photo (web keeps no files). */
export async function deleteAllPhotos(): Promise<void> {}
