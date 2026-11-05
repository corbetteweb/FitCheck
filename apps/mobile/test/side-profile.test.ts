import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newAccount, parseAccount, serializeAccount } from '../src/features/account/account.ts';

test('front and side portraits survive reload independently', () => {
  const account = { ...newAccount(), profilePhotoUri: 'file:///front.jpg', sideProfilePhotoUri: 'file:///side.jpg' };
  const restored = parseAccount(serializeAccount(account));
  assert.equal(restored.profilePhotoUri, account.profilePhotoUri);
  assert.equal(restored.sideProfilePhotoUri, account.sideProfilePhotoUri);
  const removed = parseAccount(serializeAccount({ ...restored, sideProfilePhotoUri: undefined }));
  assert.equal(removed.profilePhotoUri, account.profilePhotoUri);
  assert.equal(removed.sideProfilePhotoUri, undefined);
});

test('legacy accounts do not require a second portrait', () => {
  const restored = parseAccount(serializeAccount({ ...newAccount(), profilePhotoUri: 'file:///front.jpg' }));
  assert.equal(restored.profilePhotoUri, 'file:///front.jpg');
  assert.equal(restored.sideProfilePhotoUri, undefined);
});

test('malformed side portrait values are ignored', () => {
  for (const value of [42, {}, [], '   ']) {
    const restored = parseAccount(JSON.stringify({ version: 1, ...newAccount(), sideProfilePhotoUri: value }));
    assert.equal(restored.sideProfilePhotoUri, undefined);
  }
});
