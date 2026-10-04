import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ADULT_DEFAULTS, ageBand, applyServerApplication, needsSetup, submitRoleSetup, canUseRoleTools, chooseRoles, isSignupPaused, newAccount, parseAccount, parseBirthDate,
  serializeAccount, setBirthDate, TEEN_DEFAULTS,
} from '../src/features/account/account.ts';
import { validateRoleSetup, verificationInputFor } from '../src/features/account/roleSetup.ts';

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

test('teens get safe defaults, may add stylist and maker roles, and never brand or store', () => {
  let state = chooseRoles(setBirthDate(newAccount(now), '2010-05-05', now), ['stylist', 'brand', 'maker', 'retailer'], now);
  assert.deepEqual(state.safety, TEEN_DEFAULTS);
  assert.deepEqual(state.roles.map((m) => m.role), ['enthusiast', 'stylist', 'maker']);
  // An adult who later corrects their birth date into the teen band loses business roles.
  state = chooseRoles(setBirthDate(newAccount(now), '1990-05-05', now), ['stylist', 'brand'], now);
  assert.deepEqual(state.safety, ADULT_DEFAULTS);
  assert.deepEqual(setBirthDate(state, '2010-05-05', now).roles.map((m) => m.role), ['enthusiast', 'stylist']);
});

test("a teen's stylist setup needs a parent's email and waits for their approval", () => {
  const state = chooseRoles(setBirthDate(newAccount(now), '2010-05-05', now), ['stylist'], now);
  const setup = { role: 'stylist' as const, specialties: ['vintage'], serviceArea: '', remote: true, website: '', portfolioLinks: ['jane.style/work'], contactPreference: 'in_app' as const };
  assert.match(submitRoleSetup(state, setup, now).errors?.parentEmail ?? '', /parent or guardian's email/);
  assert.match(submitRoleSetup(state, { ...setup, parentEmail: 'nope' }, now).errors?.parentEmail ?? '', /email address/);
  const saved = submitRoleSetup(state, { ...setup, parentEmail: 'parent@example.com' }, now).state;
  const stylist = saved.roles.find((m) => m.role === 'stylist')!;
  assert.equal(stylist.status, 'pending_verification');
  assert.equal(stylist.verification?.status, 'awaiting_parent');
  assert.match(stylist.verification?.reason ?? '', /parent or guardian to approve/);

  const adult = chooseRoles(setBirthDate(newAccount(now), '1990-05-05', now), ['stylist'], now);
  assert.equal(submitRoleSetup(adult, setup, now).state.roles.find((m) => m.role === 'stylist')!.verification?.status, 'pending_review', 'adults need no parent');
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

test('server decisions update the role: approved verifies, rejected allows reapplying', () => {
  let state = chooseRoles(setBirthDate(newAccount(now), '1990-05-05', now), ['maker'], now);
  state = submitRoleSetup(state, { role: 'maker', makes: ['Shoes'], materials: [], website: 'cobbler.co', portfolioLinks: [] }, now).state;
  state = applyServerApplication(state, 'maker', { id: 'app_1', status: 'pending_review', method: 'manual', reason: 'Our team will review.' }, 'token-1', now);
  let maker = state.roles.find((m) => m.role === 'maker')!;
  assert.equal(maker.verification?.applicationId, 'app_1');
  assert.equal(maker.verification?.applicantToken, 'token-1');
  assert.equal(maker.status, 'pending_verification');
  state = applyServerApplication(state, 'maker', { id: 'app_1', status: 'rejected', method: 'manual', reason: 'Add a link to your own shop.' }, undefined, now);
  maker = state.roles.find((m) => m.role === 'maker')!;
  assert.equal(maker.status, 'rejected');
  assert.equal(maker.verification?.reason, 'Add a link to your own shop.');
  assert.equal(maker.verification?.applicantToken, 'token-1', 'token kept for later status checks');
  state = applyServerApplication(state, 'maker', { id: 'app_1', status: 'approved', method: 'manual', reason: 'Approved by our team.' }, undefined, now);
  assert.equal(state.roles.find((m) => m.role === 'maker')!.status, 'verified');
});

test('the country sets the minimum age, and is kept with the account', () => {
  const now = new Date('2026-10-04T12:00:00Z');
  const fifteen = '2011-06-01';
  const us = setBirthDate(newAccount(now), fifteen, now, 'US');
  assert.equal(us.countryCode, 'US');
  assert.equal(ageBand(fifteen, now, us.countryCode), 'teen');
  const germany = setBirthDate(newAccount(now), fifteen, now, 'DE');
  assert.ok(isSignupPaused(germany, now), 'under 16 in Germany pauses sign-up');
  assert.equal(germany.countryCode, undefined, 'nothing kept for an under-minimum answer');
  assert.equal(ageBand(fifteen, now, 'FR'), 'teen', 'France allows 15');
  const restored = parseAccount(serializeAccount(us), now);
  assert.equal(restored.countryCode, 'US');
  assert.equal(ageBand('2013-01-01', now, 'OTHER'), 'teen', 'elsewhere the baseline is 13');
});

test('a maker shop name is optional and checked for length; the website is not repeated as evidence', () => {
  const base = { role: 'maker' as const, makes: ['Knitwear'], materials: [], website: 'www.brooklyncafe.com', portfolioLinks: ['www.brooklyncafe.com', 'etsy.com/shop/bck', 'ETSY.com/shop/bck'] };
  assert.deepEqual(validateRoleSetup({ ...base, shopName: '' }), {});
  assert.match(validateRoleSetup({ ...base, shopName: 'x'.repeat(81) }).shopName ?? '', /80 characters/);
  assert.deepEqual(verificationInputFor(base).evidenceLinks, ['etsy.com/shop/bck']);
  let state = chooseRoles(setBirthDate(newAccount(now), '1990-05-05', now), ['maker'], now);
  state = submitRoleSetup(state, { ...base, shopName: 'Brooklyn Cafe Knits' }, now).state;
  assert.equal(state.roles.find((m) => m.role === 'maker')!.verification!.reason, 'Our team will review your website and links.');
});
