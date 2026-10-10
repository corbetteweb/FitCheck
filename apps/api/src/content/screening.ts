import type { IncomingMessage } from 'node:http';

import { type SafeSearch, screeningDecision } from '@fitcheck/safety';

import { ApiError, type Reply } from '../http.ts';

/**
 * Photo screening before an outfit is shared: the image is sent to Google Cloud Vision
 * SafeSearch, the result is mapped by the shared policy, and the image is discarded.
 * Nothing about the photo is stored here (docs/safety.md, "Photo screening").
 */
export type VisionFetcher = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const VISION_URL = 'https://vision.googleapis.com/v1/images:annotate';

/**
 * Vision is called either with an API key or, on Google Cloud (Cloud Run), with the
 * service account's access token, so no key is needed there. `endpoint` defaults to
 * Google's; it can point at a regional endpoint or a test stand-in.
 */
export type ScreeningConfig = { apiKey?: string; accessToken?: () => Promise<string>; maxPerHour: number; endpoint?: string };

export class PhotoScreeningService {
  private readonly fetcher: VisionFetcher;
  private readonly config: ScreeningConfig;
  private readonly clock: () => Date;
  private readonly sent = new Map<string, number[]>();

  constructor(fetcher: VisionFetcher, config: ScreeningConfig, clock: () => Date = () => new Date()) {
    this.fetcher = fetcher;
    this.config = config;
    this.clock = clock;
  }

  get configured() {
    return Boolean(this.config.apiKey || this.config.accessToken);
  }

  private throttle(source: string) {
    const now = this.clock().getTime();
    const recent = (this.sent.get(source) ?? []).filter((at) => now - at < 3_600_000);
    if (recent.length >= this.config.maxPerHour) throw new ApiError(429, 'too_many_photos', 'Too many photos were checked. Try again later.', 3600);
    this.sent.set(source, [...recent, now]);
  }

  /** Screen one photo. Without credentials (development) photos pass unscreened. */
  async screen(image: Buffer, { minor = false, source = 'unknown' }: { minor?: boolean; source?: string } = {}) {
    if (!this.configured) return { outcome: 'allowed' as const, screened: false };
    this.throttle(source);
    let response;
    try {
      const endpoint = this.config.endpoint ?? VISION_URL;
      const url = this.config.apiKey ? `${endpoint}?key=${encodeURIComponent(this.config.apiKey)}` : endpoint;
      const auth: Record<string, string> = this.config.apiKey ? {} : { Authorization: `Bearer ${await this.config.accessToken!()}` };
      response = await this.fetcher(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...auth },
        body: JSON.stringify({ requests: [{ image: { content: image.toString('base64') }, features: [{ type: 'SAFE_SEARCH_DETECTION' }] }] }),
      });
    } catch {
      throw new ApiError(503, 'screening_unavailable', 'Photos cannot be checked right now. Try again in a moment.');
    }
    if (!response.ok) throw new ApiError(503, 'screening_unavailable', 'Photos cannot be checked right now. Try again in a moment.');
    const body = (await response.json().catch(() => ({}))) as { responses?: { safeSearchAnnotation?: SafeSearch; error?: { message?: string } }[] };
    const result = body.responses?.[0];
    // Vision reports per-image problems (for example an unreadable file) inside the response.
    if (result?.error) throw new ApiError(422, 'photo_unreadable', 'This photo could not be read. Try a JPEG or PNG photo.');
    const decision = screeningDecision(result?.safeSearchAnnotation ?? {}, { minor });
    return { outcome: decision.outcome, screened: true };
  }
}

export async function readImage(request: IncomingMessage) {
  const type = String(request.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
  if (!ACCEPTED.includes(type)) throw new ApiError(415, 'unsupported_photo', 'Send a JPEG, PNG, WebP or GIF photo.');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_PHOTO_BYTES) throw new ApiError(413, 'photo_too_large', 'This photo is too large to check. Try a smaller photo.');
    chunks.push(chunk as Buffer);
  }
  if (!size) throw new ApiError(400, 'photo_required', 'Send the photo to check.');
  return Buffer.concat(chunks);
}

/** POST /content/screen with the photo as the raw body; X-Age-Band: teen applies the stricter rules. */
export async function handleScreeningRoute(request: IncomingMessage, url: URL, service: PhotoScreeningService): Promise<Reply | undefined> {
  if (url.pathname !== '/content/screen') return undefined;
  if (request.method !== 'POST') throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
  const image = await readImage(request);
  const minor = String(request.headers['x-age-band'] ?? '').toLowerCase() === 'teen';
  return { status: 200, body: await service.screen(image, { minor, source: request.socket.remoteAddress }) };
}
