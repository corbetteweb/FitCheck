import assert from 'node:assert/strict';
import { test } from 'node:test';

import { approveFollow, follow, followerCount, followingCount, followingIds, relationshipStatus, unfollow } from '../src/features/social/followGraph.ts';

const publicCreator = { id: 'maya', visibility: 'public' as const };
const privateCreator = { id: 'noor', visibility: 'private' as const };

test('follow and unfollow a public profile', () => {
  const followed = follow([], 'me', publicCreator);
  assert.equal(relationshipStatus(followed, 'me', 'maya'), 'active');
  assert.equal(followerCount(followed, 'maya'), 1);
  assert.equal(followingCount(followed, 'me'), 1);
  assert.deepEqual(followingIds(followed, 'me'), ['maya']);

  const unfollowed = unfollow(followed, 'me', 'maya');
  assert.equal(relationshipStatus(unfollowed, 'me', 'maya'), 'none');
  assert.equal(followerCount(unfollowed, 'maya'), 0);
  assert.equal(followingCount(unfollowed, 'me'), 0);
});

test('counts stay predictable when actions repeat', () => {
  const once = follow([], 'me', publicCreator);
  assert.equal(follow(once, 'me', publicCreator), once);
  assert.equal(followerCount(follow(once, 'me', publicCreator), 'maya'), 1);
  assert.deepEqual(unfollow([], 'me', 'maya'), []);
});

test('cannot follow yourself', () => {
  assert.deepEqual(follow([], 'me', { id: 'me', visibility: 'public' }), []);
});

test('private profiles create pending requests that count only once approved', () => {
  const requested = follow([], 'me', privateCreator);
  assert.equal(relationshipStatus(requested, 'me', 'noor'), 'pending');
  assert.equal(followerCount(requested, 'noor'), 0);
  assert.equal(followingCount(requested, 'me'), 0);

  const approved = approveFollow(requested, 'me', 'noor');
  assert.equal(relationshipStatus(approved, 'me', 'noor'), 'active');
  assert.equal(followerCount(approved, 'noor'), 1);

  assert.deepEqual(unfollow(requested, 'me', 'noor'), [], 'withdrawing a request removes it');
});
