import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

import { createApiServer } from '../src/server.ts';
import { MemoryEmailSender } from '../src/verification/email.ts';
import { parseReviewerTokens } from '../src/verification/routes.ts';
import { addBusinessDays, DEFAULT_POLICY, VerificationService } from '../src/verification/service.ts';

let now = new Date('2026-10-03T12:00:00Z');
const clock = () => now;
const advance = (ms: number) => { now = new Date(now.getTime() + ms); };
const email = new MemoryEmailSender();
const service = new VerificationService(email, DEFAULT_POLICY, clock, { to: 'verify@atinuda.io', reviewUrl: 'https://atinuda.io/fitcheck/verification' });
const REVIEWER = 'reviewer-token-0123456789';
const SERVICE = 'atinuda-service-token-0123456789';
const server = createApiServer({ verification: { service, reviewers: parseReviewerTokens(`alex:${REVIEWER},short:abc`), reviewerServices: parseReviewerTokens(`atinuda.io:${SERVICE}`), now: clock } });
let base = '';

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((resolve) => server.close(() => resolve())));

const post = (path: string, body: unknown, token?: string) => fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
const get = (path: string, token?: string) => fetch(`${base}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
const lastCode = () => email.sent.at(-1)!.text.match(/\b(\d{6})\b/)![1];

async function apply(body: Record<string, unknown>) {
  const response = await post('/verification/applications', body);
  return { response, json: await response.json() as { application: Record<string, unknown>; applicantToken: string } };
}

test('matching work email: code is emailed, confirming approves', async () => {
  const { response, json } = await apply({ role: 'brand', organizationId: 'brand-koio', website: 'https://koio.com', workEmail: 'Jane@koio.com' });
  assert.equal(response.status, 201);
  assert.equal(json.application.status, 'awaiting_code');
  assert.equal(json.application.workEmail, 'j•••@koio.com', 'email is masked in applicant views');
  assert.equal(email.sent.at(-1)!.to, 'jane@koio.com');
  assert.ok(!JSON.stringify(json.application).includes('hash'), 'no secrets returned');

  const id = json.application.id as string;
  const wrong = await post(`/verification/applications/${id}/code`, { code: '000000' === lastCode() ? '111111' : '000000' }, json.applicantToken);
  assert.equal(wrong.status, 400);
  assert.match((await wrong.json() as { error: { message: string } }).error.message, /4 tries left/);

  const right = await post(`/verification/applications/${id}/code`, { code: lastCode() }, json.applicantToken);
  assert.equal(right.status, 200);
  assert.equal((await right.json() as { application: { status: string } }).application.status, 'approved');
});

test('applicant token is required and private', async () => {
  const { json } = await apply({ role: 'brand', organizationId: 'brand-koio', website: 'koio.com', workEmail: 'sam@koio.com' });
  const id = json.application.id as string;
  assert.equal((await get(`/verification/applications/${id}`)).status, 404);
  assert.equal((await get(`/verification/applications/${id}`, 'not-the-token')).status, 404);
  assert.equal((await get(`/verification/applications/${id}`, json.applicantToken)).status, 200);
});

test('codes expire, resends are rate limited, and too many wrong codes move to review', async () => {
  const { json } = await apply({ role: 'retailer', proposedName: 'Corner Thread', website: 'cornerthread.ca', workEmail: 'owner@cornerthread.ca' });
  const id = json.application.id as string;
  const token = json.applicantToken;

  const tooSoon = await post(`/verification/applications/${id}/resend`, {}, token);
  assert.equal(tooSoon.status, 429);
  assert.ok(Number(tooSoon.headers.get('retry-after')) > 0);

  advance(16 * 60_000);
  assert.equal((await post(`/verification/applications/${id}/code`, { code: lastCode() }, token)).status, 410, 'expired');
  assert.equal((await post(`/verification/applications/${id}/resend`, {}, token)).status, 200);

  const code = lastCode();
  const bad = code === '999999' ? '888888' : '999999';
  for (let i = 0; i < 4; i += 1) assert.equal((await post(`/verification/applications/${id}/code`, { code: bad }, token)).status, 400);
  const locked = await post(`/verification/applications/${id}/code`, { code: bad }, token);
  assert.equal(locked.status, 423);
  const view = await (await get(`/verification/applications/${id}`, token)).json() as { application: { status: string; reason: string } };
  assert.equal(view.application.status, 'pending_review');
  assert.match(view.application.reason, /Too many incorrect codes/);
  assert.equal((await post(`/verification/applications/${id}/code`, { code }, token)).status, 409, 'old code no longer works');
});

test('server re-checks the rules: personal email and stylists go to manual review', async () => {
  const brand = await apply({ role: 'brand', organizationId: 'brand-koio', website: 'koio.com', workEmail: 'jane@gmail.com' });
  assert.equal(brand.json.application.status, 'pending_review');
  const stylist = await apply({ role: 'stylist', website: 'jane.style', workEmail: 'jane@jane.style', evidenceLinks: ['instagram.com/jane'] });
  assert.equal(stylist.json.application.status, 'pending_review', 'stylists never get an email code');
  assert.equal((await apply({ role: 'admin' })).response.status, 400);
  assert.equal((await apply({ role: 'brand', website: 'koio.com' })).response.status, 400, 'organization required');
  assert.equal((await apply({ role: 'maker', evidenceLinks: ['not a link'] })).response.status, 400);
  const bad = await fetch(`${base}/verification/applications`, { method: 'POST', body: '{nope' });
  assert.equal(bad.status, 400);
  const huge = await post('/verification/applications', { role: 'maker', note: 'x'.repeat(20_000) });
  assert.equal(huge.status, 413);
});

test('review queue requires a reviewer token, flags overdue items, and audits decisions', async () => {
  assert.equal((await get('/review/applications')).status, 401);
  assert.equal((await get('/review/applications', 'abc')).status, 401, 'short tokens are ignored');
  const { json } = await apply({ role: 'maker', website: 'cobbler.co', evidenceLinks: ['cobbler.co/work'] });
  const id = json.application.id as string;

  let queue = await (await get('/review/applications', REVIEWER)).json() as { applications: { id: string; overdue: boolean; dueAt: string; applicantTokenHash?: string; code?: unknown }[] };
  const item = queue.applications.find((entry) => entry.id === id)!;
  assert.ok(item && !item.overdue && item.dueAt);
  assert.ok(!('applicantTokenHash' in item) && !('code' in item), 'reviewers never see secrets');
  // Submitted on Saturday 2026-10-03, so 2 business days runs to Tuesday.
  assert.ok(item.dueAt.startsWith('2026-10-06T'), `due ${item.dueAt}`);
  advance(48 * 3_600_000);
  queue = await (await get('/review/applications', REVIEWER)).json() as typeof queue;
  assert.ok(!queue.applications.find((entry) => entry.id === id)!.overdue, 'Monday is not overdue');
  advance(25 * 3_600_000);
  queue = await (await get('/review/applications', REVIEWER)).json() as typeof queue;
  assert.ok(queue.applications.find((entry) => entry.id === id)!.overdue);

  assert.equal((await post(`/review/applications/${id}/decision`, { outcome: 'rejected', reason: 'no' }, REVIEWER)).status, 400, 'rejections need a useful reason');
  const decided = await post(`/review/applications/${id}/decision`, { outcome: 'rejected', reason: 'Please add a link that shows your own maker name.' }, REVIEWER);
  const body = await decided.json() as { application: { status: string; decision: { by: string }; audit: { actor: string; action: string }[] } };
  assert.equal(body.application.status, 'rejected');
  assert.equal(body.application.decision.by, 'alex');
  assert.deepEqual(body.application.audit.map((entry) => `${entry.actor}:${entry.action}`), ['applicant:created', 'system:review_alert_sent', 'reviewer:alex:rejected']);
  assert.equal((await post(`/review/applications/${id}/decision`, { outcome: 'approved' }, REVIEWER)).status, 409);

  const applicantView = await (await get(`/verification/applications/${id}`, json.applicantToken)).json() as { application: { status: string; reason: string } };
  assert.equal(applicantView.application.reason, 'Please add a link that shows your own maker name.', 'applicant sees the actionable reason');
});

test('SMTP config defaults to Hostinger and needs credentials', async () => {
  const { smtpConfigFromEnv } = await import('../src/verification/email.ts');
  assert.equal(smtpConfigFromEnv({}), undefined);
  assert.deepEqual(smtpConfigFromEnv({ SMTP_USER: 'verify@wearence.com', SMTP_PASS: 'secret' }), { host: 'smtp.hostinger.com', port: 465, secure: true, user: 'verify@wearence.com', pass: 'secret', from: 'verify@wearence.com' });
  const starttls = smtpConfigFromEnv({ SMTP_USER: 'verify@wearence.com', SMTP_PASS: 'secret', SMTP_PORT: '587', EMAIL_FROM: 'Wearence <verify@wearence.com>' });
  assert.equal(starttls?.secure, false, 'port 587 uses STARTTLS');
  assert.equal(starttls?.from, 'Wearence <verify@wearence.com>');
});

test('SMTP sender passes the message and sender to the transport', async () => {
  const { SmtpEmailSender } = await import('../src/verification/email.ts');
  const sent: unknown[] = [];
  const sender = new SmtpEmailSender({ sendMail: async (mail) => { sent.push(mail); } }, 'Wearence <verify@wearence.com>');
  await sender.send({ to: 'jane@koio.com', subject: 'Your verification code', text: 'Your code is 123456.' });
  assert.deepEqual(sent, [{ from: 'Wearence <verify@wearence.com>', to: 'jane@koio.com', subject: 'Your verification code', text: 'Your code is 123456.' }]);
});

test('a failed email does not create a half-made application', async () => {
  const failing = new VerificationService({ send: async () => { throw new Error('SMTP down'); } }, DEFAULT_POLICY, clock);
  await assert.rejects(failing.create({ role: 'brand', organizationId: 'brand-koio', website: 'koio.com', workEmail: 'jane@koio.com' }), /SMTP down/);
  assert.equal(failing.queue('awaiting_code').length, 0);
});

test('review due times skip weekends', () => {
  assert.equal(addBusinessDays(new Date('2026-10-02T15:00:00Z'), 2).toISOString(), '2026-10-06T15:00:00.000Z', 'Friday → Tuesday');
  assert.equal(addBusinessDays(new Date('2026-10-05T09:00:00Z'), 2).toISOString(), '2026-10-07T09:00:00.000Z', 'Monday → Wednesday');
  assert.equal(addBusinessDays(new Date('2026-10-04T09:00:00Z'), 1).toISOString(), '2026-10-05T09:00:00.000Z', 'Sunday → Monday');
});

test('applications that need a person are emailed to the review team', async () => {
  const before = email.sent.length;
  const { json } = await apply({ role: 'retailer', proposedName: 'Corner Thread', website: 'cornerthread.ca', workEmail: 'owner@gmail.com' });
  await new Promise((resolve) => setImmediate(resolve));
  const alerts = email.sent.slice(before).filter((message) => message.to === 'verify@atinuda.io');
  assert.equal(alerts.length, 1);
  assert.match(alerts[0].subject, /^\[FitCheck\] retailer verification to review$/);
  assert.match(alerts[0].text, /Corner Thread \(new, not in the catalog\)/);
  assert.match(alerts[0].text, /https:\/\/atinuda\.io\/fitcheck\/verification/);
  assert.ok(!alerts[0].text.includes('owner@gmail.com'), "the applicant's email is not sent");
  const detail = await (await get(`/review/applications/${json.application.id}`, REVIEWER)).json() as { application: { audit: { action: string }[] } };
  assert.ok(detail.application.audit.some((entry) => entry.action === 'review_alert_sent'));

  const codeBefore = email.sent.filter((message) => message.to === 'verify@atinuda.io').length;
  await apply({ role: 'brand', organizationId: 'brand-koio', website: 'koio.com', workEmail: 'kim@koio.com' });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(email.sent.filter((message) => message.to === 'verify@atinuda.io').length, codeBefore, 'email-code applications need no reviewer');
});

test('a reviewer service acts for a named staff member', async () => {
  const { json } = await apply({ role: 'stylist', website: 'jane.style', evidenceLinks: ['jane.style/work'] });
  const id = json.application.id as string;
  const asService = (path: string, body?: unknown, acting?: string) => fetch(`${base}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${SERVICE}`, ...(acting ? { 'X-Acting-Reviewer': acting } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  assert.equal((await asService('/review/applications')).status, 400, 'must name the staff member');
  assert.equal((await asService('/review/applications', undefined, 'bad name!')).status, 400);
  assert.equal((await asService('/review/applications', undefined, 'tcorbette')).status, 200);
  const decided = await asService(`/review/applications/${id}/decision`, { outcome: 'approved' }, 'tcorbette');
  const body = await decided.json() as { application: { decision: { by: string }; audit: { actor: string }[] } };
  assert.equal(body.application.decision.by, 'atinuda.io/tcorbette');
  assert.ok(body.application.audit.some((entry) => entry.actor === 'reviewer:atinuda.io/tcorbette'));
  assert.equal((await fetch(`${base}/review/applications`, { headers: { Authorization: 'Bearer atinuda-service-token-wrong-99', 'X-Acting-Reviewer': 'tcorbette' } })).status, 401);
});
