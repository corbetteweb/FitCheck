import type { IncomingMessage } from 'node:http';
import { ApiError, bearer, type Reply } from '../http.ts';
import type { AccountService } from '../accounts/service.ts';
import { MAX_PHOTO_BYTES, readImage } from './screening.ts';

export type PortraitFetcher = (url: string, init: RequestInit) => Promise<Response>;

/** A private segmentation worker returns original pixels with an alpha mask, never a generated face/outfit. */
export class PortraitService {
  private sent: number[] = [];
  private busy = false;
  constructor(privateFetcher: PortraitFetcher, config: { endpoint?: string; token?: string; maxPerHour: number }, clock = Date.now) {
    this.fetcher = privateFetcher; this.config = config; this.clock = clock;
  }
  private readonly fetcher: PortraitFetcher;
  private readonly config: { endpoint?: string; token?: string; maxPerHour: number };
  private readonly clock: () => number;
  get configured() { return Boolean(this.config.endpoint); }

  async isolate(image: Buffer, contentType: string) {
    if (!this.configured) throw new ApiError(503, 'portrait_unavailable', 'Portrait background removal is not available yet. Your original photo is unchanged.');
    const now = this.clock();
    this.sent = this.sent.filter((at) => now - at < 3_600_000);
    if (this.busy || this.sent.length >= this.config.maxPerHour) throw new ApiError(429, 'portrait_busy', 'Portrait processing is busy. Try again later.', 60);
    this.sent.push(now);
    this.busy = true;
    try {
      const form = new FormData();
      form.append('file', new Blob([new Uint8Array(image)], { type: contentType }), 'portrait');
      // Explicit human model: do not inherit rembg's default or regenerate the subject.
      form.append('model', 'u2net_human_seg');
      const response = await this.fetcher(this.config.endpoint!, {
        method: 'POST', body: form, redirect: 'error', signal: AbortSignal.timeout(60_000),
        headers: this.config.token ? { Authorization: `Bearer ${this.config.token}` } : {},
      });
      if (!response.ok || !response.body) throw new Error('Worker failed');
      const reader = response.body.getReader();
      const chunks: Buffer[] = [];
      let size = 0;
      try {
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > MAX_PHOTO_BYTES) throw new Error('Worker image too large');
          chunks.push(Buffer.from(value));
        }
      } finally { await reader.cancel().catch(() => undefined); }
      const png = Buffer.concat(chunks);
      if (png.length < 33 || !png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) || png.toString('ascii', 12, 16) !== 'IHDR' || ![4, 6].includes(png[25])) throw new Error('Worker must return an alpha PNG');
      return { pngBase64: png.toString('base64') };
    } catch {
      throw new ApiError(503, 'portrait_unavailable', 'The background could not be removed right now. Your original photo is unchanged.');
    } finally { this.busy = false; }
  }
}

export async function handlePortraitRoute(request: IncomingMessage, url: URL, service: PortraitService, accounts?: AccountService): Promise<Reply | undefined> {
  if (url.pathname !== '/content/profile-portrait') return undefined;
  if (!accounts) throw new ApiError(503, 'portrait_unavailable', 'Sign-in and portrait processing are not available yet.');
  accounts.authenticate(bearer(request));
  if (request.method === 'GET') return { status: 200, body: { available: service.configured } };
  if (request.method !== 'POST') throw new ApiError(405, 'method_not_allowed', 'Use POST to process a portrait.');
  const image = await readImage(request);
  const contentType = String(request.headers['content-type']).split(';')[0];
  return { status: 200, body: await service.isolate(image, contentType) };
}
