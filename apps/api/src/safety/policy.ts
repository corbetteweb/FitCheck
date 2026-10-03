export type AgeBand = 'child' | 'teen' | 'adult';

export type AgeGateDecision = {
  ageBand: AgeBand;
  independentAccountAllowed: boolean;
  requiresGuardian: boolean;
  restrictedSocialFeatures: boolean;
};

/**
 * Product policy baseline for a US launch.
 *
 * The app asks for date of birth with a neutral age screen. Children do not
 * create independent accounts; a verified guardian creates/manages a child
 * profile. Teen accounts use stricter defaults and restricted adult contact.
 *
 * Jurisdiction-specific legal review can override these product defaults.
 */
export function ageGateForAge(age: number): AgeGateDecision {
  if (!Number.isInteger(age) || age < 0 || age > 130) throw new Error('invalid_age');
  if (age < 13) {
    return {
      ageBand: 'child',
      independentAccountAllowed: false,
      requiresGuardian: true,
      restrictedSocialFeatures: true,
    };
  }
  if (age < 18) {
    return {
      ageBand: 'teen',
      independentAccountAllowed: true,
      requiresGuardian: false,
      restrictedSocialFeatures: true,
    };
  }
  return {
    ageBand: 'adult',
    independentAccountAllowed: true,
    requiresGuardian: false,
    restrictedSocialFeatures: false,
  };
}

export type GuardianAuthorityStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type ChildAccountCreation = {
  guardianAccountId: string;
  guardianAuthorityStatus: GuardianAuthorityStatus;
  parentalConsentAt?: string;
  childBirthDate: string;
};

export function canCreateChildAccount(input: ChildAccountCreation) {
  return Boolean(
    input.guardianAccountId.trim()
      && input.guardianAuthorityStatus === 'verified'
      && input.parentalConsentAt,
  );
}

export function assertCanCreateChildAccount(input: ChildAccountCreation) {
  if (!canCreateChildAccount(input)) throw new Error('verified_guardian_and_parental_consent_required');
}

export const CHILD_ACCOUNT_DEFAULTS = {
  discoverability: 'private',
  directMessaging: 'disabled',
  adultContact: 'disabled',
  preciseLocationSharing: 'disabled',
  commercialPersonalization: 'disabled',
  publicProfile: 'disabled',
} as const;

export type ContentContext =
  | 'ordinary_fashion'
  | 'swimwear'
  | 'athletic_wear'
  | 'lingerie'
  | 'artistic_fashion'
  | 'sexualized_nudity'
  | 'sexually_explicit'
  | 'sexual_solicitation'
  | 'fetish'
  | 'minor_sexualization'
  | 'child_exploitation';

export type ContentPolicyDecision = {
  allowed: boolean;
  requiresReview: boolean;
  childSafetyEscalation: boolean;
  reason: string;
};

const PROHIBITED_CONTENT = new Set<ContentContext>([
  'sexualized_nudity',
  'sexually_explicit',
  'sexual_solicitation',
  'fetish',
  'minor_sexualization',
  'child_exploitation',
]);

export function contentPolicyDecision(context: ContentContext, subjectIsMinor = false): ContentPolicyDecision {
  if (subjectIsMinor && ['lingerie', 'sexualized_nudity', 'sexually_explicit', 'sexual_solicitation', 'fetish', 'minor_sexualization', 'child_exploitation'].includes(context)) {
    return {
      allowed: false,
      requiresReview: true,
      childSafetyEscalation: true,
      reason: 'Sexualized or exploitative content involving minors is prohibited.',
    };
  }
  if (PROHIBITED_CONTENT.has(context)) {
    return {
      allowed: false,
      requiresReview: true,
      childSafetyEscalation: context === 'minor_sexualization' || context === 'child_exploitation',
      reason: 'Sexual content is outside Wearence fashion-community policy.',
    };
  }
  return {
    allowed: true,
    requiresReview: context === 'lingerie' || context === 'artistic_fashion',
    childSafetyEscalation: false,
    reason: 'Non-sexual fashion context is permitted subject to community guidelines.',
  };
}

export type ReportCategory =
  | 'child_safety'
  | 'sexual_content'
  | 'harassment'
  | 'threat'
  | 'impersonation'
  | 'hate'
  | 'spam_scam'
  | 'privacy'
  | 'other';

export type ModerationCaseState =
  | 'received'
  | 'triaged'
  | 'under_review'
  | 'actioned'
  | 'escalated'
  | 'closed';

export type EnforcementAction =
  | 'none'
  | 'content_removal'
  | 'warning'
  | 'feature_restriction'
  | 'temporary_suspension'
  | 'permanent_ban'
  | 'child_safety_escalation';

const TRANSITIONS: Record<ModerationCaseState, readonly ModerationCaseState[]> = {
  received: ['triaged', 'escalated'],
  triaged: ['under_review', 'escalated', 'closed'],
  under_review: ['actioned', 'escalated', 'closed'],
  actioned: ['closed', 'under_review'],
  escalated: ['actioned', 'closed'],
  closed: ['under_review'],
};

export function canTransitionModerationCase(from: ModerationCaseState, to: ModerationCaseState) {
  return TRANSITIONS[from].includes(to);
}

export function moderationPriority(category: ReportCategory): 'critical' | 'high' | 'standard' {
  if (category === 'child_safety' || category === 'threat') return 'critical';
  if (category === 'sexual_content' || category === 'privacy' || category === 'hate') return 'high';
  return 'standard';
}

export type CommercialInsightRelease = {
  aggregated: boolean;
  deidentified: boolean;
  containsDirectIdentifiers: boolean;
  cohortThresholdSatisfied: boolean;
  deletionSuppressionApplied: boolean;
};

export function canReleaseCommercialInsight(input: CommercialInsightRelease) {
  return input.aggregated
    && input.deidentified
    && !input.containsDirectIdentifiers
    && input.cohortThresholdSatisfied
    && input.deletionSuppressionApplied;
}
