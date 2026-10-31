import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chooseRoles, newAccount, parseAccount, serializeAccount, setBirthDate, TEEN_DEFAULTS } from '../src/features/account/account.ts';
import { DEVICE_STORAGE_KEYS } from '../src/features/device/deviceReset.ts';
import { accountForMember, belongsToSomeoneElse, deviceName, type MemberAccount, needsRefresh, normalisePhone, signUpProblems } from '../src/features/session/session.ts';

const now = new Date('2026-10-10T12:00:00Z');
const member: MemberAccount = { id: 'acct_abc', email: 'sam@example.com', emailVerified: true, displayName: 'Sam', ageBand: 'adult', birthDate: '1990-04-02', countryCode: 'US', createdAt: now.toISOString(), analyticsOptIn: false, devices: [] };
const form = { email: ' Sam@Example.com ', password: 'violet lamp harbour', birthDate: '1990-04-02', countryCode: 'US', phone: '', displayName: '' };

test('sign-up form: problems are found on the device before anything is sent', () => {
  assert.deepEqual(signUpProblems(form), {});
  const problems = signUpProblems({ ...form, email: 'sam@', password: 'short', birthDate: undefined, countryCode: undefined, phone: '555-1234' });
  assert.deepEqual(Object.keys(problems).sort(), ['birthDate', 'countryCode', 'email', 'password', 'phone']);
  assert.match(problems.password!, /12 characters/);
  assert.deepEqual(signUpProblems({ ...form, phone: '+1 (555) 123-4567' }), {});
  assert.equal(normalisePhone(' +44 20 7946.0958 '), '+442079460958');
});

test('signing in adopts a device used before accounts, keeping its outfits and roles', () => {
  const local = chooseRoles(setBirthDate({ ...newAccount(now), displayName: 'Jane' }, '1990-04-02', now, 'US'), ['stylist'], now);
  const adopted = accountForMember(local, member, now);
  assert.equal(adopted.memberId, 'acct_abc');
  assert.equal(adopted.displayName, 'Jane');
  assert.deepEqual(adopted.roles.map((role) => role.role), ['enthusiast', 'stylist']);
  assert.equal(belongsToSomeoneElse(adopted, 'acct_abc'), false);
  assert.equal(belongsToSomeoneElse(adopted, 'acct_other'), true);
  assert.equal(belongsToSomeoneElse(newAccount(now), 'acct_other'), false);
});

test('the account decides age protections: a teen account on a fresh device gets teen defaults', () => {
  const teen = accountForMember(newAccount(now), { ...member, ageBand: 'teen', birthDate: '2010-01-01', displayName: undefined }, now);
  assert.equal(teen.birthDate, '2010-01-01');
  assert.deepEqual(teen.safety, TEEN_DEFAULTS);
  assert.equal(teen.displayName, undefined);
  // A wrong local birth date is replaced by the account's.
  const corrected = accountForMember(setBirthDate(newAccount(now), '2010-01-01', now, 'US'), member, now);
  assert.equal(corrected.birthDate, '1990-04-02');
  assert.equal(corrected.displayName, 'Sam');
});

test('the member id is saved with the device account', () => {
  const saved = parseAccount(serializeAccount(accountForMember(newAccount(now), member, now)), now);
  assert.equal(saved.memberId, 'acct_abc');
});

test('access tokens are renewed a minute before they expire', () => {
  assert.equal(needsRefresh({ accessExpiresAt: '2026-10-10T12:05:00Z' }, now), false);
  assert.equal(needsRefresh({ accessExpiresAt: '2026-10-10T12:00:30Z' }, now), true);
});

test('device names and saved-session hint', () => {
  assert.equal(deviceName('ios'), 'iPhone or iPad');
  assert.equal(deviceName('android'), 'Android device');
  // The saved-session hint is removed by signing out, not by the content wipe list.
  assert.ok(!(DEVICE_STORAGE_KEYS as readonly string[]).includes('@fitcheck/saved-session'));
});
