import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, beforeEach, test } from 'node:test';

import { hashPassword, passwordProblem, verifyPassword } from '../src/accounts/passwords.ts';
import { ACCOUNT_POLICY, AccountService } from '../src/accounts/service.ts';
import { createApiServer } from '../src/server.ts';
import { MemoryEmailSender } from '../src/verification/email.ts';

let now = new Date('2026-10-10T12:00:00Z');
const clock = () => now;
let email = new MemoryEmailSender();
let service = new AccountService(email, clock);
let base = '';
const server = createApiServer({ accounts: { get service() { return service; }, now: clock } });

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((resolve) => server.close(() => resolve())));
beforeEach(() => {
  now = new Date('2026-10-10T12:00:00Z');
  email = new MemoryEmailSender();
  service = new AccountService(email, clock);
});

const call = async (path: string, method = 'GET', token?: string, body?: unknown) => {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() as Record<string, any> };
};

const later = (seconds: number) => { now = new Date(now.getTime() + seconds * 1000); };
const lastCode = () => email.sent.at(-1)!.text.match(/\b(\d{6})\b/)![1];
const PASSWORD = 'violet lamp harbour';
const SIGN_UP = { email: 'Sam@Example.com ', password: PASSWORD, birthDate: '1990-04-02', countryCode: 'US', phone: '+1 (555) 123-4567', displayName: 'Sam' };

async function signedUp() {
  await call('/accounts', 'POST', undefined, SIGN_UP);
  const confirmed = await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code: lastCode(), deviceName: 'Sam’s phone' });
  assert.equal(confirmed.status, 200);
  return confirmed.body as { tokens: { accessToken: string; refreshToken: string; sessionId: string }; account: Record<string, any> };
}

test('passwords: length, common and email-based ones are refused; hashes verify', async () => {
  assert.match(passwordProblem('short')!, /12 characters/);
  assert.match(passwordProblem('password1234')!, /too easy/);
  assert.match(passwordProblem('aaaaaaaaaaaaaa')!, /too easy/);
  assert.match(passwordProblem('samantha-wardrobe', 'samantha@example.com')!, /email/);
  assert.equal(passwordProblem(PASSWORD, 'sam@example.com'), undefined);
  const hash = await hashPassword(PASSWORD);
  assert.match(hash, /^scrypt\$16384\$8\$1\$/);
  assert.ok(!hash.includes(PASSWORD));
  assert.equal(await verifyPassword(PASSWORD, hash), true);
  assert.equal(await verifyPassword('violet lamp harbor', hash), false);
});

test('sign up: a code is emailed, confirming it starts a session; nothing private is returned', async () => {
  const created = await call('/accounts', 'POST', undefined, SIGN_UP);
  assert.equal(created.status, 202);
  assert.deepEqual(created.body, { status: 'code_sent' });
  assert.equal(email.sent[0].to, 'sam@example.com');
  assert.match(email.sent[0].subject, /Confirm/);

  const wrong = await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code: '000000' === lastCode() ? '111111' : '000000' });
  assert.equal(wrong.body.error.code, 'invalid_code');

  const confirmed = await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code: lastCode() });
  assert.equal(confirmed.status, 200);
  const { tokens, account } = confirmed.body;
  assert.ok(tokens.accessToken && tokens.refreshToken);
  assert.equal(account.email, 'sam@example.com');
  assert.equal(account.emailVerified, true);
  assert.equal(account.ageBand, 'adult');
  assert.equal(account.phone, '+15•••••••67');
  const text = JSON.stringify(account);
  assert.equal(account.birthDate, '1990-04-02');
  for (const secret of ['passwordHash', 'accessHash', 'refreshHash', '5551234567', 'code']) assert.ok(!text.includes(secret), secret);

  const me = await call('/accounts/me', 'GET', tokens.accessToken);
  assert.equal(me.status, 200);
  assert.equal(me.body.account.displayName, 'Sam');
  assert.equal(me.body.account.devices.length, 1);
  assert.equal(me.body.account.devices[0].current, true);
});

test('sign up does not reveal whether an email already has an account', async () => {
  await signedUp();
  const before = email.sent.length;
  const again = await call('/accounts', 'POST', undefined, { ...SIGN_UP, password: 'another long passphrase' });
  assert.equal(again.status, 202);
  assert.deepEqual(again.body, { status: 'code_sent' });
  assert.equal(email.sent.length, before + 1);
  assert.match(email.sent.at(-1)!.subject, /tried to create/);
  assert.ok(!/\d{6}/.test(email.sent.at(-1)!.text));
  // The original password still works.
  assert.equal((await call('/sessions', 'POST', undefined, { email: 'sam@example.com', password: PASSWORD })).status, 202);
});

test('under the minimum age nothing is stored; teens can sign up', async () => {
  const child = await call('/accounts', 'POST', undefined, { ...SIGN_UP, birthDate: '2016-01-01' });
  assert.equal(child.status, 403);
  assert.equal(child.body.error.code, 'under_minimum');
  assert.equal(email.sent.length, 0);
  // 14 in Germany is under its minimum of 16.
  assert.equal((await call('/accounts', 'POST', undefined, { ...SIGN_UP, birthDate: '2012-01-01', countryCode: 'DE' })).status, 403);

  await call('/accounts', 'POST', undefined, { ...SIGN_UP, birthDate: '2011-01-01' });
  const teen = await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code: lastCode() });
  assert.equal(teen.body.account.ageBand, 'teen');
});

test('sign-up input is checked', async () => {
  assert.equal((await call('/accounts', 'POST', undefined, { ...SIGN_UP, email: 'nope' })).body.error.code, 'invalid_email');
  assert.equal((await call('/accounts', 'POST', undefined, { ...SIGN_UP, password: 'short' })).body.error.code, 'weak_password');
  assert.equal((await call('/accounts', 'POST', undefined, { ...SIGN_UP, birthDate: 'soon' })).body.error.code, 'invalid_birth_date');
  assert.equal((await call('/accounts', 'POST', undefined, { ...SIGN_UP, phone: '555' })).body.error.code, 'invalid_phone');
});

test('codes: resend cooldown, hourly limit, expiry and attempt limit', async () => {
  await call('/accounts', 'POST', undefined, SIGN_UP);
  const soon = await call('/accounts/resend-code', 'POST', undefined, { email: 'sam@example.com' });
  assert.equal(soon.status, 429);
  assert.equal(soon.body.error.code, 'resend_too_soon');
  for (let i = 0; i < ACCOUNT_POLICY.maxCodesPerHour - 1; i += 1) {
    later(61);
    assert.equal((await call('/accounts/resend-code', 'POST', undefined, { email: 'sam@example.com' })).status, 202);
  }
  later(61);
  assert.equal((await call('/accounts/resend-code', 'POST', undefined, { email: 'sam@example.com' })).body.error.code, 'too_many_codes');
  // Unknown emails get the same answer as known ones.
  assert.deepEqual((await call('/accounts/resend-code', 'POST', undefined, { email: 'nobody@example.com' })).body, { status: 'code_sent' });

  later(ACCOUNT_POLICY.codeTtlMinutes * 60 + 1);
  assert.equal((await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code: lastCode() })).body.error.code, 'code_expired');

  later(3600);
  await call('/accounts/resend-code', 'POST', undefined, { email: 'sam@example.com' });
  const code = lastCode();
  for (let i = 0; i < ACCOUNT_POLICY.maxCodeAttempts; i += 1) await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code: code === '000000' ? '111111' : '000000' });
  assert.equal((await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code })).body.error.code, 'too_many_attempts');
});

test('sign in on a new device: password, then an emailed code', async () => {
  await signedUp();
  later(120);
  const wrong = await call('/sessions', 'POST', undefined, { email: 'sam@example.com', password: 'not the password at all' });
  assert.equal(wrong.status, 401);
  const unknown = await call('/sessions', 'POST', undefined, { email: 'nobody@example.com', password: PASSWORD });
  assert.deepEqual(unknown.body, wrong.body);

  assert.equal((await call('/sessions', 'POST', undefined, { email: 'SAM@example.com', password: PASSWORD })).status, 202);
  assert.match(email.sent.at(-1)!.subject, /sign-in code/);
  const signedIn = await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code: lastCode(), deviceName: 'Tablet' });
  assert.equal(signedIn.status, 200);
  assert.deepEqual(signedIn.body.account.devices.map((device: { name: string }) => device.name), ['Sam’s phone', 'Tablet']);
});

test('repeated wrong passwords lock the account for a while', async () => {
  await signedUp();
  for (let i = 0; i < ACCOUNT_POLICY.maxFailedSignIns; i += 1) await call('/sessions', 'POST', undefined, { email: 'sam@example.com', password: 'wrong password guess' });
  const locked = await call('/sessions', 'POST', undefined, { email: 'sam@example.com', password: PASSWORD });
  assert.equal(locked.status, 429);
  assert.equal(locked.body.error.code, 'account_locked');
  later(ACCOUNT_POLICY.lockMinutes * 60 + 1);
  assert.equal((await call('/sessions', 'POST', undefined, { email: 'sam@example.com', password: PASSWORD })).status, 202);
});

test('refresh (device unlock) rotates both tokens; old ones stop working', async () => {
  const { tokens } = await signedUp();
  later(30);
  const refreshed = await call('/sessions/refresh', 'POST', undefined, { refreshToken: tokens.refreshToken });
  assert.equal(refreshed.status, 200);
  assert.notEqual(refreshed.body.tokens.refreshToken, tokens.refreshToken);
  assert.equal(refreshed.body.tokens.sessionId, tokens.sessionId);
  assert.equal((await call('/sessions/refresh', 'POST', undefined, { refreshToken: tokens.refreshToken })).status, 401);
  assert.equal((await call('/accounts/me', 'GET', tokens.accessToken)).status, 401);
  assert.equal((await call('/accounts/me', 'GET', refreshed.body.tokens.accessToken)).status, 200);

  later(ACCOUNT_POLICY.accessTokenMinutes * 60 + 1);
  assert.equal((await call('/accounts/me', 'GET', refreshed.body.tokens.accessToken)).status, 401);
  later(ACCOUNT_POLICY.refreshTokenDays * 86_400);
  assert.equal((await call('/sessions/refresh', 'POST', undefined, { refreshToken: refreshed.body.tokens.refreshToken })).body.error.code, 'session_expired');
});

test('update name and phone', async () => {
  const { tokens } = await signedUp();
  const updated = await call('/accounts/me', 'PATCH', tokens.accessToken, { displayName: '  Sam R ', phone: '' });
  assert.equal(updated.body.account.displayName, 'Sam R');
  assert.equal(updated.body.account.phone, undefined);
  assert.equal((await call('/accounts/me', 'PATCH', tokens.accessToken, { phone: '12' })).body.error.code, 'invalid_phone');
});

test('sign out this device, another device, or everywhere', async () => {
  const phone = (await signedUp()).tokens;
  const sign = async (deviceName: string) => {
    later(61);
    await call('/sessions', 'POST', undefined, { email: 'sam@example.com', password: PASSWORD });
    return (await call('/accounts/confirm', 'POST', undefined, { email: 'sam@example.com', code: lastCode(), deviceName })).body.tokens;
  };
  const tablet = await sign('Tablet');
  const laptop = await sign('Laptop');

  assert.equal((await call(`/sessions/${tablet.sessionId}`, 'DELETE', phone.accessToken)).status, 200);
  assert.equal((await call('/accounts/me', 'GET', tablet.accessToken)).status, 401);
  assert.equal((await call('/sessions/sess_doesnotexist0000', 'DELETE', phone.accessToken)).status, 404);

  assert.equal((await call('/sessions/current', 'DELETE', laptop.accessToken)).status, 200);
  assert.equal((await call('/accounts/me', 'GET', laptop.accessToken)).status, 401);
  assert.equal((await call('/accounts/me', 'GET', phone.accessToken)).status, 200);

  await sign('Laptop again');
  assert.equal((await call('/sessions', 'DELETE', phone.accessToken)).status, 200);
  assert.equal((await call('/accounts/me', 'GET', phone.accessToken)).status, 401);
  assert.equal((await call('/sessions/refresh', 'POST', undefined, { refreshToken: phone.refreshToken })).status, 401);
});

test('signed-in routes need a valid access token', async () => {
  assert.equal((await call('/accounts/me')).status, 401);
  assert.equal((await call('/accounts/me', 'GET', 'made-up-token')).status, 401);
  assert.equal((await call('/sessions', 'DELETE')).status, 401);
});

test('deleting the account needs the password, signs out everywhere and erases it after the grace period', async () => {
  const { tokens } = await signedUp();
  assert.equal((await call('/accounts/me/delete', 'POST', tokens.accessToken, { password: 'wrong password guess' })).status, 403);
  const deleted = await call('/accounts/me/delete', 'POST', tokens.accessToken, { password: PASSWORD });
  assert.equal(deleted.status, 202);
  assert.match(email.sent.at(-1)!.subject, /will be deleted/);
  assert.equal((await call('/accounts/me', 'GET', tokens.accessToken)).status, 401);
  assert.equal((await call('/sessions', 'POST', undefined, { email: 'sam@example.com', password: PASSWORD })).body.error.code, 'account_deleted');

  later((ACCOUNT_POLICY.deletionGraceDays - 1) * 86_400);
  assert.equal(service.purgeDeleted(), 0);
  later(2 * 86_400);
  assert.equal(service.purgeDeleted(), 1);
  // The email is free again.
  assert.equal((await call('/accounts', 'POST', undefined, SIGN_UP)).status, 202);
  assert.match(email.sent.at(-1)!.subject, /Confirm/);
});

test('CORS preflight allows PATCH', async () => {
  const response = await fetch(`${base}/accounts/me`, { method: 'OPTIONS' });
  assert.match(response.headers.get('access-control-allow-methods') ?? '', /PATCH/);
});
