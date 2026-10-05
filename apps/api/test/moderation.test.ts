import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

import { parseStaffTokens } from '../src/http.ts';
import { DEFAULT_MODERATION_POLICY, ModerationService } from '../src/moderation/service.ts';
import { MemoryEmailSender } from '../src/verification/email.ts';
import { createApiServer } from '../src/server.ts';

let now = new Date('2026-10-03T12:00:00Z');
const clock = () => now;
const advance = (ms: number) => { now = new Date(now.getTime() + ms); };
const service = new ModerationService({ ...DEFAULT_MODERATION_POLICY, maxReportsPerHour: 1000 }, clock);
const MODERATOR = 'moderator-token-0123456789';
const SERVICE = 'atinuda-service-token-0123456789';
const server = createApiServer({ moderation: { service, moderators: parseStaffTokens(`kim:${MODERATOR}`), services: parseStaffTokens(`atinuda.io:${SERVICE}`), now: clock } });
let base = '';

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((resolve) => server.close(() => resolve())));

type Json = Record<string, any>;
const post = async (path: string, body: unknown, token?: string) => {
  const response = await fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  return { status: response.status, json: await response.json() as Json };
};
const get = async (path: string, token?: string) => {
  const response = await fetch(`${base}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  return { status: response.status, json: await response.json() as Json };
};

let clientSeq = 0;
const report = (overrides: Json = {}) => post('/reports', {
  clientId: `report-${++clientSeq}`,
  reporterUserId: 'user-ada',
  targetType: 'post',
  targetId: 'post-1',
  targetOwnerUserId: 'user-bo',
  reason: 'spam_scam',
  details: 'Fake giveaway link',
  evidence: { title: 'Free shoes', text: 'Click here' },
  createdAt: now.toISOString(),
  ...overrides,
});
const cases = async (query = '') => (await get(`/moderation/cases${query}`, MODERATOR)).json.cases as Json[];
const caseFor = async (targetId: string) => (await cases()).find((item) => item.targetId === targetId)!;

test('a report returns only a receipt, and re-sending it is not filed twice', async () => {
  const first = await report({ clientId: 'same-report', targetId: 'post-receipt' });
  assert.equal(first.status, 202);
  assert.deepEqual(Object.keys(first.json.report).sort(), ['id', 'receivedAt', 'status']);
  const again = await report({ clientId: 'same-report', targetId: 'post-receipt' });
  assert.equal(again.json.report.id, first.json.report.id);
  assert.equal((await caseFor('post-receipt')).reports.length, 1);
});

test('invalid reports are refused', async () => {
  assert.equal((await report({ reason: 'not-a-reason' })).status, 400);
  assert.equal((await report({ targetType: 'garment' })).status, 400);
  assert.equal((await report({ targetId: '' })).status, 400);
  assert.equal((await report({ clientId: 'has spaces' })).status, 400);
});

test('reports about the same item join one case, and a more serious one raises its priority', async () => {
  await report({ targetId: 'post-joined', reason: 'spam_scam' });
  let item = await caseFor('post-joined');
  assert.equal(item.priority, 'normal');
  assert.equal(item.dueAt, new Date(now.getTime() + 72 * 3_600_000).toISOString());
  await report({ targetId: 'post-joined', reason: 'harassment', reporterUserId: 'user-cy' });
  item = await caseFor('post-joined');
  assert.equal(item.reports.length, 2);
  assert.equal(item.priority, 'high');
  assert.equal(item.dueAt, new Date(now.getTime() + 24 * 3_600_000).toISOString());
});

test('moderator routes need a moderator token', async () => {
  assert.equal((await get('/moderation/cases')).status, 401);
  assert.equal((await get('/moderation/cases', 'wrong-token-0123456789')).status, 401);
});

test('the queue lists urgent cases first, then oldest first', async () => {
  await report({ targetId: 'post-old-normal', reason: 'other' });
  advance(60_000);
  await report({ targetId: 'post-new-urgent', reason: 'threats' });
  const queue = await cases();
  const priorities = queue.map((item) => item.priority);
  assert.deepEqual(priorities, [...priorities].sort((a, b) => ['urgent', 'high', 'normal'].indexOf(a) - ['urgent', 'high', 'normal'].indexOf(b)));
  assert.equal(queue[0].targetId, 'post-new-urgent');
});

test('child-safety reports are escalated straight away', async () => {
  await report({ targetId: 'post-child', reason: 'child_safety' });
  const item = await caseFor('post-child');
  assert.equal(item.state, 'escalated');
  assert.equal(item.priority, 'urgent');
  assert.equal(item.dueAt, new Date(now.getTime() + 3_600_000).toISOString());
  const referral = await post(`/moderation/cases/${item.id}/action`, { action: 'child_safety_escalation', reason: 'Referred to the national reporting centre.' }, MODERATOR);
  assert.equal(referral.status, 200);
  assert.equal(referral.json.case.state, 'actioned');
});

test('actions need a review, a reason, and fit the target', async () => {
  await report({ targetId: 'post-act' });
  const { id } = await caseFor('post-act');
  assert.equal((await post(`/moderation/cases/${id}/action`, { action: 'content_removal', reason: 'Spam link confirmed.' }, MODERATOR)).status, 409, 'must be under review');
  assert.equal((await post(`/moderation/cases/${id}/transition`, { to: 'triaged' }, MODERATOR)).status, 200);
  assert.equal((await post(`/moderation/cases/${id}/transition`, { to: 'under_review' }, MODERATOR)).status, 200);
  assert.equal((await post(`/moderation/cases/${id}/action`, { action: 'content_removal', reason: 'short' }, MODERATOR)).status, 400);
  assert.equal((await post(`/moderation/cases/${id}/action`, { action: 'child_safety_escalation', reason: 'Not escalated yet here.' }, MODERATOR)).status, 409);
  const removed = await post(`/moderation/cases/${id}/action`, { action: 'content_removal', reason: 'Spam link confirmed.' }, MODERATOR);
  assert.equal(removed.status, 200);
  assert.equal(removed.json.case.state, 'actioned');
  assert.equal(removed.json.case.actions[0].by, 'kim');
  assert.ok(removed.json.case.audit.some((entry: Json) => entry.actor === 'moderator:kim' && entry.action === 'under_review->actioned'));

  await report({ targetType: 'user', targetId: 'user-bo', targetOwnerUserId: 'user-bo', reason: 'impersonation' });
  const account = await caseFor('user-bo');
  await post(`/moderation/cases/${account.id}/transition`, { to: 'triaged' }, MODERATOR);
  await post(`/moderation/cases/${account.id}/transition`, { to: 'under_review' }, MODERATOR);
  assert.equal((await post(`/moderation/cases/${account.id}/action`, { action: 'content_removal', reason: 'Accounts cannot be removed.' }, MODERATOR)).status, 400);
  assert.equal((await post(`/moderation/cases/${account.id}/action`, { action: 'temporary_suspension', reason: 'Impersonating a brand.', days: 400 }, MODERATOR)).status, 400);
  assert.equal((await post(`/moderation/cases/${account.id}/action`, { action: 'temporary_suspension', reason: 'Impersonating a brand.', days: 7 }, MODERATOR)).status, 200);
});

test('enforcement lists actions in force without reasons or reporters', async () => {
  const { json } = await get('/moderation/enforcement');
  assert.ok(json.content.some((item: Json) => item.targetId === 'post-act'));
  assert.ok(json.accounts.some((item: Json) => item.userId === 'user-bo' && item.action === 'temporary_suspension' && item.until));
  const text = JSON.stringify(json);
  assert.ok(!text.includes('user-ada') && !text.includes('Spam link') && !text.includes('kim'));
});

test('an appeal reopens the case and reverses its actions', async () => {
  const { id } = (await cases('?state=actioned')).find((item) => item.targetId === 'post-act')!;
  assert.equal((await post(`/moderation/cases/${id}/reverse`, { reason: 'Appeal upheld.' }, MODERATOR)).status, 409, 'reopen first');
  assert.equal((await post(`/moderation/cases/${id}/transition`, { to: 'under_review', note: 'Owner appealed.' }, MODERATOR)).status, 200);
  assert.equal((await post(`/moderation/cases/${id}/reverse`, { reason: 'Link was a real brand giveaway.' }, MODERATOR)).status, 200);
  assert.ok(!(await get('/moderation/enforcement')).json.content.some((item: Json) => item.targetId === 'post-act'));
  assert.equal((await post(`/moderation/cases/${id}/transition`, { to: 'closed' }, MODERATOR)).status, 400, 'closing without action needs a reason');
  assert.equal((await post(`/moderation/cases/${id}/transition`, { to: 'closed', note: 'Appeal upheld; content restored.' }, MODERATOR)).status, 200);
});

test('invalid transitions are refused', async () => {
  await report({ targetId: 'post-skip' });
  const { id } = await caseFor('post-skip');
  assert.equal((await post(`/moderation/cases/${id}/transition`, { to: 'closed', note: 'Skipping triage entirely.' }, MODERATOR)).status, 409);
  assert.equal((await post(`/moderation/cases/${id}/transition`, { to: 'actioned' }, MODERATOR)).status, 400);
});

test('reports are rate limited per sender', async () => {
  const limited = new ModerationService({ ...DEFAULT_MODERATION_POLICY, maxReportsPerHour: 2 }, clock);
  const input = (n: number) => ({ clientId: `r${n}`, reporterUserId: 'user-ada', targetType: 'post', targetId: `p${n}`, targetOwnerUserId: 'user-bo', reason: 'other' });
  limited.submit(input(1), 'ip');
  limited.submit(input(2), 'ip');
  assert.throws(() => limited.submit(input(3), 'ip'), { code: 'too_many_reports' });
  assert.doesNotThrow(() => limited.submit(input(1), 'ip'), 'a retried report is not counted again');
  limited.submit(input(4), 'other-ip');
});

test('closed cases are deleted after the retention period, except child safety', () => {
  const store = new ModerationService(DEFAULT_MODERATION_POLICY, clock);
  const close = (targetId: string, reason: string) => {
    store.submit({ clientId: targetId, reporterUserId: 'user-ada', targetType: 'post', targetId, targetOwnerUserId: 'user-bo', reason });
    const item = store.queue().find((open) => open.targetId === targetId)!;
    if (item.state === 'received') store.transition(item.id, 'kim', 'triaged', undefined);
    if (item.state === 'escalated') store.transition(item.id, 'kim', 'closed', 'Reviewed; no referral needed.');
    else store.transition(item.id, 'kim', 'closed', 'Reviewed; no breach found.');
  };
  close('p-spam', 'spam_scam');
  close('p-child', 'child_safety');
  advance(364 * 86_400_000);
  assert.equal(store.purgeExpired(), 0);
  advance(2 * 86_400_000);
  assert.equal(store.purgeExpired(), 1);
  assert.deepEqual(store.queue('closed').map((item) => item.targetId), ['p-child']);
});

test('urgent reports are escalated and emailed; child-safety content is held until a moderator decides', async () => {
  const email = new MemoryEmailSender();
  const urgent = new ModerationService({ ...DEFAULT_MODERATION_POLICY, maxReportsPerHour: 1000 }, clock, { email, to: 'reports@atinuda.io' });
  const file = (n: number, overrides: Record<string, unknown>) => urgent.submit({ clientId: `u${n}`, reporterUserId: 'user-ada', targetType: 'post', targetOwnerUserId: 'user-bo', details: 'Private note from the reporter', evidence: { text: 'Evidence text' }, ...overrides });
  const settle = () => new Promise((resolve) => setImmediate(resolve));

  file(1, { targetId: 'post-cs', reason: 'child_safety' });
  file(2, { targetId: 'post-cs', reason: 'child_safety', reporterUserId: 'user-cy' });
  await settle();
  const held = urgent.queue().find((item) => item.targetId === 'post-cs')!;
  assert.equal(held.state, 'escalated');
  assert.equal(held.hold?.reason, 'child_safety');
  assert.deepEqual(urgent.enforcement().content, [{ targetType: 'post', targetId: 'post-cs', status: 'held' }]);
  assert.equal(email.sent.length, 1, 'one alert per case, not per report');
  const alert = email.sent[0];
  assert.equal(alert.to, 'reports@atinuda.io');
  assert.match(alert.subject, /^\[Urgent report\] Child safety: case /);
  assert.match(alert.text, /content hidden until a moderator decides/);
  assert.ok(!/user-ada|Private note|Evidence text/.test(alert.text), 'no reporter or evidence in email');
  assert.ok(held.audit.some((entry) => entry.action === 'alert_sent'));

  file(3, { targetId: 'post-threat', reason: 'threats' });
  file(4, { targetType: 'user', targetId: 'user-bo', reason: 'child_safety' });
  await settle();
  const threat = urgent.queue().find((item) => item.targetId === 'post-threat')!;
  const account = urgent.queue().find((item) => item.targetId === 'user-bo')!;
  assert.equal(threat.state, 'escalated');
  assert.equal(threat.hold, undefined, 'threats are escalated, not hidden');
  assert.equal(account.hold, undefined, 'accounts are never restricted automatically');
  assert.equal(email.sent.length, 3);

  urgent.transition(held.id, 'kim', 'closed', 'Reviewed: a family beach photo, no breach.');
  assert.deepEqual(urgent.enforcement().content, [], 'closing the case releases the hold');
  assert.ok(held.audit.some((entry) => entry.action === 'hold_released'));

  file(5, { targetId: 'post-cs2', reason: 'child_safety' });
  const second = urgent.queue().find((item) => item.targetId === 'post-cs2')!;
  urgent.act(second.id, 'kim', { action: 'content_removal', reason: 'Confirmed breach; reported.' });
  assert.deepEqual(urgent.enforcement().content, [{ targetType: 'post', targetId: 'post-cs2', status: 'removed' }], 'the decision replaces the hold');
});

test('a failed alert email is recorded and never loses the report', async () => {
  const failing: { send: () => Promise<void> } = { send: async () => { throw new Error('SMTP down'); } };
  const service = new ModerationService(DEFAULT_MODERATION_POLICY, clock, { email: failing, to: 'reports@atinuda.io' });
  const receipt = service.submit({ clientId: 'f1', reporterUserId: 'user-ada', targetType: 'post', targetId: 'post-f', targetOwnerUserId: 'user-bo', reason: 'threats' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(receipt.status, 'received');
  const item = service.queue()[0];
  assert.ok(item.audit.some((entry) => entry.action === 'alert_failed' && entry.detail === 'SMTP down'));
  assert.equal(item.alertedAt, undefined, 'can be alerted again');
  failing.send = async () => {};
  assert.equal(await service.retryAlerts(), 1);
  assert.ok(item.alertedAt && item.audit.some((entry) => entry.action === 'alert_sent'));
  assert.equal(await service.retryAlerts(), 0, 'not sent twice');
});

test('the atinuda.io staff page moderates for a named staff member with the service token', async () => {
  await report({ targetId: 'post-svc', reason: 'harassment' });
  const send = (path: string, body: unknown, acting?: string) => fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SERVICE}`, ...(acting ? { 'X-Acting-Moderator': acting } : {}) }, body: JSON.stringify(body) });
  const list = await fetch(`${base}/moderation/cases`, { headers: { Authorization: `Bearer ${SERVICE}`, 'X-Acting-Moderator': 'tcorbette' } });
  assert.equal(list.status, 200);
  const item = ((await list.json()) as Json).cases.find((entry: Json) => entry.targetId === 'post-svc');

  const anonymous = await send(`/moderation/cases/${item.id}/transition`, { to: 'triaged' });
  assert.equal(anonymous.status, 400, 'the service must name the person');
  assert.equal(((await anonymous.json()) as Json).error.code, 'acting_staff_required');
  assert.equal((await send(`/moderation/cases/${item.id}/transition`, { to: 'triaged' }, 'not valid!')).status, 400);

  const moved = await send(`/moderation/cases/${item.id}/transition`, { to: 'triaged' }, 'tcorbette');
  assert.equal(moved.status, 200);
  assert.equal(((await moved.json()) as Json).case.audit.at(-1).actor, 'moderator:atinuda.io/tcorbette');
  assert.equal((await fetch(`${base}/moderation/cases`, { headers: { Authorization: 'Bearer wrong-token-0123456789' } })).status, 401);
});
