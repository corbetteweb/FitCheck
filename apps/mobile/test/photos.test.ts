import assert from 'node:assert/strict';
import { test } from 'node:test';

import { screeningFromReply } from '../src/features/fitcheck/screening.ts';
import { isKeptPhoto, movePhoto, newPhotoName, photoExtension, photoKeptAt, photoMimeType, RECENT_PHOTO_MS, unreferencedPhotos, withoutOutfit } from '../src/features/photos/photoFiles.ts';

const FOLDER = 'file:///data/user/0/app.wearence/files/wearence-photos';
const now = Date.UTC(2026, 9, 5, 12);

test('kept photos get a unique name with the right extension', () => {
  assert.equal(photoExtension('file:///cache/ImagePicker/abc.jpeg'), 'jpg');
  assert.equal(photoExtension('file:///cache/ImagePicker/abc.PNG'), 'png');
  assert.equal(photoExtension('content://media/external/images/12', 'image/heic'), 'heic');
  assert.equal(photoExtension('blob:abc'), 'jpg', 'unknown types are kept as JPEG');
  assert.equal(photoMimeType(`${FOLDER}/photo-x-y.png`), 'image/png');
  const first = newPhotoName('jpg', now, 0.1);
  assert.match(first, /^photo-[0-9a-z]+-[0-9a-z]{6}\.jpg$/);
  assert.notEqual(first, newPhotoName('jpg', now, 0.2), 'two photos in the same millisecond still differ');
  assert.equal(photoKeptAt(`${FOLDER}/${first}`), now);
});

test('photos are recognised as kept only inside the Wearence folder', () => {
  assert.equal(isKeptPhoto(`${FOLDER}/photo-1-a.jpg`, FOLDER), true);
  assert.equal(isKeptPhoto(`${FOLDER}/photo-1-a.jpg`, `${FOLDER}/`), true);
  assert.equal(isKeptPhoto('file:///data/user/0/app.wearence/cache/ImagePicker/x.jpg', FOLDER), false, 'the picker cache is not kept storage');
  assert.equal(isKeptPhoto(`${FOLDER}-other/photo.jpg`, FOLDER), false);
  assert.equal(isKeptPhoto(undefined, FOLDER), false);
});

test('only old photos nothing refers to are tidied away', () => {
  const old = `${FOLDER}/${newPhotoName('jpg', now - 2 * RECENT_PHOTO_MS, 0.3)}`;
  const oldUsed = `${FOLDER}/${newPhotoName('jpg', now - 2 * RECENT_PHOTO_MS, 0.4)}`;
  const recent = `${FOLDER}/${newPhotoName('jpg', now - 60_000, 0.5)}`;
  const foreign = `${FOLDER}/someone-elses.jpg`;
  assert.deepEqual(unreferencedPhotos([old, oldUsed, recent, foreign], [oldUsed, undefined], now), [old]);
});

test('keeping a photo updates the draft and every outfit that used it', () => {
  const state = { draft: { imageUri: 'file:///cache/a.jpg', garments: [] }, published: [{ id: '1', imageUri: 'file:///cache/a.jpg' }, { id: '2', imageUri: 'file:///cache/b.jpg' }] };
  const moved = movePhoto(state, 'file:///cache/a.jpg', `${FOLDER}/photo-1-a.jpg`);
  assert.equal(moved.draft.imageUri, `${FOLDER}/photo-1-a.jpg`);
  assert.deepEqual(moved.published.map((fit) => fit.imageUri), [`${FOLDER}/photo-1-a.jpg`, 'file:///cache/b.jpg']);
  assert.equal(moved.draft.garments, state.draft.garments, 'nothing else changes');
  assert.equal(movePhoto(state, 'file:///cache/zzz.jpg', 'x').draft, state.draft);
});

test('screening replies: a decision, try later, or a problem with the photo itself', () => {
  const at = new Date('2026-10-05T12:00:00Z');
  assert.deepEqual(screeningFromReply(200, '{"outcome":"allowed"}', at), { status: 'allowed', checkedAt: at.toISOString() });
  assert.equal(screeningFromReply(200, '{"outcome":"blocked"}', at).status, 'blocked');
  assert.equal(screeningFromReply(200, '{"outcome":"maybe"}').status, 'pending', 'an unknown outcome is checked again later');
  assert.equal(screeningFromReply(503, '<html>busy</html>').status, 'pending');
  assert.equal(screeningFromReply(429, '{"error":{"code":"too_many"}}').status, 'pending');
  assert.deepEqual(screeningFromReply(413, '{"error":{"code":"too_large","message":"Photos can be up to 8 MB."}}'), { status: 'photo_problem', code: 'too_large', message: 'Photos can be up to 8 MB.' });
  assert.equal(screeningFromReply(415, 'not json').status, 'photo_problem');
});

test('deleting an outfit removes it, and its photo when nothing else uses it', () => {
  const state = { draft: { imageUri: 'file:///kept/c.jpg', garments: [] }, published: [{ id: '1', imageUri: 'file:///kept/a.jpg' }, { id: '2', imageUri: 'file:///kept/b.jpg' }, { id: '3', imageUri: 'file:///kept/b.jpg' }, { id: '4', imageUri: 'file:///kept/c.jpg' }] };
  const one = withoutOutfit(state, '1');
  assert.deepEqual(one.state.published.map((fit) => fit.id), ['2', '3', '4']);
  assert.equal(one.unusedPhoto, 'file:///kept/a.jpg');
  assert.equal(withoutOutfit(state, '2').unusedPhoto, undefined, 'another outfit still uses the photo');
  assert.equal(withoutOutfit(state, '4').unusedPhoto, undefined, 'the draft still uses the photo');
  assert.equal(withoutOutfit(state, 'missing').state, state, 'an unknown outfit changes nothing');
});
