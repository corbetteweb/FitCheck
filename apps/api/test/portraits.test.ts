import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AddressInfo } from 'node:net';
import { PortraitService } from '../src/content/portraits.ts';
import { AccountService } from '../src/accounts/service.ts';
import { MemoryEmailSender } from '../src/verification/email.ts';
import { createApiServer } from '../src/server.ts';

// Fixture PNG with an alpha channel (RGBA); real segmentation quality is not covered by these contract tests.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==', 'base64');
test('portrait worker receives uploaded pixels and an explicit human segmentation model', async () => {
  const photo = Buffer.from([255, 216, 255, 224]);
  const service = new PortraitService(async (url, init) => {
    assert.equal(url, 'http://private-worker:7000/api/remove');
    const form = init.body as FormData;
    assert.equal(form.get('model'), 'u2net_human_seg');
    assert.equal(form.get('bgc'), null, 'background stays transparent for the app canvas');
    assert.deepEqual(Buffer.from(await (form.get('file') as Blob).arrayBuffer()), photo);
    assert.equal((init.headers as Record<string, string>).Authorization, 'Bearer private-token');
    return new Response(png, { headers: { 'Content-Type': 'image/png' } });
  }, { endpoint: 'http://private-worker:7000/api/remove', token: 'private-token', maxPerHour: 1 });
  assert.deepEqual(await service.isolate(photo, 'image/jpeg'), { pngBase64: png.toString('base64') });
  await assert.rejects(service.isolate(photo, 'image/jpeg'), { code: 'portrait_busy' });
});
test('unconfigured, failed, non-alpha, and oversized worker results are never saved as portraits', async () => {
  const unavailable = new PortraitService(async () => { throw Error('must not call'); }, { maxPerHour: 30 });
  await assert.rejects(unavailable.isolate(png, 'image/png'), { code: 'portrait_unavailable' });
  const rgb = Buffer.from(png); rgb[25] = 2;
  for (const result of [new Response('error', { status: 500 }), new Response('bad image'), new Response(rgb), new Response(new Uint8Array(8 * 1024 * 1024 + 1))]) {
    const service = new PortraitService(async () => result, { endpoint: 'http://worker/api/remove', maxPerHour: 30 });
    await assert.rejects(service.isolate(png, 'image/png'), { code: 'portrait_unavailable' });
  }
});
test('portrait route requires a session, validates images, and never caches portrait data', async () => {
  const email = new MemoryEmailSender();
  const accounts = new AccountService(email);
  await accounts.create({ email: 'portrait@example.com', password: 'violet lamp harbour', birthDate: '1990-04-02', countryCode: 'US' });
  const signed = accounts.confirm({ email: 'portrait@example.com', code: email.sent.at(-1)!.text.match(/\b(\d{6})\b/)![1], deviceName: 'Portrait test' });
  let calls = 0;
  const portraits = new PortraitService(async () => { calls++; return new Response(png); }, { endpoint: 'http://worker/api/remove', maxPerHour: 30 });
  const server = createApiServer({ portraits, accounts: { service: accounts } });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/content/profile-portrait`;
  const headers = { Authorization: `Bearer ${signed.tokens.accessToken}`, 'Content-Type': 'image/png' };
  try {
    assert.equal((await fetch(url, { method: 'POST', body: png, headers: { 'Content-Type': 'image/png' } })).status, 401);
    assert.equal(calls, 0);
    assert.equal((await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': 'text/plain' }, body: 'x' })).status, 415);
    assert.equal((await fetch(url, { method: 'POST', headers })).status, 400);
    const response = await fetch(url, { method: 'POST', headers, body: png });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.deepEqual(await response.json(), { pngBase64: png.toString('base64') });
  } finally { await new Promise<void>((resolve) => server.close(() => resolve())); }
});
