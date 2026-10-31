import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';

import { AccountService } from '../src/accounts/service.ts';
import { IntelligenceOutbox } from '../src/intelligence/service.ts';
import { createApiServer } from '../src/server.ts';
import { MemoryEmailSender } from '../src/verification/email.ts';

let now = new Date('2026-10-31T12:00:00Z');
const clock = () => now;
let email = new MemoryEmailSender();
let accounts = new AccountService(email, clock);
let outbox = new IntelligenceOutbox(undefined, { now: clock });
let base = '';
const api = createApiServer({ accounts: { get service() { return accounts; }, now: clock }, get intelligence() { return outbox; } });

before(async () => {
  await new Promise<void>((resolve) => api.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(api.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((resolve) => api.close(() => resolve())));
beforeEach(() => {
  now = new Date('2026-10-31T12:00:00Z');
  email = new MemoryEmailSender();
  accounts = new AccountService(email, clock);
  outbox = new IntelligenceOutbox(undefined, { now: clock });
});

const call = async (path: string, method = 'GET', auth?: string, body?: unknown) => {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() as Record<string, any> };
};
const lastCode = () => email.sent.at(-1)!.text.match(/\b(\d{6})\b/)![1];
const password = 'violet lamp harbour';

async function signedUp(birthDate = '1990-04-02') {
  const address = `person-${birthDate.replace(/-/g, '')}@example.test`;
  await call('/accounts', 'POST', undefined, { email: address, password, birthDate, countryCode: 'US', displayName: 'Person' });
  return (await call('/accounts/confirm', 'POST', undefined, { email: address, code: lastCode(), deviceName: 'Test' })).body;
}

function event(id = 'evt:wearence:test:1') {
  return {
    eventId: id,
    eventName: 'flow.completed',
    occurredAt: now.toISOString(),
    flowId: 'flow:wearence:outfit:test-1',
    entityRef: 'outfit:test-1',
    properties: { stepCount: 4, garmentCount: 2, email: 'discard-this-field' },
  };
}

test('events require a signed-in adult with explicit analytics opt-in', async () => {
  assert.equal((await call('/intelligence/events', 'POST', undefined, event())).status, 401);
  const signed = await signedUp();
  const auth = signed.tokens.accessToken;
  const noConsent = await call('/intelligence/events', 'POST', auth, event());
  assert.equal(noConsent.status, 403);
  assert.equal(noConsent.body.error.code, 'analytics_consent_required');
  const consent = await call('/accounts/me', 'PATCH', auth, { analyticsOptIn: true });
  assert.equal(consent.status, 200);
  assert.equal(consent.body.account.analyticsOptIn, true);
  assert.equal((await call('/intelligence/events', 'POST', auth, event())).status, 202);
  assert.equal(outbox.pending, 1);
  const duplicate = await call('/intelligence/events', 'POST', auth, event());
  assert.equal(duplicate.status, 200);
  assert.equal(duplicate.body.duplicate, true);
  assert.equal(outbox.pending, 1);
});

test('teen accounts cannot enable or submit cross-product analytics', async () => {
  const signed = await signedUp('2011-01-01');
  const auth = signed.tokens.accessToken;
  const consent = await call('/accounts/me', 'PATCH', auth, { analyticsOptIn: true });
  assert.equal(consent.status, 403);
  assert.equal(consent.body.error.code, 'analytics_not_available');
  const submitted = await call('/intelligence/events', 'POST', auth, event('evt:wearence:teen:1'));
  assert.equal(submitted.status, 403);
  assert.equal(submitted.body.error.code, 'analytics_not_available');
});

test('outbox strips unapproved properties, retries failures and authenticates upstream server-to-server', async () => {
  const received: Array<{ auth?: string; body: Record<string, any> }> = [];
  let upstreamStatus = 503;
  const upstream = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    received.push({ auth: request.headers.authorization, body: JSON.parse(Buffer.concat(chunks).toString('utf8')) });
    response.writeHead(upstreamStatus, { 'Content-Type': 'application/json' });
    response.end('{}');
  });
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  const endpoint = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}/events`;
  try {
    const signed = await signedUp();
    const auth = signed.tokens.accessToken;
    await call('/accounts/me', 'PATCH', auth, { analyticsOptIn: true });
    outbox = new IntelligenceOutbox(undefined, { endpoint, token: 'unit-test-value', now: clock });
    await call('/intelligence/events', 'POST', auth, event('evt:wearence:retry:1'));
    const failed = await outbox.deliverDue();
    assert.deepEqual(failed, { delivered: 0, failed: 1, disabled: false });
    assert.equal(outbox.pending, 1);
    assert.equal(received[0].auth, 'Bearer unit-test-value');
    assert.equal(received[0].body.actorRef.startsWith('member:acct_'), true);
    assert.equal(received[0].body.organizationId, 'org:wearence');
    assert.equal('email' in received[0].body.properties, false);
    upstreamStatus = 202;
    now = new Date(now.getTime() + 20_000);
    const delivered = await outbox.deliverDue();
    assert.deepEqual(delivered, { delivered: 1, failed: 0, disabled: false });
    assert.equal(outbox.pending, 0);
  } finally {
    await new Promise<void>((resolve) => upstream.close(() => resolve()));
  }
});


test('queued events are dropped if analytics consent is revoked before delivery', async () => {
  let received = 0;
  const upstream = createServer(async (_request, response) => {
    received += 1;
    response.writeHead(202, { 'Content-Type': 'application/json' });
    response.end('{}');
  });
  await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  const endpoint = `http://127.0.0.1:${(upstream.address() as AddressInfo).port}/events`;
  try {
    const signed = await signedUp();
    const auth = signed.tokens.accessToken;
    const accountId = signed.account.id;
    await call('/accounts/me', 'PATCH', auth, { analyticsOptIn: true });
    outbox = new IntelligenceOutbox(undefined, {
      endpoint,
      token: 'unit-test-value',
      now: clock,
      canDeliverActor: (candidate) => accounts.allowsAnalytics(candidate),
    });
    assert.equal((await call('/intelligence/events', 'POST', auth, event('evt:wearence:revoked:1'))).status, 202);
    assert.equal(outbox.pending, 1);
    assert.equal(accounts.allowsAnalytics(accountId), true);

    await call('/accounts/me', 'PATCH', auth, { analyticsOptIn: false });
    assert.equal(accounts.allowsAnalytics(accountId), false);

    const result = await outbox.deliverDue();
    assert.deepEqual(result, { delivered: 0, failed: 0, disabled: false });
    assert.equal(outbox.pending, 0);
    assert.equal(received, 0);
  } finally {
    await new Promise<void>((resolve) => upstream.close(() => resolve()));
  }
});
