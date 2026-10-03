import { type RoleSetup, validateRoleSetup, verificationInputFor } from './roleSetup.ts';
import { chooseVerification, type VerificationRequest } from './verification.ts';

/**
 * Account basics for onboarding: date of birth and age band, roles and their verification
 * state, and the safety defaults that follow from age. See docs/persona-onboarding.md.
 */
export type Role = 'enthusiast' | 'stylist' | 'maker' | 'brand' | 'retailer';
export type RoleStatus = 'active' | 'pending_verification' | 'verified' | 'rejected' | 'revoked';
export type AgeBand = 'under_minimum' | 'teen' | 'adult';

export const MINIMUM_AGE = 13;
export const ADULT_AGE = 18;
/** After an under-minimum answer, sign-up on this device pauses for this long. */
export const SIGNUP_PAUSE_MS = 24 * 60 * 60 * 1000;

export const ROLE_INFO: Record<Role, { label: string; description: string; requiresVerification: boolean }> = {
  enthusiast: { label: 'Style enthusiast', description: 'Share outfits, follow people and build your style history.', requiresVerification: false },
  stylist: { label: 'Stylist', description: 'Show your styling work and services. Professional tools unlock after verification.', requiresVerification: true },
  maker: { label: 'Independent maker', description: 'Show what you make and be tagged as its maker. Maker tools unlock after verification.', requiresVerification: true },
  brand: { label: 'Brand or company', description: 'Manage an official brand profile linked to the catalog. Requires verification.', requiresVerification: true },
  retailer: { label: 'Retailer or store', description: 'Manage a store profile and its locations. Requires verification.', requiresVerification: true },
};

export const ROLES = Object.keys(ROLE_INFO) as Role[];

export type RoleMembership = {
  role: Role;
  status: RoleStatus;
  /** Catalog brand or retailer, for brand and retailer roles (set during role setup). */
  organizationId?: string;
  /** Answers from the role's setup form. */
  setup?: RoleSetup;
  /** The current application; resubmitting replaces it, so there is one per role. */
  verification?: VerificationRequest;
  requestedAt: string;
  decidedAt?: string;
};

export type SafetyDefaults = {
  profileVisibility: 'public' | 'private';
  suggestToAdults: boolean;
  /** Who may contact this member once messaging exists; checked alongside canInteract. */
  contact: 'everyone' | 'mutual_follows';
  promotedContent: boolean;
};

export type AccountState = {
  /** ISO date (YYYY-MM-DD). Private: never displayed, only used to derive the age band. */
  birthDate?: string;
  roles: RoleMembership[];
  safety: SafetyDefaults;
  onboardingCompletedAt?: string;
  /** Set after an under-minimum answer; nothing else about that attempt is kept. */
  signupPausedUntil?: string;
};

export const ADULT_DEFAULTS: SafetyDefaults = { profileVisibility: 'public', suggestToAdults: true, contact: 'everyone', promotedContent: true };
export const TEEN_DEFAULTS: SafetyDefaults = { profileVisibility: 'private', suggestToAdults: false, contact: 'mutual_follows', promotedContent: false };

export function newAccount(now = new Date()): AccountState {
  // Until an age is known, the safer defaults apply.
  return { roles: [{ role: 'enthusiast', status: 'active', requestedAt: now.toISOString() }], safety: TEEN_DEFAULTS };
}

/** Validate a typed date of birth. Returns an ISO date or a plain-language problem. */
export function parseBirthDate(day: string, month: string, year: string, now = new Date()): { birthDate: string } | { error: string } {
  const [d, m, y] = [day, month, year].map((value) => Number(value.trim()));
  if (![d, m, y].every(Number.isInteger) || !day.trim() || !month.trim() || year.trim().length !== 4) {
    return { error: 'Enter your date of birth as day, month and a four-digit year.' };
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return { error: 'That date does not exist. Check the day and month.' };
  }
  if (date.getTime() > now.getTime()) return { error: 'Date of birth cannot be in the future.' };
  if (now.getUTCFullYear() - y > 120) return { error: 'Check the year you entered.' };
  return { birthDate: date.toISOString().slice(0, 10) };
}

export function ageOn(birthDate: string, now = new Date()) {
  const [y, m, d] = birthDate.split('-').map(Number);
  let age = now.getUTCFullYear() - y;
  if (now.getUTCMonth() + 1 < m || (now.getUTCMonth() + 1 === m && now.getUTCDate() < d)) age -= 1;
  return age;
}

export function ageBand(birthDate: string, now = new Date(), minimumAge = MINIMUM_AGE): AgeBand {
  const age = ageOn(birthDate, now);
  if (age < minimumAge) return 'under_minimum';
  return age < ADULT_AGE ? 'teen' : 'adult';
}

/** Roles a member of this age band may request. Teens are enthusiasts only at launch. */
export function allowedRoles(band: AgeBand): Role[] {
  return band === 'adult' ? ROLES : band === 'teen' ? ['enthusiast'] : [];
}

/**
 * Record the date of birth. Under the minimum age, nothing is kept except a pause on
 * retrying; otherwise the age band sets the safety defaults and removes disallowed roles.
 */
export function setBirthDate(state: AccountState, birthDate: string, now = new Date()): AccountState {
  const band = ageBand(birthDate, now);
  if (band === 'under_minimum') {
    return { ...newAccount(now), signupPausedUntil: new Date(now.getTime() + SIGNUP_PAUSE_MS).toISOString() };
  }
  const allowed = allowedRoles(band);
  const { signupPausedUntil: _cleared, ...rest } = state;
  return {
    ...rest,
    birthDate,
    safety: band === 'adult' ? ADULT_DEFAULTS : TEEN_DEFAULTS,
    roles: state.roles.filter((membership) => allowed.includes(membership.role)),
  };
}

export function isSignupPaused(state: AccountState, now = new Date()) {
  return Boolean(state.signupPausedUntil && new Date(state.signupPausedUntil).getTime() > now.getTime());
}

/**
 * Set the member's chosen roles. Enthusiast is always kept; new professional or business
 * roles start pending verification; roles already held keep their status.
 */
export function chooseRoles(state: AccountState, roles: Role[], now = new Date()): AccountState {
  const band = state.birthDate ? ageBand(state.birthDate, now) : 'teen';
  const allowed = allowedRoles(band);
  const wanted = new Set<Role>(['enthusiast', ...roles.filter((role) => allowed.includes(role))]);
  const kept = state.roles.filter((membership) => wanted.has(membership.role));
  const added = [...wanted]
    .filter((role) => !kept.some((membership) => membership.role === role))
    .map((role): RoleMembership => ({ role, status: ROLE_INFO[role].requiresVerification ? 'pending_verification' : 'active', requestedAt: now.toISOString() }));
  return { ...state, roles: ROLES.flatMap((role) => [...kept, ...added].filter((membership) => membership.role === role)) };
}

/** Professional or business tools are available only to verified (or non-gated) roles. */
export function canUseRoleTools(membership: RoleMembership) {
  return membership.status === 'verified' || (membership.status === 'active' && !ROLE_INFO[membership.role].requiresVerification);
}

/** A gated role still waiting for its setup form. */
export function needsSetup(membership: RoleMembership) {
  return ROLE_INFO[membership.role].requiresVerification && !membership.setup && membership.status !== 'verified';
}

/**
 * Save a role's setup and open (or replace) its verification request. Verified roles keep
 * their status; a rejected role reapplies and becomes pending again.
 */
export function submitRoleSetup(state: AccountState, setup: RoleSetup, now = new Date()): { state: AccountState; errors?: Record<string, string | undefined> } {
  const errors = validateRoleSetup(setup);
  if (Object.keys(errors).length) return { state, errors };
  const membership = state.roles.find((item) => item.role === setup.role);
  if (!membership) return { state, errors: { role: 'Add this role before setting it up.' } };
  const verification = membership.status === 'verified' ? membership.verification : chooseVerification(verificationInputFor(setup), now);
  const updated: RoleMembership = {
    ...membership,
    setup,
    verification,
    organizationId: setup.role === 'brand' || setup.role === 'retailer' ? setup.organizationId : undefined,
    status: membership.status === 'verified' ? 'verified' : 'pending_verification',
  };
  if (!updated.organizationId) delete updated.organizationId;
  if (!updated.verification) delete updated.verification;
  return { state: { ...state, roles: state.roles.map((item) => (item.role === setup.role ? updated : item)) } };
}

/** The server's view of an application, as returned by the verification API. */
export type ServerApplicationView = { id: string; status: VerificationRequest['status']; method: VerificationRequest['method']; reason: string; codeExpiresAt?: string };

/**
 * Apply the server's view of a role's application: it is the authority on method, status and
 * reason. Approval verifies the role; rejection marks it so the member can reapply.
 */
export function applyServerApplication(state: AccountState, role: Role, view: ServerApplicationView, applicantToken?: string, now = new Date()): AccountState {
  return {
    ...state,
    roles: state.roles.map((membership) => {
      if (membership.role !== role || !membership.verification) return membership;
      const verification: VerificationRequest = {
        ...membership.verification,
        applicationId: view.id,
        method: view.method,
        status: view.status,
        reason: view.reason,
        ...(applicantToken ? { applicantToken } : {}),
      };
      if (view.codeExpiresAt) verification.codeExpiresAt = view.codeExpiresAt;
      else delete verification.codeExpiresAt;
      const status: RoleStatus = view.status === 'approved' ? 'verified' : view.status === 'rejected' ? 'rejected' : membership.status;
      return { ...membership, verification, status, ...(status !== membership.status ? { decidedAt: now.toISOString() } : {}) };
    }),
  };
}

export const ROLE_STATUS_LABELS: Record<RoleStatus, string> = {
  active: 'Active',
  pending_verification: 'Pending verification',
  verified: 'Verified',
  rejected: 'Not approved',
  revoked: 'Verification removed',
};

export function completeOnboarding(state: AccountState, now = new Date()): AccountState {
  return { ...state, onboardingCompletedAt: state.onboardingCompletedAt ?? now.toISOString() };
}

const STORAGE_VERSION = 1;

export function serializeAccount(state: AccountState) {
  return JSON.stringify({ version: STORAGE_VERSION, ...state });
}

export function parseAccount(serialized: string | null, now = new Date()): AccountState {
  if (!serialized) return newAccount(now);
  try {
    const parsed = JSON.parse(serialized) as Partial<AccountState> & { version?: number };
    if (parsed.version !== STORAGE_VERSION || !Array.isArray(parsed.roles) || !parsed.safety) return newAccount(now);
    const state: AccountState = { roles: parsed.roles, safety: parsed.safety };
    if (typeof parsed.birthDate === 'string') state.birthDate = parsed.birthDate;
    if (typeof parsed.onboardingCompletedAt === 'string') state.onboardingCompletedAt = parsed.onboardingCompletedAt;
    if (typeof parsed.signupPausedUntil === 'string') state.signupPausedUntil = parsed.signupPausedUntil;
    return state;
  } catch {
    return newAccount(now);
  }
}
