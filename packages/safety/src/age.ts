/**
 * Age rules shared by the app and the API (docs/quality-safety-accessibility.md §2–3,
 * docs/persona-onboarding.md "Age"). One vocabulary everywhere: under_minimum / teen / adult.
 */
export type AgeBand = 'under_minimum' | 'teen' | 'adult';

/** Minimum age to hold an independent account (US launch baseline; legal review may raise it per region). */
export const MINIMUM_AGE = 13;
export const ADULT_AGE = 18;

export function ageBandForAge(age: number, minimumAge = MINIMUM_AGE): AgeBand {
  if (!Number.isInteger(age) || age < 0 || age > 130) throw new Error('invalid_age');
  if (age < minimumAge) return 'under_minimum';
  return age < ADULT_AGE ? 'teen' : 'adult';
}

/** Whole years on `now` for an ISO date of birth (YYYY-MM-DD), counting the birthday itself. */
export function ageOn(birthDate: string, now = new Date()) {
  const [y, m, d] = birthDate.split('-').map(Number);
  let age = now.getUTCFullYear() - y;
  if (now.getUTCMonth() + 1 < m || (now.getUTCMonth() + 1 === m && now.getUTCDate() < d)) age -= 1;
  return age;
}

export function ageBand(birthDate: string, now = new Date(), minimumAge = MINIMUM_AGE): AgeBand {
  return ageBandForAge(ageOn(birthDate, now), minimumAge);
}

export type AgeGateDecision = {
  ageBand: AgeBand;
  /** May sign up on their own. */
  independentAccountAllowed: boolean;
  /** Can only have an account created and managed by a verified guardian. */
  requiresGuardian: boolean;
  restrictedSocialFeatures: boolean;
};

/**
 * Under the minimum age there is no self sign-up (the app stops with a neutral message);
 * the only route is a guardian-created child account. Teens sign up with restrictions.
 */
export function ageGate(band: AgeBand): AgeGateDecision {
  if (band === 'under_minimum') return { ageBand: band, independentAccountAllowed: false, requiresGuardian: true, restrictedSocialFeatures: true };
  if (band === 'teen') return { ageBand: band, independentAccountAllowed: true, requiresGuardian: false, restrictedSocialFeatures: true };
  return { ageBand: band, independentAccountAllowed: true, requiresGuardian: false, restrictedSocialFeatures: false };
}

export function ageGateForAge(age: number) {
  return ageGate(ageBandForAge(age));
}

/** Account safety settings; the age band decides the defaults. */
export type SafetyDefaults = {
  profileVisibility: 'public' | 'private';
  suggestToAdults: boolean;
  /** Who may contact this member once messaging exists; enforced through canInteract. */
  contact: 'everyone' | 'mutual_follows' | 'none';
  promotedContent: boolean;
};

export const ADULT_DEFAULTS: SafetyDefaults = { profileVisibility: 'public', suggestToAdults: true, contact: 'everyone', promotedContent: true };
export const TEEN_DEFAULTS: SafetyDefaults = { profileVisibility: 'private', suggestToAdults: false, contact: 'mutual_follows', promotedContent: false };
/** Guardian-managed child profiles: the strictest settings, and no public profile at all. */
export const CHILD_DEFAULTS: SafetyDefaults = { profileVisibility: 'private', suggestToAdults: false, contact: 'none', promotedContent: false };

export function safetyDefaultsFor(band: AgeBand): SafetyDefaults {
  return band === 'adult' ? ADULT_DEFAULTS : band === 'teen' ? TEEN_DEFAULTS : CHILD_DEFAULTS;
}

/** Further restrictions for guardian-managed child profiles beyond SafetyDefaults. */
export const CHILD_ACCOUNT_RESTRICTIONS = {
  directMessaging: 'disabled',
  adultContact: 'disabled',
  preciseLocationSharing: 'disabled',
  commercialPersonalization: 'disabled',
  publicProfile: 'disabled',
} as const;

export type GuardianAuthorityStatus = 'unverified' | 'pending' | 'verified' | 'rejected';

export type ChildAccountCreation = {
  guardianAccountId: string;
  guardianAuthorityStatus: GuardianAuthorityStatus;
  parentalConsentAt?: string;
  childBirthDate: string;
};

export function canCreateChildAccount(input: ChildAccountCreation) {
  return Boolean(input.guardianAccountId.trim() && input.guardianAuthorityStatus === 'verified' && input.parentalConsentAt);
}

export function assertCanCreateChildAccount(input: ChildAccountCreation) {
  if (!canCreateChildAccount(input)) throw new Error('verified_guardian_and_parental_consent_required');
}
