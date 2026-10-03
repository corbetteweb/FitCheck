import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ageGateForAge,
  assertCanCreateChildAccount,
  canReleaseCommercialInsight,
  canTransitionModerationCase,
  contentPolicyDecision,
  moderationPriority,
} from '../src/safety/policy.ts';

test('age gate separates child, teen, and adult defaults', () => {
  assert.deepEqual(ageGateForAge(12), {
    ageBand: 'child',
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
  assert.equal(moderationPriority('child_safety'), 'critical');
  assert.equal(moderationPriority('sexual_content'), 'high');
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
