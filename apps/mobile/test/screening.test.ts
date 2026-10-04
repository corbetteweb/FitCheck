import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isSharable, needsScreening, screeningNote } from '../src/features/fitcheck/screening.ts';

test('only allowed (or unscreened builds) photos are shared; the rest are for the owner only', () => {
  assert.equal(isSharable({ status: 'allowed' }), true);
  assert.equal(isSharable({ status: 'unscreened' }), true);
  for (const status of ['pending', 'limited', 'blocked'] as const) assert.equal(isSharable({ status }), false, status);
  assert.equal(isSharable(undefined), false, 'outfits from before screening wait for a check');
});

test('photos published offline, or before screening, are checked later', () => {
  assert.equal(needsScreening(undefined), true);
  assert.equal(needsScreening({ status: 'pending' }), true);
  assert.equal(needsScreening({ status: 'limited' }), false);
});

test('the owner is told why a photo is not shared', () => {
  assert.match(screeningNote({ status: 'pending' }) ?? '', /until the photo is checked/);
  assert.match(screeningNote({ status: 'limited' }) ?? '', /Only you can see this photo/);
  assert.match(screeningNote({ status: 'blocked' }) ?? '', /cannot be shared/);
  assert.equal(screeningNote({ status: 'allowed' }), undefined);
});
