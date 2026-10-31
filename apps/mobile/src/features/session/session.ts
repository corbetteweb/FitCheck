import * as A from '../account/account.ts';

/**
 * Wearence accounts on the device (docs/accounts.md, phase 1). The API holds the account;
 * the device holds the session and, as before, the member's outfits and settings.
 */

/** The member's own account, as the API returns it. */
export type MemberAccount = {
  id: string;
  email: string;
  emailVerified: boolean;
  displayName?: string;
  ageBand: A.AgeBand;
  birthDate: string;
  countryCode?: string;
  /** Masked, e.g. +15•••••••67. */
  phone?: string;
  createdAt: string;
  analyticsOptIn: boolean;
  devices: MemberDevice[];
};

export type MemberDevice = { id: string; name: string; createdAt: string; lastUsedAt: string; current: boolean };

export type SessionTokens = { accessToken: string; accessExpiresAt: string; refreshToken: string; refreshExpiresAt: string; sessionId: string };

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;
const PHONE = /^\+[1-9][0-9]{7,14}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SignUpInput = { email: string; password: string; birthDate?: string; countryCode?: string; phone: string; displayName: string };
export type SignUpField = 'email' | 'password' | 'birthDate' | 'countryCode' | 'phone';

/** "+1 (555) 123-4567" → "+15551234567". Empty stays empty. */
export function normalisePhone(value: string) {
  return value.trim().replace(/[\s().-]/g, '');
}

export function normaliseEmail(value: string) {
  return value.trim().toLowerCase();
}

/**
 * Problems with a sign-up form, checked on the device first so people see them at once. The
 * API checks the same things again (and also refuses common passwords).
 */
export function signUpProblems(input: SignUpInput): Partial<Record<SignUpField, string>> {
  const problems: Partial<Record<SignUpField, string>> = {};
  const email = normaliseEmail(input.email);
  if (!EMAIL.test(email) || email.length > 254) problems.email = 'Enter a valid email address.';
  if (input.password.length < PASSWORD_MIN) problems.password = `Use at least ${PASSWORD_MIN} characters. A few unrelated words work well.`;
  else if (input.password.length > PASSWORD_MAX) problems.password = `Use at most ${PASSWORD_MAX} characters.`;
  if (!input.birthDate) problems.birthDate = 'Enter your date of birth.';
  if (!input.countryCode) problems.countryCode = 'Choose where you live.';
  const phone = normalisePhone(input.phone);
  if (phone && !PHONE.test(phone)) problems.phone = 'Enter your phone number with its country code, like +1 555 123 4567.';
  return problems;
}

/**
 * The device's account once a member signs in. A device used before accounts existed keeps
 * its outfits and roles: they become this member's. The server is the authority on birth
 * date and country, so age protections follow the account, not the device.
 */
export function accountForMember(local: A.AccountState, member: MemberAccount, now = new Date()): A.AccountState {
  const dated = A.setBirthDate({ ...local, memberId: member.id }, member.birthDate, now, member.countryCode);
  const displayName = local.displayName ?? member.displayName;
  return displayName ? { ...dated, displayName } : dated;
}

/** Whether the device's saved content belongs to someone other than this member. */
export function belongsToSomeoneElse(local: A.AccountState, memberId: string) {
  return Boolean(local.memberId && local.memberId !== memberId);
}

/** Whether an access token should be renewed before use (a minute early, for clock drift). */
export function needsRefresh(tokens: Pick<SessionTokens, 'accessExpiresAt'>, now = new Date()) {
  return new Date(tokens.accessExpiresAt).getTime() - 60_000 <= now.getTime();
}

/** A short device name for the member's device list. */
export function deviceName(os: string) {
  if (os === 'ios') return 'iPhone or iPad';
  if (os === 'android') return 'Android device';
  if (os === 'web') return 'Web browser';
  return 'This device';
}
