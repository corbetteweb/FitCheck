import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Post } from '../src/features/feed/posts.ts';
import { rankPosts } from '../src/features/feed/ranking.ts';
import {
  type Personalization,
  clearTagFeedback, DEFAULT_PERSONALIZATION, FEEDBACK_LIMIT, markNotInterested, muteTag, parsePersonalization,
  resetPersonalization, restoreHiddenPosts, serializePersonalization, showLessLike, showMoreLike, toggleSavedMaterial, unmuteTag,
} from '../src/features/preferences/personalization.ts';

const now = new Date('2026-10-03T00:00:00Z');
const post = (id: string, styleTags: Post['styleTags'], creatorId = 'creator-x'): Post =>
  ({ id, creatorId, kind: 'outfit', title: id, summary: '', styleTags, publishedAt: '2026-10-01' });
const goth = post('goth', ['goth']);
const work = post('work', ['workwear']);
const prep = post('prep', ['preppy']);

test('show more lifts a style and explains it', () => {
  const state = showMoreLike(DEFAULT_PERSONALIZATION, goth);
  const ranked = rankPosts([work, goth], { interests: [], followingIds: [], tagFeedback: state.tagFeedback, now });
  assert.equal(ranked[0].post.id, 'goth');
  assert.deepEqual(ranked[0].reason, { type: 'more', tags: ['goth'] });
});

test('show less sinks a style without removing it', () => {
  const state = showLessLike(DEFAULT_PERSONALIZATION, work);
  const ranked = rankPosts([work, goth], { interests: [], followingIds: [], tagFeedback: state.tagFeedback, now });
  assert.deepEqual(ranked.map((item) => item.post.id), ['goth', 'work']);
});

test('feedback is clamped and cancels out', () => {
  let state = DEFAULT_PERSONALIZATION;
  for (let i = 0; i < 10; i += 1) state = showMoreLike(state, goth);
  assert.equal(state.tagFeedback.goth, FEEDBACK_LIMIT);
  for (let i = 0; i < FEEDBACK_LIMIT; i += 1) state = showLessLike(state, goth);
  assert.deepEqual(state.tagFeedback, {});
});

test('following stays stronger than "show less"', () => {
  let state = DEFAULT_PERSONALIZATION;
  for (let i = 0; i < 5; i += 1) state = showLessLike(state, post('x', ['goth']));
  const followed = post('followed-goth', ['goth'], 'creator-friend');
  const ranked = rankPosts([followed, prep], { interests: [], followingIds: ['creator-friend'], tagFeedback: state.tagFeedback, now });
  assert.equal(ranked[0].post.id, 'followed-goth');
});

test('not interested hides one post everywhere, and can be restored', () => {
  const state = markNotInterested(DEFAULT_PERSONALIZATION, goth);
  assert.deepEqual(rankPosts([goth, work], { interests: [], followingIds: [], hiddenPostIds: state.hiddenPostIds, now }).map((i) => i.post.id), ['work']);
  assert.equal(markNotInterested(state, goth), state, 'idempotent');
  assert.deepEqual(restoreHiddenPosts(state).hiddenPostIds, []);
});

test('muting a style hides it from recommendations but keeps followed creators, last', () => {
  const state = muteTag(DEFAULT_PERSONALIZATION, 'goth');
  const followedGoth = post('followed-goth', ['goth'], 'creator-friend');
  const ranked = rankPosts([goth, followedGoth, work], { interests: ['workwear'], followingIds: ['creator-friend'], mutedTags: state.mutedTags, now });
  assert.deepEqual(ranked.map((item) => item.post.id), ['work', 'followed-goth']);
  assert.deepEqual(unmuteTag(state, 'goth').mutedTags, []);
});

test('reset clears everything except the answered first-run prompt', () => {
  let state: Personalization = { ...DEFAULT_PERSONALIZATION, styleInterests: ['goth'], interestsPromptDone: true };
  state = muteTag(markNotInterested(showMoreLike(state, work), prep), 'preppy');
  const reset = resetPersonalization(state);
  assert.deepEqual(reset, { ...DEFAULT_PERSONALIZATION, interestsPromptDone: true });
  assert.deepEqual(clearTagFeedback(showMoreLike(DEFAULT_PERSONALIZATION, work), 'workwear').tagFeedback, {});
});

test('migrates v1 preferences and round-trips v2', () => {
  const v1 = parsePersonalization(JSON.stringify({ version: 1, styleInterests: ['goth', 'nonsense'], interestsPromptDone: true }));
  assert.deepEqual(v1, { ...DEFAULT_PERSONALIZATION, styleInterests: ['goth'], interestsPromptDone: true });
  const state = muteTag(showLessLike(markNotInterested(v1, goth), work), 'preppy');
  assert.deepEqual(parsePersonalization(serializePersonalization(state)), state);
  assert.deepEqual(parsePersonalization('{bad'), DEFAULT_PERSONALIZATION);
  assert.deepEqual(parsePersonalization(JSON.stringify({ version: 2, tagFeedback: { goth: 99, fake: 1, workwear: 0 } })).tagFeedback, { goth: FEEDBACK_LIMIT });
});

test('saving a material toggles it, newest first, and survives reset and a round trip', () => {
  let state = toggleSavedMaterial(toggleSavedMaterial(DEFAULT_PERSONALIZATION, 'denim'), 'leather');
  assert.deepEqual(state.savedMaterialIds, ['leather', 'denim']);
  assert.deepEqual(parsePersonalization(serializePersonalization(state)), state);
  assert.deepEqual(resetPersonalization(state).savedMaterialIds, ['leather', 'denim']);
  state = toggleSavedMaterial(state, 'leather');
  assert.deepEqual(state.savedMaterialIds, ['denim']);
  assert.deepEqual(parsePersonalization(JSON.stringify({ version: 2, savedMaterialIds: ['wool', 7, 'wool'] })).savedMaterialIds, ['wool']);
});
