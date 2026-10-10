import assert from 'node:assert/strict';
import { test } from 'node:test';
import { garmentName, matchesOutfitFilter, upgradeOutfitState } from '../src/features/fitcheck/outfits.ts';
import { materialsInText } from '../src/features/knowledge/graph.ts';

test('saved footwear and label fields survive hydration alongside legacy Shoes records', () => {
  const garments = [{ id: 'shoe', category: 'Shoes', footwearType: 'Boots', size: '10', sizeSystem: 'US', upperMaterial: 'Leather', liningMaterial: 'Polyester', soleMaterial: 'Rubber', styleCode: 'B123', madeIn: 'Italy', careText: 'Wipe clean', material: 'Leather', construction: 'Canvas' }, { id: 'old', category: 'Shoes', material: 'Suede' }];
  const result = upgradeOutfitState(JSON.parse(JSON.stringify({ draft: { images: [], garments } })));
  assert.deepEqual(result.draft.garments, garments);
});

test('modal and lyocell guide links remain distinct from viscose', () => {
  assert.deepEqual(materialsInText('50% modal, 50% lyocell').map((material) => material.id), ['modal', 'lyocell']);
  assert.deepEqual(materialsInText('95% polyester, 5% spandex').map((material) => material.id), ['polyester', 'elastane']);
});

test('footwear filters match legacy and typed Shoes records and show as Footwear', () => {
  const boots = { garments: [{ id: 'a', category: 'Top' }, { id: 'b', category: 'Shoes', footwearType: 'Boots' }] };
  const legacy = { garments: [{ id: 'c', category: 'Shoes' }] };
  const tops = { garments: [{ id: 'd', category: 'Top' }] };
  const pick = (filter: Parameters<typeof matchesOutfitFilter>[1]) => [boots, legacy, tops].filter((fit) => matchesOutfitFilter(fit, filter));
  assert.deepEqual(pick({}), [boots, legacy, tops]);
  assert.deepEqual(pick({ category: 'Shoes' }), [boots, legacy]);
  assert.deepEqual(pick({ category: 'Shoes', footwearType: 'Boots' }), [boots]);
  assert.deepEqual(pick({ category: 'Shoes', footwearType: 'Sandals' }), []);
  assert.deepEqual(pick({ category: 'Top' }), [boots, tops]);
  assert.equal(garmentName({ category: 'Shoes' }), 'Footwear');
  assert.equal(garmentName({ category: 'Shoes', productName: 'Chelsea boot' }), 'Chelsea boot');
});
