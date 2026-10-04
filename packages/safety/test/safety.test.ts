import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  CONSENT_AGE_BY_COUNTRY, countryFromLocale, minimumAgeFor, SIGNUP_COUNTRIES,
  ageBand,
  screeningDecision,
  ageGateForAge,
  assertCanCreateChildAccount,
  canReleaseCommercialInsight,
  canTransitionModerationCase,
  contentPolicyDecision,
  priorityFor,
} from '../src/index.ts';

test('age gate separates under-minimum, teen, and adult', () => {
  assert.deepEqual(ageGateForAge(12), {
    ageBand: 'under_minimum',
    independentAccountAllowed: false,
    requiresGuardian: true,
    restrictedSocialFeatures: true,
  });
  assert.equal(ageGateForAge(15).ageBand, 'teen');
  assert.equal(ageGateForAge(15).restrictedSocialFeatures, true);
  assert.equal(ageGateForAge(18).ageBand, 'adult');
  assert.equal(ageGateForAge(18).restrictedSocialFeatures, false);
});

test('child account creation requires verified guardian authority and consent', () => {
  assert.throws(
    () => assertCanCreateChildAccount({
      guardianAccountId: 'guardian-1',
      guardianAuthorityStatus: 'pending',
      parentalConsentAt: '2026-10-03T00:00:00Z',
      childBirthDate: '2018-01-01',
    }),
    /verified_guardian_and_parental_consent_required/,
  );

  assert.doesNotThrow(() => assertCanCreateChildAccount({
    guardianAccountId: 'guardian-1',
    guardianAuthorityStatus: 'verified',
    parentalConsentAt: '2026-10-03T00:00:00Z',
    childBirthDate: '2018-01-01',
  }));
});

test('fashion contexts remain distinct from sexual content', () => {
  assert.equal(contentPolicyDecision('swimwear').allowed, true);
  assert.equal(contentPolicyDecision('athletic_wear').allowed, true);
  assert.equal(contentPolicyDecision('sexually_explicit').allowed, false);
  assert.equal(contentPolicyDecision('minor_sexualization', true).childSafetyEscalation, true);
});

test('moderation workflow only allows declared state transitions', () => {
  assert.equal(canTransitionModerationCase('received', 'triaged'), true);
  assert.equal(canTransitionModerationCase('received', 'closed'), false);
  assert.equal(canTransitionModerationCase('closed', 'under_review'), true, 'appeal/correction can reopen a case');
  assert.equal(priorityFor('child_safety'), 'urgent');
  assert.equal(priorityFor('threats'), 'urgent');
  assert.equal(priorityFor('sexual_content'), 'high');
  assert.equal(priorityFor('spam_scam'), 'normal');
});

test('commercial insight release requires aggregation, de-identification, and deletion handling', () => {
  assert.equal(canReleaseCommercialInsight({
    aggregated: true,
    deidentified: true,
    containsDirectIdentifiers: false,
    cohortThresholdSatisfied: true,
    deletionSuppressionApplied: true,
  }), true);

  assert.equal(canReleaseCommercialInsight({
    aggregated: true,
    deidentified: true,
    containsDirectIdentifiers: true,
    cohortThresholdSatisfied: true,
    deletionSuppressionApplied: true,
  }), false);
});

test('one age rule: birthdays count exactly, and each band has its own defaults', async () => {
  const { ageBand, safetyDefaultsFor, ageGate } = await import('../src/index.ts');
  const now = new Date('2026-10-03T12:00:00Z');
  assert.equal(ageBand('2013-10-03', now), 'teen', '13 today');
  assert.equal(ageBand('2013-10-04', now), 'under_minimum', '13 tomorrow');
  assert.equal(ageBand('2008-10-03', now), 'adult', '18 today');
  assert.equal(safetyDefaultsFor('under_minimum').contact, 'none');
  assert.equal(safetyDefaultsFor('teen').profileVisibility, 'private');
  assert.equal(safetyDefaultsFor('adult').profileVisibility, 'public');
  assert.equal(ageGate('under_minimum').independentAccountAllowed, false, 'no self sign-up under the minimum age');
});

test('minimum age follows the country, with 13 as the baseline', () => {
  assert.equal(minimumAgeFor('DE'), 16);
  assert.equal(minimumAgeFor('fr'), 15);
  assert.equal(minimumAgeFor('ES'), 14);
  assert.equal(minimumAgeFor('GB'), 13);
  assert.equal(minimumAgeFor('US'), 13);
  assert.equal(minimumAgeFor('OTHER'), 13);
  assert.equal(minimumAgeFor(undefined), 13);
  const born = '2011-06-01'; // 15 on 2026-10-04
  const now = new Date('2026-10-04T00:00:00Z');
  assert.equal(ageBand(born, now, minimumAgeFor('US')), 'teen');
  assert.equal(ageBand(born, now, minimumAgeFor('DE')), 'under_minimum');
  assert.ok(Object.values(CONSENT_AGE_BY_COUNTRY).every((age) => age >= 13 && age <= 16), 'GDPR allows 13 to 16');
  assert.ok(Object.keys(CONSENT_AGE_BY_COUNTRY).every((code) => SIGNUP_COUNTRIES.some((country) => country.code === code)), 'every country with its own age is offered');
});

test('the sign-up country is suggested from the device locale', () => {
  assert.equal(countryFromLocale('de-DE'), 'DE');
  assert.equal(countryFromLocale('en_GB'), 'GB');
  assert.equal(countryFromLocale('zh-Hant-TW'), undefined, 'not offered');
  assert.equal(countryFromLocale('en'), undefined);
  assert.equal(countryFromLocale(undefined), undefined);
});

test('photo screening blocks likely sexual content and limits borderline photos', () => {
  const clear = { adult: 'VERY_UNLIKELY', racy: 'UNLIKELY' } as const;
  assert.equal(screeningDecision(clear).outcome, 'allowed');
  assert.equal(screeningDecision({ adult: 'UNLIKELY', racy: 'LIKELY' }).outcome, 'allowed', 'swimwear and athletic wear are fine for adults');
  assert.equal(screeningDecision({ adult: 'UNLIKELY', racy: 'VERY_LIKELY' }).outcome, 'limited');
  assert.equal(screeningDecision({ adult: 'POSSIBLE', racy: 'LIKELY' }).outcome, 'limited');
  assert.equal(screeningDecision({ adult: 'LIKELY' }).outcome, 'blocked');
  assert.equal(screeningDecision({ adult: 'VERY_LIKELY' }).outcome, 'blocked');
  assert.equal(screeningDecision({}).outcome, 'limited', 'no answer is not treated as fine');
  assert.equal(screeningDecision({ adult: 'UNKNOWN', racy: 'UNLIKELY' }).outcome, 'limited');
});

test('members under 18 get stricter screening', () => {
  assert.equal(screeningDecision({ adult: 'UNLIKELY', racy: 'LIKELY' }, { minor: true }).outcome, 'blocked');
  assert.equal(screeningDecision({ adult: 'POSSIBLE', racy: 'UNLIKELY' }, { minor: true }).outcome, 'blocked');
  assert.equal(screeningDecision({ adult: 'VERY_UNLIKELY', racy: 'POSSIBLE' }, { minor: true }).outcome, 'allowed');
});
