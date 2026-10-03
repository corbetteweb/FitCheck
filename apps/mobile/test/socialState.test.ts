import assert from 'node:assert/strict';
import { test } from 'node:test';

import { relationshipStatus, unfollow } from '../src/features/social/followGraph.ts';
import { applyDefaultFollows, EMPTY_SOCIAL_STATE, parseSocialState, serializeSocialState } from '../src/features/social/socialState.ts';

const editorial = { id: 'creator-wearence', visibility: 'public' as const };

test('new members follow the editorial account once', () => {
  const seeded = applyDefaultFollows(EMPTY_SOCIAL_STATE, 'me', [editorial]);
  assert.equal(relationshipStatus(seeded.follows, 'me', 'creator-wearence'), 'active');
  assert.equal(seeded.defaultsApplied, true);
});

test('unfollowing the default sticks across reloads', () => {
  const seeded = applyDefaultFollows(EMPTY_SOCIAL_STATE, 'me', [editorial]);
  const unfollowed = { ...seeded, follows: unfollow(seeded.follows, 'me', 'creator-wearence') };
  const reloaded = parseSocialState(serializeSocialState(unfollowed));
  assert.ok(reloaded);
  assert.equal(relationshipStatus(applyDefaultFollows(reloaded, 'me', [editorial]).follows, 'me', 'creator-wearence'), 'none');
});

test('v1 installs keep their follows and receive defaults once', () => {
  const v1 = JSON.stringify({ version: 1, follows: [{ followerId: 'me', followeeId: 'creator-maya', status: 'active', createdAt: '2026-10-01T00:00:00.000Z' }] });
  const migrated = parseSocialState(v1);
  assert.ok(migrated);
  assert.equal(migrated.defaultsApplied, false);
  const seeded = applyDefaultFollows(migrated, 'me', [editorial]);
  assert.deepEqual(seeded.follows.map((item) => item.followeeId), ['creator-maya', 'creator-wearence']);
});

test('ignores unreadable or unknown stored data', () => {
  assert.equal(parseSocialState(null), null);
  assert.equal(parseSocialState('{oops'), null);
  assert.equal(parseSocialState(JSON.stringify({ version: 99, follows: [] })), null);
});
