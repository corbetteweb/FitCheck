import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

import { PhotoScreeningService, type VisionFetcher } from '../src/content/screening.ts';
import { createApiServer } from '../src/server.ts';

type Call = { url: string; body: Record<string, any> };
let next: Record<string, unknown> = { adult: 'VERY_UNLIKELY', racy: 'UNLIKELY' };
let visionStatus = 200;
const calls: Call[] = [];
const fetcher: VisionFetcher = async (url, init) => {
  calls.push({ url, body: JSON.parse(init.body) });
  return { ok: visionStatus === 200, status: visionStatus, json: async () => ({ responses: [next.error ? { error: next.error } : { safeSearchAnnotation: next }] }) };
};
const service = new PhotoScreeningService(fetcher, { apiKey: 'test-vision-key', maxPerHour: 1000 });
const server = createApiServer({ screening: service, corsOrigins: ['http://app.test'] });
let base = '';
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((resolve) => server.close(() => resolve())));

const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);
const screen = async (headers: Record<string, string> = {}, body: Uint8Array = photo) => {
  const response = await fetch(`${base}/content/screen`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg', ...headers }, body });
  return { status: response.status, json: await response.json() as Record<string, any> };
};

test('a clear photo is allowed; only SafeSearch is requested, and the photo is sent once', async () => {
  next = { adult: 'VERY_UNLIKELY', racy: 'UNLIKELY' };
  const result = await screen();
  assert.deepEqual(result, { status: 200, json: { outcome: 'allowed', screened: true } });
  const call = calls.at(-1)!;
  assert.match(call.url, /^https:\/\/vision\.googleapis\.com\/v1\/images:annotate\?key=test-vision-key$/);
  assert.deepEqual(call.body.requests[0].features, [{ type: 'SAFE_SEARCH_DETECTION' }], 'no label detection, only what we need');
  assert.equal(call.body.requests[0].image.content, photo.toString('base64'));
});

test('likely sexual content is blocked; borderline is limited; teens get stricter rules', async () => {
  next = { adult: 'LIKELY', racy: 'VERY_LIKELY' };
  assert.equal((await screen()).json.outcome, 'blocked');
  next = { adult: 'POSSIBLE', racy: 'LIKELY' };
  assert.equal((await screen()).json.outcome, 'limited');
  next = { adult: 'UNLIKELY', racy: 'LIKELY' };
  assert.equal((await screen()).json.outcome, 'allowed');
  assert.equal((await screen({ 'X-Age-Band': 'teen' })).json.outcome, 'blocked');
});

test('bad uploads and Vision failures are reported clearly', async () => {
  assert.equal((await screen({ 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await screen({}, new Uint8Array())).status, 400);
  assert.equal((await screen({}, new Uint8Array(8 * 1024 * 1024 + 1))).status, 413);
  next = { error: { message: 'Bad image data.' } };
  assert.equal((await screen()).status, 422);
  visionStatus = 500;
  next = { adult: 'VERY_UNLIKELY' };
  const down = await screen();
  assert.equal(down.status, 503);
  assert.equal(down.json.error.code, 'screening_unavailable');
  visionStatus = 200;
});

test('browsers may send the age band header', async () => {
  const preflight = await fetch(`${base}/content/screen`, { method: 'OPTIONS', headers: { Origin: 'http://app.test', 'Access-Control-Request-Headers': 'content-type,x-age-band' } });
  assert.match(preflight.headers.get('access-control-allow-headers') ?? '', /X-Age-Band/);
});

test('without a key photos pass unscreened, and screening is rate limited per sender', async () => {
  const unconfigured = new PhotoScreeningService(fetcher, { maxPerHour: 1 });
  assert.deepEqual(await unconfigured.screen(photo), { outcome: 'allowed', screened: false });
  const limited = new PhotoScreeningService(fetcher, { apiKey: 'k', maxPerHour: 1 });
  next = { adult: 'VERY_UNLIKELY', racy: 'UNLIKELY' };
  await limited.screen(photo, { source: 'ip' });
  await assert.rejects(limited.screen(photo, { source: 'ip' }), { code: 'too_many_photos' });
});

test('on Cloud Run, Vision is called with the service account token instead of a key', async () => {
  const { metadataAccessToken, METADATA_TOKEN_URL } = await import('../src/content/googleAuth.ts');
  let now = 0;
  const tokenCalls: { url: string; headers: Record<string, string> }[] = [];
  const token = metadataAccessToken(async (url, init) => {
    tokenCalls.push({ url, headers: init.headers });
    return { ok: true, status: 200, json: async () => ({ access_token: `tok-${tokenCalls.length}`, expires_in: 3600 }) };
  }, () => now);
  const seen: { url: string; headers: Record<string, string> }[] = [];
  const viaAccount = new PhotoScreeningService(async (url, init) => {
    seen.push({ url, headers: init.headers });
    return { ok: true, status: 200, json: async () => ({ responses: [{ safeSearchAnnotation: { adult: 'VERY_UNLIKELY', racy: 'UNLIKELY' } }] }) };
  }, { accessToken: token, maxPerHour: 100 });
  assert.equal(viaAccount.configured, true);
  assert.deepEqual(await viaAccount.screen(photo), { outcome: 'allowed', screened: true });
  await viaAccount.screen(photo);
  assert.equal(seen[0].url, 'https://vision.googleapis.com/v1/images:annotate', 'no key in the URL');
  assert.equal(seen[0].headers.Authorization, 'Bearer tok-1');
  assert.equal(tokenCalls.length, 1, 'token is reused while valid');
  assert.equal(tokenCalls[0].url, METADATA_TOKEN_URL);
  assert.equal(tokenCalls[0].headers['Metadata-Flavor'], 'Google');
  now = 3600_000;
  await viaAccount.screen(photo);
  assert.equal(seen.at(-1)!.headers.Authorization, 'Bearer tok-2', 'refreshed near expiry');
});
