import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ADULT_DEFAULTS, ageBand, needsSetup, submitRoleSetup, canUseRoleTools, chooseRoles, isSignupPaused, newAccount, parseAccount, parseBirthDate,
  serializeAccount, setBirthDate, TEEN_DEFAULTS,
} from '../src/features/account/account.ts';

const now = new Date('2026-10-03T12:00:00Z');

test('validates typed dates of birth', () => {
  assert.deepEqual(parseBirthDate('7', '3', '1990', now), { birthDate: '1990-03-07' });
  assert.ok('error' in parseBirthDate('31', '2', '2000', now), 'impossible date');
  assert.ok('error' in parseBirthDate('1', '1', '2030', now), 'future');
  assert.ok('error' in parseBirthDate('1', '1', '90', now), 'two-digit year');
  assert.ok('error' in parseBirthDate('', '1', '1990', now), 'missing day');
  assert.ok('error' in parseBirthDate('1', '1', '1850', now), 'implausible');
});

test('age bands respect birthdays exactly', () => {
  assert.equal(ageBand('2013-10-03', now), 'teen', '13 today');
  assert.equal(ageBand('2013-10-04', now), 'under_minimum', '13 tomorrow');
  assert.equal(ageBand('2008-10-03', now), 'adult', '18 today');
  assert.equal(ageBand('2008-10-04', now), 'teen');
});

test('under the minimum age keeps nothing but a pause', () => {
  const state = setBirthDate(newAccount(now), '2016-01-01', now);
  assert.equal(state.birthDate, undefined);
  assert.ok(isSignupPaused(state, now));
  assert.ok(!isSignupPaused(state, new Date(now.getTime() + 25 * 3600_000)), 'pause expires');
});

test('teens get safe defaults and cannot hold professional or business roles', () => {
  let state = chooseRoles(setBirthDate(newAccount(now), '2010-05-05', now), ['stylist', 'brand'], now);
  assert.deepEqual(state.safety, TEEN_DEFAULTS);
  assert.deepEqual(state.roles.map((m) => m.role), ['enthusiast']);
  // An adult who later corrects their birth date into the teen band loses those roles.
  state = chooseRoles(setBirthDate(newAccount(now), '1990-05-05', now), ['stylist'], now);
  assert.deepEqual(state.safety, ADULT_DEFAULTS);
  assert.deepEqual(setBirthDate(state, '2010-05-05', now).roles.map((m) => m.role), ['enthusiast']);
});

test('adults choose roles; gated roles start pending and keep their status', () => {
  let state = chooseRoles(setBirthDate(newAccount(now), '1990-05-05', now), ['brand', 'stylist'], now);
  assert.deepEqual(state.roles.map((m) => [m.role, m.status]), [['enthusiast', 'active'], ['stylist', 'pending_verification'], ['brand', 'pending_verification']]);
  assert.ok(canUseRoleTools(state.roles[0]));
  assert.ok(!canUseRoleTools(state.roles[1]), 'pending roles have no tools');
  state = { ...state, roles: state.roles.map((m) => (m.role === 'stylist' ? { ...m, status: 'verified' as const } : m)) };
  state = chooseRoles(state, ['stylist', 'maker'], now);
  assert.deepEqual(state.roles.map((m) => [m.role, m.status]), [['enthusiast', 'active'], ['stylist', 'verified'], ['maker', 'pending_verification']]);
  assert.ok(canUseRoleTools(state.roles[1]));
});

test('round-trips and falls back safely', () => {
  const state = chooseRoles(setBirthDate(newAccount(now), '1990-05-05', now), ['maker'], now);
  assert.deepEqual(parseAccount(serializeAccount(state), now), state);
  assert.deepEqual(parseAccount('{bad', now), newAccount(now));
  assert.deepEqual(newAccount(now).safety, TEEN_DEFAULTS, 'unknown age gets the safer defaults');
});

test('role setup opens one verification request per role and supports reapplying', () => {
  let state = chooseRoles(setBirthDate(newAccount(now), '1990-05-05', now), ['brand'], now);
  const brand = () => state.roles.find((m) => m.role === 'brand')!;
  assert.ok(needsSetup(brand()));
  const invalid = submitRoleSetup(state, { role: 'brand', website: '', jobTitle: '', workEmail: '', evidenceLinks: [] }, now);
  assert.ok(invalid.errors?.website && invalid.state === state, 'invalid setup changes nothing');
  state = submitRoleSetup(state, { role: 'brand', organizationId: 'brand-koio', website: 'koio.com', jobTitle: 'Founder', workEmail: 'me@koio.com', evidenceLinks: [] }, now).state;
  assert.ok(!needsSetup(brand()));
  assert.equal(brand().organizationId, 'brand-koio');
  assert.equal(brand().verification?.status, 'awaiting_code');
  // Resubmitting replaces the request rather than adding one.
  state = submitRoleSetup(state, { role: 'brand', organizationId: 'brand-koio', website: 'koio.com', jobTitle: 'Founder', workEmail: 'me@gmail.com', evidenceLinks: [] }, now).state;
  assert.equal(brand().verification?.status, 'pending_review');
  state = { ...state, roles: state.roles.map((m) => (m.role === 'brand' ? { ...m, status: 'rejected' as const } : m)) };
  state = submitRoleSetup(state, { role: 'brand', organizationId: 'brand-koio', website: 'koio.com', jobTitle: 'Founder', workEmail: 'me@koio.com', evidenceLinks: [] }, now).state;
  assert.equal(brand().status, 'pending_verification', 'rejected roles can reapply');
  assert.deepEqual(parseAccount(serializeAccount(state), now), state);
});
