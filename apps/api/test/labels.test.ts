import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { LabelScanService } from '../src/content/labels.ts';
import { createApiServer } from '../src/server.ts';

const photo = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
test('OCR requests text only, uses the service token and does not pretend an unconfigured scan worked', async () => {
  const service = new LabelScanService(async (url, init) => {
    assert.equal(url, 'https://vision.googleapis.com/v1/images:annotate');
    assert.equal(init.headers.Authorization, 'Bearer test-token');
    const payload = JSON.parse(init.body);
    assert.deepEqual(payload.requests[0].features, [{ type: 'TEXT_DETECTION' }]);
    assert.equal(payload.requests[0].image.content, photo.toString('base64'));
    return { ok: true, status: 200, json: async () => ({ responses: [{ textAnnotations: [{ description: 'NIKE\nSize: 10' }] }] }) };
  }, { accessToken: async () => 'test-token', maxPerHour: 1 });
  assert.equal((await service.scan(photo)).size, '10');
  await assert.rejects(service.scan(photo), { code: 'scan_limit' });
  const unavailable = new LabelScanService(async () => { throw Error('should not call'); }, { maxPerHour: 1 });
  await assert.rejects(unavailable.scan(photo), { code: 'scan_unavailable' });
});

test('OCR failures, blank text and unreadable photos remain failures', async () => {
  for (const [response, code] of [[{ responses: [{}] }, 'label_no_text'], [{ responses: [{ error: {} }] }, 'label_unreadable'], [null, 'label_no_text']] as const) {
    const service = new LabelScanService(async () => ({ ok: true, status: 200, json: async () => response }), { apiKey: 'test', maxPerHour: 10 });
    await assert.rejects(service.scan(photo), { code });
  }
  const service = new LabelScanService(async () => { throw new Error('network'); }, { apiKey: 'test', maxPerHour: 10 });
  await assert.rejects(service.scan(photo), { code: 'scan_unavailable' });
});

test('label HTTP route validates uploads and returns private review data', async () => {
  const service = new LabelScanService(async () => ({ ok: true, status: 200, json: async () => ({ responses: [{ fullTextAnnotation: { text: 'NIKE\n100% Polyester' } }] }) }), { apiKey: 'test', maxPerHour: 10 });
  const server = createApiServer({ labelScanning: service });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/content/scan-label`;
  try {
    assert.equal((await fetch(url)).status, 405);
    assert.equal((await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'x' })).status, 415);
    assert.equal((await fetch(url, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' } })).status, 400);
    assert.equal((await fetch(url, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array(8 * 1024 * 1024 + 1) })).status, 413);
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: photo });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const result = await response.json() as { material: string; brands: unknown[] };
    assert.equal(result.material, '100% Polyester');
    assert.ok(result.brands.length);
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); }
});
