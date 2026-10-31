import assert from 'node:assert/strict';
import test from 'node:test';

import { recommendationFeedbackEvent, recommendationReasonCategory } from '../src/features/intelligence/recommendationSignal.ts';

test('recommendation explanation metadata is reduced to a coarse non-sensitive category', () => {
  assert.equal(recommendationReasonCategory('Because you follow Alex'), 'following');
  assert.equal(recommendationReasonCategory('Because you like Goth'), 'declared-interest');
  assert.equal(recommendationReasonCategory('Because you asked for more Minimalist'), 'explicit-feedback');
  assert.equal(recommendationReasonCategory('Something different from your usual styles'), 'discovery');
  assert.equal(recommendationReasonCategory('Recently posted'), 'recency');
  assert.equal(recommendationReasonCategory('Because of some future reason'), 'unknown');
});

test('explicit feedback maps to learning events without style-tag content', () => {
  const at = new Date('2026-10-31T12:00:00Z');
  const more = recommendationFeedbackEvent({ postId: 'post-1', feedback: 'more', reason: 'Because you like Goth', at, nonce: 'fixed' });
  assert.equal(more.eventName, 'recommendation.accepted');
  assert.equal(more.entityRef, 'post:post-1');
  assert.deepEqual(more.properties, { feedback: 'more', reason: 'declared-interest' });
  assert.equal(JSON.stringify(more).includes('Goth'), false);

  const less = recommendationFeedbackEvent({ postId: 'post-1', feedback: 'less', reason: 'Because you follow Alex', at, nonce: 'fixed' });
  assert.equal(less.eventName, 'recommendation.rejected');
  assert.deepEqual(less.properties, { feedback: 'less', reason: 'following' });

  const hidden = recommendationFeedbackEvent({ postId: 'post-1', feedback: 'not-interested', at, nonce: 'fixed' });
  assert.equal(hidden.eventName, 'recommendation.rejected');
  assert.deepEqual(hidden.properties, { feedback: 'not-interested', reason: 'unknown' });
});
