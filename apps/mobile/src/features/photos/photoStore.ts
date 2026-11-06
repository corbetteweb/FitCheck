/** Browser-local photo bytes, stored separately from account and wardrobe metadata. */
const CACHE = 'wearence-photos-v1';
const PREFIX = '/_wearence/photos/';
const WORKER = '/wearence-photos-sw.js';
export const photosAreDurable = true;

export function resolvePhoto(uri: string): string;
export function resolvePhoto(uri: string | undefined): string | undefined;
export function resolvePhoto(uri: string | undefined) {
  return uri;
}

function managed(uri: string) {
  return uri.startsWith(location.origin + PREFIX);
}

// First-time installation needs to claim this tab before any saved URL can be displayed.
async function prepareReader() {
  if (!('serviceWorker' in navigator) || !('caches' in window)) {
    throw new Error('This browser cannot store photos here. Open Wearence over HTTPS with site storage enabled.');
  }
  const workers = navigator.serviceWorker;
  const controlsPage = () => workers.controller?.scriptURL === location.origin + WORKER;
  if (controlsPage()) return;
  await workers.register(WORKER, { scope: '/' });
  await new Promise<void>((resolve, reject) => {
    const finish = () => {
      if (!controlsPage()) return;
      clearTimeout(timer);
      workers.removeEventListener('controllerchange', finish);
      resolve();
    };
    const timer = setTimeout(() => {
      workers.removeEventListener('controllerchange', finish);
      reject(new Error('Photo storage could not start. Reload Wearence and try again.'));
    }, 15000);
    workers.addEventListener('controllerchange', finish);
    finish();
  });
}

export async function keepPhoto(uri: string, mimeType?: string): Promise<string> {
  if (managed(uri)) return uri;
  // Previously saved remote images already have a persistent address.
  if (!uri.startsWith('blob:') && !uri.startsWith('data:')) return uri;
  await prepareReader();
  const response = await fetch(uri);
  if (!response.ok) throw new Error('This photo is unavailable. Choose the original again.');
  const blob = await response.blob();
  const type = blob.type || mimeType || 'image/jpeg';
  if (!blob.size || !type.startsWith('image/')) throw new Error('Choose a non-empty image file.');
  const key = location.origin + PREFIX + Date.now() + '-' + crypto.randomUUID();
  const cache = await caches.open(CACHE);
  try {
    await cache.put(key, new Response(blob, { headers: {
      'Content-Type': type,
      'Content-Security-Policy': "sandbox; default-src 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    } }));
  } catch {
    throw new Error('Wearence could not store the photo. Check available browser storage and try again.');
  }
  return key;
}

export function keepPng(base64: string): Promise<string> {
  return keepPhoto('data:image/png;base64,' + base64);
}

export function photoAvailable(uri: string | undefined): boolean {
  return Boolean(uri);
}

export async function uploadPhoto(url: string, uri: string, headers: Record<string, string>): Promise<{ status: number; body: string }> {
  const source = await fetch(uri);
  if (!source.ok) throw new Error('The saved photo is unavailable.');
  const blob = await source.blob();
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': blob.type || 'image/jpeg', ...headers }, body: blob });
  return { status: response.status, body: await response.text() };
}

export async function forgetUnusedPhotos(referenced: (string | undefined)[]): Promise<number> {
  if (!('caches' in window) || !(await caches.has(CACHE))) return 0;
  const cache = await caches.open(CACHE);
  const kept = new Set(referenced);
  // Other tabs and open pickers can hold newly imported photos before saving their metadata.
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  let removed = 0;
  for (const request of await cache.keys()) {
    const created = Number(request.url.slice((location.origin + PREFIX).length).split('-')[0]);
    if (managed(request.url) && created < cutoff && !kept.has(request.url) && await cache.delete(request)) removed++;
  }
  return removed;
}

export async function deletePhoto(uri: string): Promise<void> {
  if (managed(uri) && await caches.has(CACHE)) await (await caches.open(CACHE)).delete(uri);
}

export async function deleteAllPhotos(): Promise<void> {
  if ('caches' in window) await caches.delete(CACHE);
}
