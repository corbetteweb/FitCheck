import assert from 'node:assert/strict';
import { test } from 'node:test';

import { brands, normalizeCatalogText, products, retailers, searchCatalogEntities, storeLocations } from '../src/index.ts';

const names = (kind: Parameters<typeof searchCatalogEntities>[0]['kind'], query: string, extra = {}) =>
  searchCatalogEntities({ kind, query, ...extra }).map((item) => item.name);

test('normalizes accents, case and punctuation', () => {
  assert.equal(normalizeCatalogText('FACE À FACE'), 'face a face');
  assert.equal(normalizeCatalogText('ic! berlin'), 'ic berlin');
  assert.equal(normalizeCatalogText("Levi's"), 'levis');
  assert.equal(normalizeCatalogText('Cutler & Gross'), 'cutler and gross');
});

test('finds long-tail brands from common user spellings', () => {
  assert.equal(names('brand', 'jacques marie')[0], 'Jacques Marie Mage');
  assert.equal(names('brand', 'JMM')[0], 'Jacques Marie Mage');
  assert.equal(names('brand', 'icberlin')[0], 'ic! berlin');
  assert.equal(names('brand', 'ic berlin')[0], 'ic! berlin');
  assert.equal(names('brand', 'face a face')[0], 'FACE A FACE');
  assert.equal(names('brand', 'varvatos')[0], 'John Varvatos');
  assert.equal(names('brand', 'rudsack')[0], 'RUDSAK');
  assert.equal(names('brand', 'feit')[0], 'FEIT');
  assert.equal(names('brand', 'koio')[0], 'KOIO');
  assert.equal(names('brand', 'salvatore ferragamo')[0], 'Ferragamo');
  assert.equal(names('brand', 'comme des garcons')[0], 'Comme des Garçons');
});

test('tolerates a small typo in longer queries', () => {
  assert.equal(names('brand', 'Varvatoss')[0], 'John Varvatos');
  assert.equal(names('brand', 'Birkenstok')[0], 'Birkenstock');
});

test('ranks canonical prefix matches before substring matches', () => {
  const results = names('brand', 'co');
  assert.equal(results[0], 'Coach');
  assert.ok(results.includes('Common Projects'));
});

test('boosts brands that fit the garment category', () => {
  // "Gucci" and "Garrett Leight" both start with G; eyewear context should favour Garrett Leight.
  const accessory = names('brand', 'g', { category: 'Accessory', limit: 20 });
  const shoes = names('brand', 'g', { category: 'Shoes', limit: 20 });
  assert.ok(accessory.indexOf('Garrett Leight') < accessory.indexOf('Golden Goose'));
  assert.ok(shoes.indexOf('Golden Goose') < shoes.indexOf('Garrett Leight'));
});

test('scopes locations to the chosen retailer', () => {
  const results = searchCatalogEntities({ kind: 'location', query: 'dover', retailerId: 'retailer-dover-street-market', limit: 10 });
  assert.equal(results.length, 3);
  assert.ok(results.every((item) => 'retailerId' in item && item.retailerId === 'retailer-dover-street-market'));
  assert.deepEqual(searchCatalogEntities({ kind: 'location', query: 'dover', retailerId: 'retailer-target' }), []);
});

test('scopes products to brand and category', () => {
  assert.deepEqual(names('product', 'wayfarer', { brandId: 'brand-ray-ban', category: 'Accessory' }), ['Wayfarer']);
  assert.deepEqual(names('product', 'wayfarer', { brandId: 'brand-nike' }), []);
});

test('returns nothing for blank queries and caps the limit', () => {
  assert.deepEqual(names('brand', '   '), []);
  assert.ok(searchCatalogEntities({ kind: 'brand', query: 'a', limit: 500 }).length <= 20);
});

test('seed data has unique ids and valid references', () => {
  const ids = [...brands, ...retailers, ...storeLocations, ...products].map((item) => item.id);
  assert.equal(new Set(ids).size, ids.length);
  const brandIds = new Set(brands.map((item) => item.id));
  const retailerIds = new Set(retailers.map((item) => item.id));
  for (const retailer of retailers) for (const id of retailer.brandIds) assert.ok(brandIds.has(id), `${retailer.id} -> ${id}`);
  for (const location of storeLocations) assert.ok(!location.retailerId || retailerIds.has(location.retailerId), location.id);
  for (const product of products) assert.ok(!product.brandId || brandIds.has(product.brandId), product.id);
});
