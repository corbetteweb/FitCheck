import assert from 'node:assert/strict';
import { test } from 'node:test';

import { screeningFromReply } from '../src/features/fitcheck/screening.ts';
import { currentPhotoUri, isKeptPhoto, keptPhotoName, newPhotoName, photoExtension, photoKeptAt, photoMimeType, RECENT_PHOTO_MS, unreferencedPhotos } from '../src/features/photos/photoFiles.ts';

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

test('photos saved under an older app folder are found in the current one', () => {
  const oldFolder = 'file:///var/mobile/Containers/Data/Application/OLD-UUID/Documents/wearence-photos';
  const newFolder = 'file:///var/mobile/Containers/Data/Application/NEW-UUID/Documents/wearence-photos';
  const name = newPhotoName('jpg', now - 2 * RECENT_PHOTO_MS, 0.6);
  assert.equal(keptPhotoName(`${oldFolder}/${name}`), name);
  assert.equal(keptPhotoName('file:///cache/ImagePicker/x.jpg'), undefined, 'picker files are not kept photos');
  assert.equal(currentPhotoUri(`${oldFolder}/${name}`, newFolder), `${newFolder}/${name}`);
  assert.equal(currentPhotoUri('file:///cache/ImagePicker/x.jpg', newFolder), 'file:///cache/ImagePicker/x.jpg');
  assert.deepEqual(unreferencedPhotos([`${newFolder}/${name}`], [`${oldFolder}/${name}`], now), [], 'a photo saved under the old path is still in use');
});
