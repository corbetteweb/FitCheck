import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collectWardrobeItems, saveWardrobeItem, withoutOutfit, movePhoto, photoUrisInUse, type OutfitState, type WardrobeItem } from '../src/features/fitcheck/outfits.ts';

const item: WardrobeItem = { id: 'shirt', closetId: 'own', garment: { id: 'shirt', category: 'Top', productName: 'Shirt', flatLayImageId: 'flat' }, photo: { id: 'flat', uri: 'shirt.jpg' } };
const state: OutfitState = { draft: { images: [], garments: [] }, published: [{ id: 'look', closetId: 'own', visibility: 'private', publishedAt: '', images: [{ id: 'cover', uri: 'look.jpg' }, item.photo], garments: [{ ...item.garment, imageTag: { x: 0.2, y: 0.3, imageId: 'cover' } }] }] };

test('independent items persist without an outfit and retain their photo', () => {
  const empty: OutfitState = { draft: state.draft, published: [] };
  const next = saveWardrobeItem(empty, item);
  assert.deepEqual(collectWardrobeItems(JSON.parse(JSON.stringify(next))), [item]);
  assert.deepEqual(photoUrisInUse(next), ['shirt.jpg']);
  assert.equal(movePhoto(next, 'shirt.jpg', 'kept.jpg').wardrobeItems?.[0].photo.uri, 'kept.jpg');
});
test('promoted inventory survives deletion of its last outfit', () => {
  const inventory = collectWardrobeItems(state);
  const result = withoutOutfit({ ...state, wardrobeItems: inventory }, 'look');
  assert.deepEqual(result.unusedPhotos, ['look.jpg']);
  assert.equal(result.state.wardrobeItems.length, 1);
  assert.equal(collectWardrobeItems({ ...state, wardrobeItems: inventory }).length, 1);
});
test('shared item edits preserve outfit photo references and isolate closets', () => {
  const other = { ...state.published[0], id: 'other', closetId: 'child' };
  const updated = { ...item, garment: { ...item.garment, productName: 'Linen shirt' } };
  const next = saveWardrobeItem({ ...state, published: [...state.published, other] }, updated);
  assert.equal(next.published[0].garments[0].productName, 'Linen shirt');
  assert.deepEqual(next.published[0].garments[0].imageTag, state.published[0].garments[0].imageTag);
  assert.equal(next.published[0].garments[0].flatLayImageId, 'flat');
  assert.equal(next.published[1].garments[0].productName, 'Shirt');
  assert.equal(collectWardrobeItems(next).find(entry => entry.closetId === 'own')?.garment.productName, 'Linen shirt');
});
