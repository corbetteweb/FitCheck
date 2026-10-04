import assert from 'node:assert/strict';
import { test } from 'node:test';

import { accountRestriction, contentStatus, isContentRemoved, parseEnforcement, removedPostIds } from '../src/features/safety/enforcement.ts';

const now = new Date('2026-10-03T12:00:00Z');

test('parses the API response and drops malformed entries', () => {
  const enforcement = parseEnforcement({
    content: [{ targetType: 'post', targetId: 'post-1' }, { targetType: 'garment', targetId: 'x' }, { targetType: 'post' }, null],
    accounts: [
      { userId: 'creator-a', action: 'permanent_ban' },
      { userId: 'creator-b', action: 'temporary_suspension', until: '2026-10-10T12:00:00Z' },
      { userId: 'creator-c', action: 'temporary_suspension' },
      { userId: 'creator-d', action: 'warning' },
    ],
  }, now);
  assert.deepEqual(enforcement.content, [{ targetType: 'post', targetId: 'post-1', status: 'removed' }]);
  assert.deepEqual(enforcement.accounts.map((item) => item.userId), ['creator-a', 'creator-b']);
  assert.equal(enforcement.fetchedAt, now.toISOString());
  assert.deepEqual(parseEnforcement('not json', now).content, []);
});

test('removed content is matched by type and id', () => {
  const enforcement = parseEnforcement({ content: [{ targetType: 'post', targetId: 'post-1' }, { targetType: 'comment', targetId: 'post-2' }] }, now);
  assert.ok(isContentRemoved(enforcement, 'post', 'post-1'));
  assert.ok(!isContentRemoved(enforcement, 'post', 'post-2'));
  assert.deepEqual(removedPostIds(enforcement), ['post-1']);
});

test('bans always apply; suspensions end at their until time', () => {
  const enforcement = parseEnforcement({ accounts: [
    { userId: 'creator-a', action: 'permanent_ban' },
    { userId: 'creator-b', action: 'temporary_suspension', until: '2026-10-10T12:00:00Z' },
  ] }, now);
  assert.equal(accountRestriction(enforcement, 'creator-a', now)?.action, 'permanent_ban');
  assert.equal(accountRestriction(enforcement, 'creator-b', now)?.action, 'temporary_suspension');
  assert.equal(accountRestriction(enforcement, 'creator-b', new Date('2026-10-10T12:00:01Z')), undefined);
  assert.equal(accountRestriction(enforcement, 'creator-z', now), undefined);
});

test('held content is hidden as under review; a removal outranks a hold', () => {
  const enforcement = parseEnforcement({ content: [
    { targetType: 'post', targetId: 'post-held', status: 'held' },
    { targetType: 'post', targetId: 'post-both', status: 'held' },
    { targetType: 'post', targetId: 'post-both', status: 'removed' },
    { targetType: 'post', targetId: 'post-old' },
  ] }, now);
  assert.equal(contentStatus(enforcement, 'post', 'post-held'), 'held');
  assert.equal(contentStatus(enforcement, 'post', 'post-both'), 'removed');
  assert.equal(contentStatus(enforcement, 'post', 'post-old'), 'removed', 'entries without a status are removals');
  assert.equal(contentStatus(enforcement, 'post', 'post-none'), undefined);
  assert.ok(isContentRemoved(enforcement, 'post', 'post-held'), 'held posts are hidden from feeds too');
});
