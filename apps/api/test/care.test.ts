import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

import { buildOverpassQuery, categoriesForTags, placesFromNominatim, providersFromOverpass } from '../src/care/osm.ts';
import { CareProviderService, DEFAULT_CARE_CONFIG, type Fetcher } from '../src/care/service.ts';
import { createApiServer } from '../src/server.ts';

// Worcester, MA. Elements mirror Overpass "out center tags" JSON.
const HERE = { lat: 42.2626, lon: -71.8023 };
const OVERPASS = {
  elements: [
    { type: 'node', id: 1, lat: 42.2636, lon: -71.8023, tags: { shop: 'tailor', name: 'Main Street Tailor', 'addr:housenumber': '12', 'addr:street': 'Main Street', 'addr:city': 'Worcester', 'addr:state': 'MA', phone: '+1 508 555 0100', website: 'mainstreettailor.example' } },
    { type: 'way', id: 2, center: { lat: 42.2700, lon: -71.8023 }, tags: { craft: 'shoemaker', name: 'Heel & Sole' } },
    { type: 'node', id: 3, lat: 42.2650, lon: -71.8000, tags: { shop: 'laundry', dry_cleaning: 'yes', name: 'Clean Corner' } },
    { type: 'node', id: 4, lat: 42.2650, lon: -71.8000, tags: { shop: 'tailor' } },
    { type: 'node', id: 5, lat: 42.6000, lon: -71.8023, tags: { shop: 'dry_cleaning', name: 'Too Far Cleaners' } },
    { type: 'node', id: 6, lat: 42.2640, lon: -71.8030, tags: { shop: 'tailor', 'tailor:alteration_service': 'no', 'tailor:bespoke_tailoring': 'yes', name: 'Bespoke Only', website: 'javascript:alert(1)' } },
  ],
};
const NOMINATIM = [{ lat: '42.2625621', lon: '-71.8018877', display_name: 'Worcester, Worcester County, Massachusetts, United States' }, { lat: 'x', lon: '1', display_name: 'Broken' }];

type Call = { url: string; headers: Record<string, string>; body?: string };
function fakeFetcher(calls: Call[], fail = () => false): Fetcher {
  return async (url, init) => {
    calls.push({ url, headers: init.headers, body: init.body });
    if (fail()) return { ok: false, status: 504, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => (url.includes('overpass') ? OVERPASS : NOMINATIM) };
  };
}

const config = { ...DEFAULT_CARE_CONFIG, overpassUrl: 'https://overpass.test/api/interpreter', nominatimUrl: 'https://nominatim.test/search', userAgent: 'FitCheck-test', minRequestGapMs: 0 };

test('OSM tags map to care categories', () => {
  assert.deepEqual(categoriesForTags({ shop: 'tailor' }), ['tailor', 'alterations']);
  assert.deepEqual(categoriesForTags({ craft: 'tailor', 'tailor:alteration_service': 'no' }), ['tailor']);
  assert.deepEqual(categoriesForTags({ shop: 'shoe_repair' }), ['cobbler']);
  assert.deepEqual(categoriesForTags({ shop: 'laundry', dry_cleaning: 'yes' }), ['dry_cleaner']);
  assert.deepEqual(categoriesForTags({ shop: 'laundry' }), []);
  assert.deepEqual(categoriesForTags({ shop: 'clothes' }), []);
});

test('the Overpass query covers every care tag around the point', () => {
  const query = buildOverpassQuery(42.26, -71.8, 12000);
  for (const tag of ['"shop"="tailor"', '"craft"="tailor"', '"craft"="shoemaker"', '"shop"="shoe_repair"', '"shop"="dry_cleaning"', '"dry_cleaning"="yes"']) assert.ok(query.includes(tag), tag);
  assert.ok(query.includes('(around:12000,42.26000,-71.80000)'));
  assert.ok(query.startsWith('[out:json]') && query.endsWith('out center tags;'));
});

test('Overpass results become CareProvider records with OSM provenance', () => {
  const retrievedAt = new Date('2026-10-04T12:00:00Z');
  const providers = providersFromOverpass(OVERPASS, retrievedAt);
  assert.deepEqual(providers.map((item) => item.name), ['Main Street Tailor', 'Heel & Sole', 'Clean Corner', 'Too Far Cleaners', 'Bespoke Only'], 'unnamed places are skipped');
  const tailor = providers[0];
  assert.equal(tailor.id, 'osm:node/1');
  assert.equal(tailor.addressLine1, '12 Main Street');
  assert.equal(tailor.website, 'https://mainstreettailor.example');
  assert.deepEqual(tailor.source, { provider: 'openstreetmap', sourceUrl: 'https://www.openstreetmap.org/node/1', retrievedAt: retrievedAt.toISOString() });
  assert.equal(tailor.verification, 'unverified');
  assert.equal(providers[1].latitude, 42.27, 'ways use their centre point');
  const bespoke = providers[4];
  assert.deepEqual(bespoke.serviceSpecialties, ['bespoke tailoring']);
  assert.equal(bespoke.website, undefined, 'non-web links are dropped');
  assert.deepEqual(providersFromOverpass('nonsense', retrievedAt), []);
});

test('Nominatim results become places, skipping malformed ones', () => {
  assert.deepEqual(placesFromNominatim(NOMINATIM), [{ label: 'Worcester, Worcester County, Massachusetts, United States', latitude: 42.2625621, longitude: -71.8018877 }]);
  assert.deepEqual(placesFromNominatim({}), []);
});

test('nearby searches are cached per area and filtered by distance and category', async () => {
  const calls: Call[] = [];
  const service = new CareProviderService(fakeFetcher(calls), config);
  const first = await service.nearby(HERE.lat, HERE.lon, 10);
  assert.deepEqual(first.providers.map((item) => item.name), ['Main Street Tailor', 'Bespoke Only', 'Clean Corner', 'Heel & Sole'], 'nearest first, far ones dropped');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].headers['User-Agent'], 'FitCheck-test', 'identifies the app to OSM');
  assert.ok(decodeURIComponent(calls[0].body ?? '').includes('around:14000'), 'covers the whole area cell');

  const cobblers = await service.nearby(HERE.lat + 0.01, HERE.lon, 5, ['cobbler']);
  assert.deepEqual(cobblers.providers.map((item) => item.name), ['Heel & Sole']);
  assert.equal(calls.length, 1, 'a nearby search in the same area reuses the cache');
  await service.nearby(HERE.lat, HERE.lon, 20);
  assert.equal(calls.length, 2, 'a wider search than the cache covers asks OSM again');
});

test('cached areas refresh after a week and are served stale if OSM fails', async () => {
  let now = new Date('2026-10-04T12:00:00Z');
  let failing = false;
  const calls: Call[] = [];
  const service = new CareProviderService(fakeFetcher(calls, () => failing), config, () => now);
  await service.nearby(HERE.lat, HERE.lon, 10);
  now = new Date(now.getTime() + 8 * 86_400_000);
  failing = true;
  const stale = await service.nearby(HERE.lat, HERE.lon, 10);
  assert.equal(calls.length, 2, 'asked OSM again once stale');
  assert.equal(stale.providers.length, 4, 'served the old list when OSM failed');
  assert.equal(stale.retrievedAt, '2026-10-04T12:00:00.000Z');

  const empty = new CareProviderService(fakeFetcher([], () => true), config);
  await assert.rejects(empty.nearby(HERE.lat, HERE.lon, 10), { code: 'care_unavailable', status: 503 });
});

test('concurrent searches for the same area share one OSM request', async () => {
  const calls: Call[] = [];
  const service = new CareProviderService(fakeFetcher(calls), config);
  await Promise.all([service.nearby(HERE.lat, HERE.lon, 10), service.nearby(HERE.lat, HERE.lon, 10)]);
  assert.equal(calls.length, 1);
});

test('place lookups are cached and validated', async () => {
  const calls: Call[] = [];
  const service = new CareProviderService(fakeFetcher(calls), config);
  const places = await service.findPlaces('  Worcester,   MA ');
  assert.equal(places.length, 1);
  assert.ok(calls[0].url.startsWith('https://nominatim.test/search?') && calls[0].url.includes('q=Worcester%2C+MA') && calls[0].url.includes('format=jsonv2'));
  await service.findPlaces('worcester, ma');
  assert.equal(calls.length, 1, 'same query, ignoring case and spacing, is cached');
  await assert.rejects(service.findPlaces('a'), { code: 'invalid_query' });
});

const http = new CareProviderService(fakeFetcher([]), config);
const server = createApiServer({ care: http });
let base = '';
before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((resolve) => server.close(() => resolve())));

test('GET /care/providers returns providers with OSM attribution', async () => {
  const response = await fetch(`${base}/care/providers?lat=${HERE.lat}&lon=${HERE.lon}&radiusKm=10&category=tailor`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control') ?? '', /public/);
  const body = await response.json() as { providers: { name: string }[]; attribution: { text: string } };
  assert.deepEqual(body.providers.map((item) => item.name), ['Main Street Tailor', 'Bespoke Only']);
  assert.equal(body.attribution.text, '© OpenStreetMap contributors');
});

test('GET /care routes validate their input', async () => {
  assert.equal((await fetch(`${base}/care/providers?lat=abc&lon=1`)).status, 400);
  assert.equal((await fetch(`${base}/care/providers?lat=1&lon=1&radiusKm=100`)).status, 400);
  assert.equal((await fetch(`${base}/care/providers?lat=1&lon=1&category=florist`)).status, 400);
  assert.equal((await fetch(`${base}/care/places?q=x`)).status, 400);
  assert.equal((await fetch(`${base}/care/places?q=Worcester`)).status, 200);
  assert.equal((await fetch(`${base}/care/places`, { method: 'POST' })).status, 405);
});

test('requests made together still wait their turn', async () => {
  const times: number[] = [];
  const service = new CareProviderService(async (url) => { times.push(Date.now()); return { ok: true, status: 200, json: async () => (url.includes('overpass') ? OVERPASS : NOMINATIM) }; }, { ...config, minRequestGapMs: 150 });
  await Promise.all([service.findPlaces('Worcester'), service.findPlaces('Boston'), service.nearby(HERE.lat, HERE.lon, 10)]);
  assert.equal(times.length, 3);
  assert.ok(times[1] - times[0] >= 140 && times[2] - times[1] >= 140, `gaps ${times[1] - times[0]}, ${times[2] - times[1]}`);
});
