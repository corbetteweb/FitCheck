import assert from 'node:assert/strict';
import { test } from 'node:test';

import { block, canInteract, isBlockedEitherWay, unblock } from '../src/features/safety/blocks.ts';
import { createReport, hasReported, markSubmitted, MAX_REPORT_DETAILS, publicReportView, REPORT_REASONS, reportUpload, reviewQueue } from '../src/features/safety/reports.ts';
import { follow, relationshipStatus } from '../src/features/social/followGraph.ts';

const pub = (id: string) => ({ id, visibility: 'public' as const });

test('blocking removes follows in both directions and blocks interactions both ways', () => {
  let follows = follow(follow([], 'me', pub('maya')), 'maya', pub('me'));
  const state = block({ blocks: [], follows }, 'me', 'maya');
  assert.equal(relationshipStatus(state.follows, 'me', 'maya'), 'none');
  assert.equal(relationshipStatus(state.follows, 'maya', 'me'), 'none');
  assert.ok(isBlockedEitherWay(state.blocks, 'maya', 'me'));
  for (const interaction of ['follow', 'comment', 'react', 'message'] as const) {
    assert.equal(canInteract(state.blocks, 'maya', 'me', interaction), false);
    assert.equal(canInteract(state.blocks, 'me', 'maya', interaction), false);
  }
  follows = state.follows;
  assert.equal(block(state, 'me', 'maya'), state, 'idempotent');
  assert.equal(block(state, 'me', 'me'), state, 'cannot block yourself');
});

test('unblocking allows interaction but does not restore follows', () => {
  const blocked = block({ blocks: [], follows: follow([], 'me', pub('maya')) }, 'me', 'maya');
  const blocks = unblock(blocked.blocks, 'me', 'maya');
  assert.ok(canInteract(blocks, 'me', 'maya', 'follow'));
  assert.equal(relationshipStatus(blocked.follows, 'me', 'maya'), 'none');
});

test('reports carry a structured reason, priority and trimmed details', () => {
  const report = createReport({ reporterUserId: 'me', target: { type: 'post', id: 'p1', ownerUserId: 'maya' }, reason: 'child_safety', details: `  ${'x'.repeat(MAX_REPORT_DETAILS + 50)}  `, evidence: { title: 'Post' } });
  assert.equal(report.priority, 'urgent');
  assert.equal(report.details?.length, MAX_REPORT_DETAILS);
  assert.equal(report.status, 'queued');
  assert.deepEqual(report.evidence, { title: 'Post' });
  assert.equal(createReport({ reporterUserId: 'me', target: { type: 'user', id: 'u', ownerUserId: 'u' }, reason: 'other', details: '   ' }).details, undefined);
});

test('covers every safety-critical category, with child safety and threats urgent', () => {
  const reasons = REPORT_REASONS.map((item) => item.reason);
  for (const reason of ['child_safety', 'sexual_content', 'harassment', 'threats', 'impersonation', 'hate', 'spam_scam', 'privacy', 'other']) assert.ok(reasons.includes(reason as never), reason);
  assert.deepEqual(REPORT_REASONS.filter((item) => item.priority === 'urgent').map((item) => item.reason), ['child_safety', 'threats']);
});

test('review queue puts urgent first, then oldest first', () => {
  const at = (minutes: number) => new Date(Date.UTC(2026, 9, 3, 0, minutes));
  const target = { type: 'post' as const, id: 'p', ownerUserId: 'x' };
  const spam = createReport({ reporterUserId: 'a', target, reason: 'spam_scam', now: at(0), id: 'spam' });
  const hate = createReport({ reporterUserId: 'b', target, reason: 'hate', now: at(1), id: 'hate' });
  const child = createReport({ reporterUserId: 'c', target, reason: 'child_safety', now: at(2), id: 'child' });
  const harass = createReport({ reporterUserId: 'd', target, reason: 'harassment', now: at(0), id: 'harass' });
  assert.deepEqual(reviewQueue([spam, hate, child, harass]).map((r) => r.id), ['child', 'harass', 'hate', 'spam']);
});

test('the reported account never sees who reported', () => {
  const report = createReport({ reporterUserId: 'reporter-42', target: { type: 'user', id: 'maya', ownerUserId: 'maya' }, reason: 'harassment', details: 'private context' });
  const view = publicReportView(report);
  assert.ok(!JSON.stringify(view).includes('reporter-42') && !('details' in view) && !('reporterUserId' in view));
  assert.ok(hasReported([report], 'reporter-42', 'user', 'maya'));
  assert.ok(!hasReported([report], 'other', 'user', 'maya'));
});

test('uploads use the report id for safe retries, and receipts mark only those reports submitted', () => {
  const target = { type: 'post' as const, id: 'post-1', ownerUserId: 'user-bo' };
  const first = createReport({ reporterUserId: 'me', target, reason: 'spam_scam', details: ' Fake link ', evidence: { title: 'Free shoes' }, id: 'r1', now: new Date('2026-10-03T12:00:00Z') });
  const second = createReport({ reporterUserId: 'me', target, reason: 'hate', id: 'r2' });
  const body = reportUpload(first);
  assert.equal(body.clientId, 'r1');
  assert.equal(body.details, 'Fake link');
  assert.deepEqual(body.evidence, { title: 'Free shoes' });
  assert.ok(!('priority' in body), 'the API works out priority itself');

  const next = markSubmitted([first, second], { r1: { id: 'rpt_1', receivedAt: '2026-10-03T12:00:05Z' } });
  assert.deepEqual([next[0].status, next[0].serverId, next[0].submittedAt], ['submitted', 'rpt_1', '2026-10-03T12:00:05Z']);
  assert.equal(next[1].status, 'queued');
  assert.equal(next[1], second, 'untouched reports are kept as they were');
});
