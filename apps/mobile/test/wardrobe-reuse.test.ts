import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reuseWardrobeItem, outfitsUsingItem, withoutOutfit, type PublishedFitCheck } from '../src/features/fitcheck/outfits.ts';
const source: PublishedFitCheck = { id: 'one', closetId: 'own', visibility: 'private', publishedAt: '2026-11-05', images: [{ id: 'cover', uri: 'one.jpg' }, { id: 'flat', uri: 'shirt.jpg' }], garments: [{ id: 'shirt', category: 'Top', flatLayImageId: 'flat', imageTag: { x: 0.2, y: 0.3, imageId: 'cover' } }] };
test('reuse preserves item identity and resets outfit-specific position', () => {
  const next = reuseWardrobeItem({ images: [{ id: 'two-cover', uri: 'two.jpg' }], garments: [] }, source, 'shirt');
  assert.equal(next.garments[0].id, 'shirt');
  assert.equal(next.garments[0].imageTag, undefined);
  assert.equal(next.images.find(image => image.id === next.garments[0].flatLayImageId)?.uri, 'shirt.jpg');
  assert.equal(reuseWardrobeItem(next, source, 'shirt'), next);
  const second = { ...source, ...next, id: 'two' };
  assert.deepEqual(outfitsUsingItem([source, second], 'shirt').map(fit => fit.id), ['one', 'two']);
  const removed = withoutOutfit({ draft: { images: [], garments: [] }, published: [source, second] }, 'one');
  assert.deepEqual(removed.unusedPhotos, ['one.jpg']);
});
test('unknown items and legacy items without flat lays are not silently reused', () => {
  const draft = { images: [], garments: [] };
  assert.equal(reuseWardrobeItem(draft, source, 'unknown'), draft);
  assert.equal(reuseWardrobeItem(draft, { ...source, images: [] }, 'shirt'), draft);
});
