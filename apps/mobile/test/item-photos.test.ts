import assert from 'node:assert/strict';
import { test } from 'node:test';
import { itemPhotoProblem, removeImage } from '../src/features/fitcheck/outfits.ts';

const images = [{ id: 'outfit', uri: 'outfit.jpg' }, { id: 'shirt', uri: 'shirt.jpg' }, { id: 'bag', uri: 'bag.jpg' }];
test('outfit plus separate item photos is valid', () => {
  assert.equal(itemPhotoProblem({ images, garments: [{ id: 'a', category: 'Top', flatLayImageId: 'shirt' }, { id: 'b', category: 'Accessory', flatLayImageId: 'bag' }] }), undefined);
});
test('missing, duplicate and cover photo assignments are rejected', () => {
  for (const flatLayImageId of [undefined, 'missing', 'outfit']) {
    assert.ok(itemPhotoProblem({ images, garments: [{ id: 'a', category: 'Top', flatLayImageId }] }));
  }
  assert.ok(itemPhotoProblem({ images, garments: [{ id: 'a', category: 'Top', flatLayImageId: 'shirt' }, { id: 'b', category: 'Accessory', flatLayImageId: 'shirt' }] }));
});
test('deleting an item photo clears its link without deleting the garment', () => {
  const next = removeImage({ images, garments: [{ id: 'a', category: 'Top', flatLayImageId: 'shirt', imageTag: { x: 0.5, y: 0.5, imageId: 'outfit' } }] }, 'shirt');
  assert.equal(next.garments[0].flatLayImageId, undefined);
  assert.equal(next.garments[0].imageTag?.imageId, 'outfit');
  assert.equal(next.garments.length, 1);
});
