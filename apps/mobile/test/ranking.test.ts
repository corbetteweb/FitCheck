import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Post } from '../src/features/feed/posts.ts';
import { DISCOVERY_EVERY, describeReason, rankPosts, scorePost } from '../src/features/feed/ranking.ts';

const now = new Date('2026-10-03T00:00:00Z');
const post = (id: string, styleTags: Post['styleTags'], creatorId = 'creator-x', publishedAt = '2026-10-01'): Post =>
  ({ id, creatorId, kind: 'outfit', title: id, summary: '', styleTags, publishedAt });

test('matching interests rank above unrelated posts', () => {
  const ranked = rankPosts([post('goth', ['goth']), post('work', ['workwear'])], { interests: ['workwear'], followingIds: [], now });
  assert.deepEqual(ranked.map((item) => item.post.id), ['work', 'goth']);
  assert.equal(ranked[0].reason.type, 'interest');
});

test('unrelated posts are reduced, never removed', () => {
  const all = [post('a', ['goth']), post('b', ['preppy']), post('c', ['athletic'])];
  assert.equal(rankPosts(all, { interests: ['workwear'], followingIds: [], now }).length, all.length);
});

test('following is a strong positive signal', () => {
  const followed = scorePost(post('f', ['goth'], 'creator-followed'), { interests: [], followingIds: ['creator-followed'], now });
  const stranger = scorePost(post('s', ['goth']), { interests: [], followingIds: ['creator-followed'], now });
  assert.ok(followed.score > stranger.score);
  assert.equal(followed.reason.type, 'following');
});

test('reserves every Nth slot for something different', () => {
  const related = Array.from({ length: 6 }, (_, index) => post(`w${index}`, ['workwear']));
  const ranked = rankPosts([...related, post('surprise', ['avant-garde'])], { interests: ['workwear'], followingIds: [], now });
  assert.equal(ranked[DISCOVERY_EVERY - 1].post.id, 'surprise');
  assert.equal(ranked[DISCOVERY_EVERY - 1].reason.type, 'discovery');
});

test('newer posts win ties and age only lowers score gradually', () => {
  const ranked = rankPosts([post('old', ['denim'], 'c', '2026-08-01'), post('new', ['denim'], 'c', '2026-10-02')], { interests: ['denim'], followingIds: [], now });
  assert.equal(ranked[0].post.id, 'new');
  const old = scorePost(post('old', ['denim'], 'c', '2020-01-01'), { interests: ['denim'], followingIds: [], now });
  assert.ok(old.score > 0, 'a very old matching post still scores above zero');
});

test('without interests, order is by follows and recency', () => {
  const ranked = rankPosts([post('a', ['goth'], 'c', '2026-09-01'), post('b', ['preppy'], 'c', '2026-10-02')], { interests: [], followingIds: [], now });
  assert.deepEqual(ranked.map((item) => item.post.id), ['b', 'a']);
  assert.equal(ranked[0].reason.type, 'recent');
});

test('explains reasons in plain language', () => {
  assert.equal(describeReason({ type: 'interest', tags: ['workwear', 'denim'] }), 'Because you like Workwear and Denim');
  assert.equal(describeReason({ type: 'following', creatorId: 'x' }, 'Maya'), 'Because you follow Maya');
  assert.match(describeReason({ type: 'discovery' }), /different/);
});
