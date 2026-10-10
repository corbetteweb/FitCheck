import assert from 'node:assert/strict';
import { test } from 'node:test';
import { upgradeOutfitState } from '../src/features/fitcheck/outfits.ts';
import { materialsInText } from '../src/features/knowledge/graph.ts';

test('saved footwear and label fields survive hydration alongside legacy Shoes records', () => {
  const garments = [{ id: 'shoe', category: 'Shoes', footwearType: 'Boots', size: '10', sizeSystem: 'US', upperMaterial: 'Leather', liningMaterial: 'Polyester', soleMaterial: 'Rubber', styleCode: 'B123', madeIn: 'Italy', careText: 'Wipe clean', material: 'Leather' }, { id: 'old', category: 'Shoes', material: 'Suede' }];
  const result = upgradeOutfitState(JSON.parse(JSON.stringify({ draft: { images: [], garments } })));
  assert.deepEqual(result.draft.garments, garments);
});

test('modal and lyocell guide links remain distinct from viscose', () => {
  assert.deepEqual(materialsInText('50% modal, 50% lyocell').map((material) => material.id), ['modal', 'lyocell']);
  assert.deepEqual(materialsInText('95% polyester, 5% spandex').map((material) => material.id), ['polyester', 'elastane']);
});
