import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addImage, combineScreenings, coverOf, describeImage, garmentsOnImage, imageLabel, makeCover, MAX_IMAGE_DESCRIPTION, MAX_OUTFIT_IMAGES,
  movePhoto, moveImage, photoUrisInUse, regionName, removeImage, tagImageId, upgradeOutfitState, withoutOutfit,
  type FitCheckDraft, type OutfitImage, type OutfitState,
} from '../src/features/fitcheck/outfits.ts';

const photo = (id: string, uri = `file:///kept/${id}.jpg`): OutfitImage => ({ id, uri });
const outfit = (id: string, images: OutfitImage[]) => ({ id, closetId: 'closet-own', visibility: 'community' as const, images, garments: [], publishedAt: '2026-10-05T12:00:00Z' });

test('an outfit has up to six photos; the first is the cover', () => {
  let images: OutfitImage[] = [];
  for (let index = 0; index < MAX_OUTFIT_IMAGES + 2; index += 1) images = addImage(images, `file:///kept/${index}.jpg`, `img-${index}`);
  assert.equal(images.length, MAX_OUTFIT_IMAGES);
  assert.equal(coverOf({ images })?.id, 'img-0');
  assert.deepEqual(makeCover(images, 'img-3').map((image) => image.id).slice(0, 4), ['img-3', 'img-0', 'img-1', 'img-2']);
  assert.equal(makeCover(images, 'missing'), images);
});

test('photos move one place at a time and stop at the ends', () => {
  const images = [photo('a'), photo('b'), photo('c')];
  assert.deepEqual(moveImage(images, 'b', -1).map((image) => image.id), ['b', 'a', 'c']);
  assert.deepEqual(moveImage(images, 'b', 1).map((image) => image.id), ['a', 'c', 'b']);
  assert.equal(moveImage(images, 'a', -1), images);
  assert.equal(moveImage(images, 'c', 1), images);
});

test('photo descriptions are trimmed to size and cleared when empty', () => {
  const images = [photo('a')];
  assert.equal(describeImage(images, 'a', 'Laid flat')[0].description, 'Laid flat');
  assert.equal(describeImage(images, 'a', 'x'.repeat(500))[0].description?.length, MAX_IMAGE_DESCRIPTION);
  assert.equal(describeImage(describeImage(images, 'a', 'Worn'), 'a', '')[0].description, undefined);
});

test('screen reader labels say which photo, the cover, and what it shows', () => {
  assert.equal(imageLabel(photo('a'), 0, 1), 'Outfit photo');
  assert.equal(imageLabel({ ...photo('a'), description: ' Worn ' }, 0, 3), 'Photo 1 of 3, cover: Worn');
  assert.equal(imageLabel(photo('b'), 1, 3), 'Photo 2 of 3');
  assert.equal(regionName({ x: 0.1, y: 0.1 }), 'top left');
  assert.equal(regionName({ x: 0.5, y: 0.5 }), 'centre');
  assert.equal(regionName({ x: 0.9, y: 0.5 }), 'middle right');
  assert.equal(regionName({ x: 0.5, y: 1 }), 'bottom centre');
});

test('each garment is marked on the photo it was tagged on', () => {
  const images = [photo('a'), photo('b')];
  const garments = [
    { id: 'g1', category: 'Top', imageTag: { x: 0.2, y: 0.3, imageId: 'b' } },
    { id: 'g2', category: 'Shoes' },
    { id: 'g3', category: 'Bottom', imageTag: { x: 0.5, y: 0.7 } },
    { id: 'g4', category: 'Hat', imageTag: { x: 0.5, y: 0.1, imageId: 'gone' } },
  ];
  assert.equal(tagImageId(garments[0].imageTag, images), 'b');
  assert.equal(tagImageId(undefined, images), undefined);
  assert.deepEqual(garmentsOnImage(garments, 'a', images).map(({ garment, number }) => [garment.id, number]), [['g3', 3], ['g4', 4]], 'older tags without a photo are on the cover');
  assert.deepEqual(garmentsOnImage(garments, 'b', images).map(({ number }) => number), [1]);
});

test('removing a photo untags only the garments on it, and keeps the rest in place', () => {
  const draft: FitCheckDraft = {
    images: [photo('a'), photo('b')],
    garments: [
      { id: 'g1', category: 'Top', imageTag: { x: 0.2, y: 0.3 } },
      { id: 'g2', category: 'Shoes', imageTag: { x: 0.5, y: 0.9, imageId: 'b' } },
    ],
  };
  const withoutCover = removeImage(draft, 'a');
  assert.deepEqual(withoutCover.images.map((image) => image.id), ['b']);
  assert.equal(withoutCover.garments[0].imageTag, undefined, 'its tag goes; the garment stays');
  assert.equal(withoutCover.garments[0].category, 'Top');
  assert.equal(withoutCover.garments[1].imageTag?.imageId, 'b');

  const withoutSecond = removeImage(draft, 'b');
  assert.deepEqual(withoutSecond.garments[0].imageTag, { x: 0.2, y: 0.3, imageId: 'a' }, 'a tag on the cover is pinned to it');
  assert.equal(withoutSecond.garments[1].imageTag, undefined);
  assert.equal(removeImage(draft, 'missing'), draft);
});

test('keeping a photo updates every draft and outfit photo that used it', () => {
  const state: OutfitState = { draft: { images: [photo('d', 'file:///cache/a.jpg')], garments: [] }, published: [outfit('1', [photo('x', 'file:///cache/b.jpg'), photo('y', 'file:///cache/a.jpg')])] };
  const moved = movePhoto(state, 'file:///cache/a.jpg', 'file:///kept/a.jpg');
  assert.equal(moved.draft.images[0].uri, 'file:///kept/a.jpg');
  assert.deepEqual(moved.published[0].images.map((image) => image.uri), ['file:///cache/b.jpg', 'file:///kept/a.jpg']);
  assert.equal(moved.published[0].images[1].id, 'y', 'the photo keeps its id, so tags stay on it');
  assert.equal(movePhoto(state, 'file:///cache/zzz.jpg', 'x').draft.images, state.draft.images);
  assert.deepEqual(photoUrisInUse(state).sort(), ['file:///cache/a.jpg', 'file:///cache/b.jpg']);
});

test('deleting an outfit removes the photos nothing else uses', () => {
  const state: OutfitState = {
    draft: { images: [photo('d', 'file:///kept/c.jpg')], garments: [] },
    published: [
      outfit('1', [photo('p1', 'file:///kept/a.jpg'), photo('p2', 'file:///kept/b.jpg'), photo('p3', 'file:///kept/c.jpg')]),
      outfit('2', [photo('p4', 'file:///kept/b.jpg')]),
    ],
  };
  const result = withoutOutfit(state, '1');
  assert.deepEqual(result.state.published.map((fit) => fit.id), ['2']);
  assert.deepEqual(result.unusedPhotos, ['file:///kept/a.jpg'], 'b is in another outfit and c is in the draft');
  assert.equal(withoutOutfit(state, 'missing').state, state);
});

test('an outfit is only as sharable as its strictest photo', () => {
  assert.equal(combineScreenings([]).status, 'pending');
  assert.equal(combineScreenings([{ status: 'allowed' }, { status: 'allowed' }]).status, 'allowed');
  assert.equal(combineScreenings([{ status: 'allowed' }, { status: 'pending' }]).status, 'pending', 'one unchecked photo keeps the outfit private');
  assert.equal(combineScreenings([{ status: 'pending' }, { status: 'limited' }]).status, 'limited');
  assert.equal(combineScreenings([{ status: 'limited' }, { status: 'blocked' }, { status: 'allowed' }]).status, 'blocked');
  assert.equal(combineScreenings([{ status: 'unscreened' }, { status: 'allowed' }]).status, 'unscreened');
});

test('outfits saved with one photo are upgraded to a list of photos', () => {
  const upgraded = upgradeOutfitState({
    draft: { imageUri: 'file:///kept/d.jpg', garments: [{ id: 'g', category: 'Top', imageTag: { x: 0.1, y: 0.2 } }] },
    published: [{ id: 'fit-1', imageUri: 'file:///kept/a.jpg', garments: [{ id: 'h', category: 'Top', imageTag: { x: 0.5, y: 0.5 } }], publishedAt: '2026-10-01T00:00:00Z', screening: { status: 'allowed' } }],
  });
  assert.deepEqual(upgraded.draft.images, [{ id: 'img-draft', uri: 'file:///kept/d.jpg' }]);
  assert.equal(upgraded.draft.garments[0].imageTag?.imageId, 'img-draft');
  const [fit] = upgraded.published;
  assert.deepEqual(fit.images, [{ id: 'img-fit-1', uri: 'file:///kept/a.jpg' }]);
  assert.equal('imageUri' in fit, false);
  assert.equal(fit.garments[0].imageTag?.imageId, 'img-fit-1');
  assert.equal(fit.screening?.status, 'allowed');

  const empty = upgradeOutfitState({ draft: { garments: [] }, published: [] });
  assert.deepEqual(empty.draft, { images: [], garments: [] });
  const current = { draft: { images: [photo('a')], garments: [] }, published: [outfit('2', [photo('b')])] };
  assert.deepEqual(upgradeOutfitState(current), current, 'data already in the new shape is unchanged');
});
