import type { IncomingMessage } from 'node:http';
import { parseClothingLabel } from '@fitcheck/catalog';
import { ApiError, type Reply } from '../http.ts';
import { readImage, type ScreeningConfig, type VisionFetcher } from './screening.ts';

/** OCR only; uploads and extracted text are not logged or retained by Wearence's API. */
export class LabelScanService {
  private sent: number[] = [];
  private readonly fetcher: VisionFetcher;
  private readonly config: ScreeningConfig;
  private readonly clock: () => number;
  constructor(fetcher: VisionFetcher, config: ScreeningConfig, clock = Date.now) {
    this.fetcher = fetcher; this.config = config; this.clock = clock;
  }
  async scan(image: Buffer) {
    if (!this.config.apiKey && !this.config.accessToken) throw new ApiError(503, 'scan_unavailable', 'Label scanning is not available yet. You can enter details manually.');
    // Per-instance cap protects this public endpoint without trusting forwarded IP headers.
    const now = this.clock();
    this.sent = this.sent.filter((at) => now - at < 3_600_000);
    if (this.sent.length >= this.config.maxPerHour) throw new ApiError(429, 'scan_limit', 'Label scanning is busy. Try later or enter details manually.', 3600);
    this.sent.push(now);
    let body: { responses?: { fullTextAnnotation?: { text?: string }; textAnnotations?: { description?: string }[]; error?: unknown }[] };
    try {
      const endpoint = this.config.endpoint ?? 'https://vision.googleapis.com/v1/images:annotate';
      const url = this.config.apiKey ? `${endpoint}?key=${encodeURIComponent(this.config.apiKey)}` : endpoint;
      const auth: Record<string, string> = this.config.apiKey ? {} : { Authorization: `Bearer ${await this.config.accessToken!()}` };
      const response = await this.fetcher(url, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...auth },
        body: JSON.stringify({ requests: [{ image: { content: image.toString('base64') }, features: [{ type: 'TEXT_DETECTION' }] }] }),
      });
      if (!response.ok) throw new Error('Vision unavailable');
      body = await response.json() as typeof body;
    } catch { throw new ApiError(503, 'scan_unavailable', 'The label could not be scanned right now. Try again or enter details manually.'); }
    const result = body?.responses?.[0];
    if (result?.error) throw new ApiError(422, 'label_unreadable', 'This label photo could not be read. Try a clear JPEG or PNG.');
    const text = result?.fullTextAnnotation?.text ?? result?.textAnnotations?.[0]?.description;
    if (typeof text !== 'string' || !text.trim()) throw new ApiError(422, 'label_no_text', 'No label text was found. Try a closer, well-lit photo or enter details manually.');
    return parseClothingLabel(text);
  }
}

export async function handleLabelRoute(request: IncomingMessage, url: URL, service: LabelScanService): Promise<Reply | undefined> {
  if (url.pathname !== '/content/scan-label') return undefined;
  if (request.method !== 'POST') throw new ApiError(405, 'method_not_allowed', 'Use POST to scan a label.');
  return { status: 200, body: await service.scan(await readImage(request)) };
}
