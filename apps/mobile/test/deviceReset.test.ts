import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ageBand, isSignupPaused, newAccount, SIGNUP_PAUSE_MS } from '../src/features/account/account.ts';
import { accountAfterReset, DEVICE_STORAGE_KEYS, testAccount } from '../src/features/device/deviceReset.ts';

const now = new Date('2026-10-09T12:00:00Z');

test('starting over keeps nothing, except an age-gate pause still in force', () => {
  const finished = { ...newAccount(now), displayName: 'Jane', onboardingCompletedAt: now.toISOString() };
  assert.equal(accountAfterReset(finished, now), undefined);
  assert.equal(accountAfterReset(undefined, now), undefined);

  const paused = { ...newAccount(now), signupPausedUntil: new Date(now.getTime() + SIGNUP_PAUSE_MS).toISOString() };
  const kept = accountAfterReset(paused, now)!;
  assert.equal(isSignupPaused(kept, now), true, 'starting over is not a way round the pause');
  assert.equal(kept.displayName, undefined);

  const expired = { ...newAccount(now), signupPausedUntil: new Date(now.getTime() - 1000).toISOString() };
  assert.equal(accountAfterReset(expired, now), undefined);
  assert.ok(DEVICE_STORAGE_KEYS.includes('@fitcheck/account'));
  assert.ok(DEVICE_STORAGE_KEYS.includes('@fitcheck/portfolio-state'));
});

test('test accounts have the right age band and finished onboarding', () => {
  assert.equal(testAccount('new', now), undefined);
  const adult = testAccount('adult', now)!;
  assert.equal(ageBand(adult.birthDate!, now, adult.countryCode), 'adult');
  assert.ok(adult.onboardingCompletedAt);
  const teen = testAccount('teen', now)!;
  assert.equal(ageBand(teen.birthDate!, now, teen.countryCode), 'teen');
  assert.equal(teen.safety.profileVisibility === 'public', false, 'teen safety defaults apply');
  const stylist = testAccount('stylist', now)!;
  assert.ok(stylist.roles.some((role) => role.role === 'stylist'));
});
