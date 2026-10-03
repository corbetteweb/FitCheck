import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

import { createApiServer } from '../src/server.ts';

const server = createApiServer({ corsOrigins: ['http://localhost:8081'] });
let baseUrl = '';

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => new Promise<void>((resolve) => server.close(() => resolve())));

test('health check', async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('searches brands with alias and category awareness', async () => {
  const response = await fetch(`${baseUrl}/catalog/search?kind=brand&q=icberlin&category=Accessory`);
  assert.equal(response.status, 200);
  const body = await response.json() as { kind: string; results: { id: string; name: string }[] };
  assert.equal(body.kind, 'brand');
  assert.equal(body.results[0].id, 'brand-ic-berlin');
});

test('scopes location search to a retailer', async () => {
  const response = await fetch(`${baseUrl}/catalog/search?kind=location&q=new%20york&retailerId=retailer-dover-street-market`);
  const body = await response.json() as { results: { id: string }[] };
  assert.deepEqual(body.results.map((item) => item.id), ['store-dsm-new-york']);
});

test('rejects invalid kind and limit', async () => {
  assert.equal((await fetch(`${baseUrl}/catalog/search?kind=user&q=a`)).status, 400);
  assert.equal((await fetch(`${baseUrl}/catalog/search?kind=brand&q=a&limit=0`)).status, 400);
  assert.equal((await fetch(`${baseUrl}/catalog/search?kind=brand&q=a&limit=abc`)).status, 400);
});

test('looks up an entity by id', async () => {
  const found = await fetch(`${baseUrl}/catalog/brand/brand-koio`);
  assert.equal(found.status, 200);
  assert.equal((await found.json() as { result: { name: string } }).result.name, 'KOIO');
  assert.equal((await fetch(`${baseUrl}/catalog/brand/brand-missing`)).status, 404);
});

test('applies CORS only for allowed origins', async () => {
  const allowed = await fetch(`${baseUrl}/health`, { headers: { Origin: 'http://localhost:8081' } });
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:8081');
  const blocked = await fetch(`${baseUrl}/health`, { headers: { Origin: 'https://example.com' } });
  assert.equal(blocked.headers.get('access-control-allow-origin'), null);
});

test('rejects non-GET methods and unknown routes', async () => {
  assert.equal((await fetch(`${baseUrl}/catalog/search`, { method: 'POST' })).status, 405);
  assert.equal((await fetch(`${baseUrl}/nope`)).status, 404);
});
