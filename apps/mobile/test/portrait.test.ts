import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newAccount, parseAccount, serializeAccount } from '../src/features/account/account.ts';
import { parsePortrait, portraitFrame } from '../src/features/photos/portrait.ts';

test('portrait and original survive account storage independently; old accounts still load', () => {
  const original = 'file:///wearence-photos/photo-original.jpg';
  const portrait = { uri: 'file:///wearence-photos/photo-cutout.png', zoom: 2.1, x: -0.1, y: 0.25 };
  const account = { ...newAccount(), profilePhotoUri: original, profilePortrait: portrait };
  const restored = parseAccount(serializeAccount(account));
  assert.equal(restored.profilePhotoUri, original);
  assert.deepEqual(restored.profilePortrait, portrait);
  assert.equal(parseAccount(serializeAccount({ ...account, profilePortrait: undefined })).profilePhotoUri, original);
  assert.equal(parseAccount(serializeAccount({ ...newAccount(), profilePhotoUri: original })).profilePortrait, undefined);
  assert.equal(parseAccount(serializeAccount({ ...newAccount(), profilePortrait: portrait })).profilePortrait, undefined);
});
test('malformed saved portrait framing cannot shift or scale the photo without bounds', () => {
  assert.equal(parsePortrait({ uri: '' }), undefined);
  assert.equal(parsePortrait('file:///x'), undefined);
  assert.deepEqual(portraitFrame({ zoom: Infinity, x: NaN, y: 99 }), { zoom: 1, x: 0, y: 1 });
  assert.deepEqual(portraitFrame({ zoom: 100, x: -100, y: -100 }), { zoom: 4, x: -1, y: -1 });
});
