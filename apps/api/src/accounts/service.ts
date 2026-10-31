import { ageBand, minimumAgeFor } from '@fitcheck/safety';
import { isValidEmail } from '@fitcheck/verification';

import { ApiError } from '../http.ts';
import { Collection } from '../storage/collection.ts';
import type { EmailSender } from '../verification/email.ts';
import { generateCode, generateSalt, generateToken, hashSecret, matchesHash } from '../verification/secrets.ts';
import { burnPasswordCheck, hashPassword, passwordProblem, verifyPassword } from './passwords.ts';

/**
 * Wearence accounts (docs/accounts.md, phase 1): sign up with email and password, confirm the
 * email with a code, and sign in on a new device with password plus an emailed code. Each
 * device gets its own session; the app keeps the refresh token in secure storage that only
 * opens with the device's fingerprint, face or PIN.
 */
export type Session = {
  id: string;
  name: string;
  accessHash: string;
  accessExpiresAt: string;
  refreshHash: string;
  refreshExpiresAt: string;
  createdAt: string;
  lastUsedAt: string;
};

type PendingCode = { hash: string; salt: string; purpose: 'verify' | 'sign_in'; expiresAt: string; attempts: number; sentAt: string[] };

export type Account = {
  id: string;
  email: string;
  emailVerified: boolean;
  passwordHash: string;
  /** Private: only used to work out the age band. */
  birthDate: string;
  countryCode?: string;
  /** Collected now, confirmed by SMS once a provider is chosen (docs/accounts.md). */
  phone?: string;
  displayName?: string;
  createdAt: string;
  updatedAt: string;
  failedSignIns: number;
  lockedUntil?: string;
  code?: PendingCode;
  sessions: Session[];
  deletionRequestedAt?: string;
  /** Explicit adult opt-in for privacy-safe cross-product product analytics. Defaults off. */
  analyticsOptIn?: boolean;
  analyticsRevokedAt?: string;
};

export const ACCOUNTS_COLLECTION = 'accounts';

export const ACCOUNT_POLICY = {
  codeTtlMinutes: 15,
  maxCodeAttempts: 5,
  resendCooldownSeconds: 60,
  maxCodesPerHour: 5,
  maxFailedSignIns: 10,
  lockMinutes: 15,
  accessTokenMinutes: 60,
  refreshTokenDays: 180,
  deletionGraceDays: 30,
};

export class AccountError extends ApiError {}

const INVALID_SIGN_IN = () => new AccountError(401, 'invalid_credentials', 'That email and password do not match an account.');
const MAX_NAME = 60;
const PHONE = /^\+[1-9][0-9]{7,14}$/;

const clean = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const normaliseEmail = (value: unknown) => clean(value, 254).toLowerCase();

function newId(prefix: string) {
  return `${prefix}_${generateToken().slice(0, 16)}`;
}

/**
 * What the member sees about their own account. No hashes, codes or tokens. The birth date is
 * returned only to its owner, so a newly signed-in device applies the right age protections.
 */
export function accountView(account: Account, currentSessionId?: string, now = new Date()) {
  return {
    id: account.id,
    email: account.email,
    emailVerified: account.emailVerified,
    displayName: account.displayName,
    ageBand: ageBand(account.birthDate, now, minimumAgeFor(account.countryCode)),
    birthDate: account.birthDate,
    countryCode: account.countryCode,
    phone: account.phone ? `${account.phone.slice(0, 3)}${'•'.repeat(Math.max(0, account.phone.length - 5))}${account.phone.slice(-2)}` : undefined,
    createdAt: account.createdAt,
    analyticsOptIn: account.analyticsOptIn === true,
    devices: account.sessions.map((session) => ({ id: session.id, name: session.name, createdAt: session.createdAt, lastUsedAt: session.lastUsedAt, current: session.id === currentSessionId })),
  };
}

export type SessionTokens = { accessToken: string; accessExpiresAt: string; refreshToken: string; refreshExpiresAt: string; sessionId: string };

export class AccountService {
  private readonly accounts: Collection<Account>;
  private readonly email: EmailSender;
  private readonly clock: () => Date;
  private readonly policy: typeof ACCOUNT_POLICY;

  constructor(email: EmailSender, clock: () => Date = () => new Date(), accounts = new Collection<Account>(ACCOUNTS_COLLECTION), policy = ACCOUNT_POLICY) {
    this.email = email;
    this.clock = clock;
    this.accounts = accounts;
    this.policy = policy;
  }

  load() {
    return this.accounts.load();
  }

  flush() {
    return this.accounts.flush();
  }

  private now() {
    return this.clock();
  }

  private save(account: Account) {
    account.updatedAt = this.now().toISOString();
    this.accounts.set(account);
  }

  private byEmail(email: string) {
    for (const account of this.accounts.values()) if (account.email === email) return account;
    return undefined;
  }

  // ---- Codes ----

  private async sendCode(account: Account, purpose: PendingCode['purpose']) {
    const now = this.now();
    const sentAt = (account.code?.sentAt ?? []).filter((at) => now.getTime() - new Date(at).getTime() < 3_600_000);
    const last = sentAt.at(-1);
    if (last && now.getTime() - new Date(last).getTime() < this.policy.resendCooldownSeconds * 1000) {
      const wait = Math.ceil((this.policy.resendCooldownSeconds * 1000 - (now.getTime() - new Date(last).getTime())) / 1000);
      throw new AccountError(429, 'resend_too_soon', `Wait ${wait} seconds before asking for another code.`, wait);
    }
    if (sentAt.length >= this.policy.maxCodesPerHour) throw new AccountError(429, 'too_many_codes', 'Too many codes were sent. Try again in an hour.', 3600);
    const code = generateCode();
    const salt = generateSalt();
    account.code = { hash: hashSecret(code, salt), salt, purpose, expiresAt: new Date(now.getTime() + this.policy.codeTtlMinutes * 60_000).toISOString(), attempts: 0, sentAt: [...sentAt, now.toISOString()] };
    this.save(account);
    await this.email.send({
      to: account.email,
      subject: purpose === 'verify' ? 'Confirm your Wearence account' : 'Your Wearence sign-in code',
      text: `Your code is ${code}. It expires in ${this.policy.codeTtlMinutes} minutes.\n\nIf you did not ${purpose === 'verify' ? 'create a Wearence account' : 'try to sign in to Wearence'}, ignore this email${purpose === 'sign_in' ? ' and consider changing your password' : ''}.`,
    });
  }

  // ---- Sign up ----

  /**
   * Start an account. The answer is the same whether or not the email is already used, so
   * sign-up cannot be used to find out who has an account; the owner of an existing account
   * is emailed instead.
   */
  async create(input: Record<string, unknown>) {
    const email = normaliseEmail(input.email);
    if (!isValidEmail(email)) throw new AccountError(400, 'invalid_email', 'Enter a valid email address.');
    const problem = passwordProblem(input.password, email);
    if (problem) throw new AccountError(400, 'weak_password', problem);
    const birthDate = clean(input.birthDate, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate) || Number.isNaN(Date.parse(birthDate))) throw new AccountError(400, 'invalid_birth_date', 'Enter your date of birth.');
    const countryCode = clean(input.countryCode, 5).toUpperCase() || undefined;
    let band: string;
    try {
      band = ageBand(birthDate, this.now(), minimumAgeFor(countryCode));
    } catch {
      throw new AccountError(400, 'invalid_birth_date', 'Enter your date of birth.');
    }
    // Under the minimum age: nothing is stored. Children join through a parent (docs/accounts.md).
    if (band === 'under_minimum') throw new AccountError(403, 'under_minimum', 'You can join Wearence through a parent or guardian.');
    const phone = clean(input.phone, 20).replace(/[\s()-]/g, '');
    if (phone && !PHONE.test(phone)) throw new AccountError(400, 'invalid_phone', 'Enter your phone number with its country code, like +1 555 123 4567.');

    const existing = this.byEmail(email);
    // An account being deleted keeps its email until it is erased; the answer stays the same.
    if (existing?.deletionRequestedAt) return { status: 'code_sent' as const };
    if (existing?.emailVerified) {
      await this.email.send({ to: email, subject: 'Someone tried to create a Wearence account with your email', text: 'You already have a Wearence account with this email. If this was you, sign in instead. If not, you can ignore this email.' });
      return { status: 'code_sent' as const };
    }
    const at = this.now().toISOString();
    const account: Account = existing && !existing.emailVerified
      ? { ...existing, passwordHash: await hashPassword(input.password as string), birthDate, countryCode, phone: phone || undefined, displayName: clean(input.displayName, MAX_NAME) || undefined }
      : {
        id: newId('acct'),
        email,
        emailVerified: false,
        passwordHash: await hashPassword(input.password as string),
        birthDate,
        countryCode,
        phone: phone || undefined,
        displayName: clean(input.displayName, MAX_NAME) || undefined,
        createdAt: at,
        updatedAt: at,
        failedSignIns: 0,
        sessions: [],
      };
    this.save(account);
    await this.sendCode(account, 'verify');
    return { status: 'code_sent' as const };
  }

  async resendCode(input: Record<string, unknown>) {
    const account = this.byEmail(normaliseEmail(input.email));
    // Same answer for unknown emails, so this cannot be used to find accounts.
    if (account && account.code && !account.deletionRequestedAt) await this.sendCode(account, account.code.purpose);
    return { status: 'code_sent' as const };
  }

  // ---- Sign in ----

  /** Step 1 on a new device: email and password. A code is then emailed. */
  async signIn(input: Record<string, unknown>) {
    const email = normaliseEmail(input.email);
    const password = typeof input.password === 'string' ? input.password : '';
    const account = this.byEmail(email);
    if (!account) {
      await burnPasswordCheck(password);
      throw INVALID_SIGN_IN();
    }
    const now = this.now();
    if (account.lockedUntil && new Date(account.lockedUntil) > now) {
      const wait = Math.ceil((new Date(account.lockedUntil).getTime() - now.getTime()) / 1000);
      throw new AccountError(429, 'account_locked', 'Too many attempts. Try again in a few minutes.', wait);
    }
    if (!(await verifyPassword(password, account.passwordHash))) {
      account.failedSignIns += 1;
      if (account.failedSignIns >= this.policy.maxFailedSignIns) {
        account.lockedUntil = new Date(now.getTime() + this.policy.lockMinutes * 60_000).toISOString();
        account.failedSignIns = 0;
      }
      this.save(account);
      throw INVALID_SIGN_IN();
    }
    if (account.deletionRequestedAt) throw new AccountError(410, 'account_deleted', 'This account is being deleted. Contact support@atinuda.io within 30 days to keep it.');
    account.failedSignIns = 0;
    delete account.lockedUntil;
    await this.sendCode(account, account.emailVerified ? 'sign_in' : 'verify');
    return { status: 'code_sent' as const };
  }

  /** Step 2 (and confirming a new account's email): the emailed code starts a device session. */
  confirm(input: Record<string, unknown>) {
    const account = this.byEmail(normaliseEmail(input.email));
    const code = clean(input.code, 12).replace(/\s/g, '');
    const pending = account?.code;
    if (!account || !pending || account.deletionRequestedAt) throw new AccountError(400, 'invalid_code', 'That code is not right. Check the latest email, or ask for a new code.');
    if (new Date(pending.expiresAt) < this.now()) throw new AccountError(400, 'code_expired', 'That code has expired. Ask for a new one.');
    if (pending.attempts >= this.policy.maxCodeAttempts) throw new AccountError(429, 'too_many_attempts', 'Too many wrong codes. Ask for a new one.');
    if (!matchesHash(code, pending.hash, pending.salt)) {
      pending.attempts += 1;
      this.save(account);
      throw new AccountError(400, 'invalid_code', 'That code is not right. Check the latest email, or ask for a new code.');
    }
    delete account.code;
    if (pending.purpose === 'verify') account.emailVerified = true;
    const tokens = this.startSession(account, clean(input.deviceName, 60) || 'This device');
    return { tokens, account: accountView(account, tokens.sessionId, this.now()) };
  }

  private startSession(account: Account, name: string): SessionTokens {
    const now = this.now();
    // Drop sessions whose refresh token has run out, so the device list stays current.
    account.sessions = account.sessions.filter((item) => new Date(item.refreshExpiresAt) >= now);
    const session: Session = { id: newId('sess'), name, accessHash: '', accessExpiresAt: '', refreshHash: '', refreshExpiresAt: '', createdAt: now.toISOString(), lastUsedAt: now.toISOString() };
    account.sessions.push(session);
    return this.issue(account, session);
  }

  private issue(account: Account, session: Session): SessionTokens {
    const now = this.now();
    const accessToken = generateToken();
    const refreshToken = generateToken();
    session.accessHash = hashSecret(accessToken);
    session.accessExpiresAt = new Date(now.getTime() + this.policy.accessTokenMinutes * 60_000).toISOString();
    session.refreshHash = hashSecret(refreshToken);
    session.refreshExpiresAt = new Date(now.getTime() + this.policy.refreshTokenDays * 86_400_000).toISOString();
    session.lastUsedAt = now.toISOString();
    this.save(account);
    return { accessToken, accessExpiresAt: session.accessExpiresAt, refreshToken, refreshExpiresAt: session.refreshExpiresAt, sessionId: session.id };
  }

  private findSession(hash: string, field: 'accessHash' | 'refreshHash') {
    for (const account of this.accounts.values()) {
      const session = account.sessions.find((item) => item[field] === hash);
      if (session) return { account, session };
    }
    return undefined;
  }

  /** Unlock on a known device: the refresh token (released by fingerprint, face or PIN) is swapped for new tokens. */
  refresh(input: Record<string, unknown>) {
    const token = clean(input.refreshToken, 200);
    const found = token ? this.findSession(hashSecret(token), 'refreshHash') : undefined;
    if (!found || new Date(found.session.refreshExpiresAt) < this.now() || found.account.deletionRequestedAt) {
      throw new AccountError(401, 'session_expired', 'Sign in again on this device.');
    }
    const tokens = this.issue(found.account, found.session);
    return { tokens, account: accountView(found.account, found.session.id, this.now()) };
  }

  /** The account and session behind an access token, or a 401. */
  authenticate(accessToken: string | undefined) {
    const found = accessToken ? this.findSession(hashSecret(accessToken), 'accessHash') : undefined;
    if (!found || new Date(found.session.accessExpiresAt) < this.now() || found.account.deletionRequestedAt) throw new AccountError(401, 'unauthorized', 'Sign in to continue.');
    return found;
  }

  /** Rechecked immediately before every outbox attempt, including retries. */
  permitsAnalytics(actorRef: string, occurredAt: string): boolean {
    const account = this.accounts.get(actorRef.replace(/^member:/, ''));
    return Boolean(account && actorRef === 'member:' + account.id &&
      account.emailVerified && account.analyticsOptIn === true && !account.deletionRequestedAt &&
      ageBand(account.birthDate, this.now(), minimumAgeFor(account.countryCode)) === 'adult' &&
      (!account.analyticsRevokedAt || Date.parse(occurredAt) > Date.parse(account.analyticsRevokedAt)));
  }

  // ---- Signed in ----

  update(account: Account, input: Record<string, unknown>) {
    if ('analyticsOptIn' in input) {
      if (typeof input.analyticsOptIn !== 'boolean') throw new AccountError(400, 'invalid_analytics_consent', 'Analytics preference must be on or off.');
      if (ageBand(account.birthDate, this.now(), minimumAgeFor(account.countryCode)) !== 'adult' && input.analyticsOptIn) throw new AccountError(403, 'analytics_not_available', 'Product analytics is not available for this account.');
      account.analyticsOptIn = input.analyticsOptIn;
      if (!input.analyticsOptIn) account.analyticsRevokedAt = this.now().toISOString();
    }
    if ('displayName' in input) account.displayName = clean(input.displayName, MAX_NAME) || undefined;
    if ('phone' in input) {
      const phone = clean(input.phone, 20).replace(/[\s()-]/g, '');
      if (phone && !PHONE.test(phone)) throw new AccountError(400, 'invalid_phone', 'Enter your phone number with its country code, like +1 555 123 4567.');
      account.phone = phone || undefined;
    }
    this.save(account);
    return account;
  }

  signOut(account: Account, sessionId: string) {
    account.sessions = account.sessions.filter((session) => session.id !== sessionId);
    this.save(account);
  }

  signOutEverywhere(account: Account) {
    account.sessions = [];
    this.save(account);
  }

  /**
   * Delete the account from the server (docs/accounts.md): needs the password, signs out
   * every device at once, and erases the record after the grace period.
   */
  async requestDeletion(account: Account, password: unknown) {
    if (typeof password !== 'string' || !(await verifyPassword(password, account.passwordHash))) throw new AccountError(403, 'wrong_password', 'That password is not right.');
    account.deletionRequestedAt = this.now().toISOString();
    account.sessions = [];
    this.save(account);
    await this.email.send({
      to: account.email,
      subject: 'Your Wearence account will be deleted',
      text: `Your Wearence account will be deleted in ${this.policy.deletionGraceDays} days, and you have been signed out everywhere. To keep it, contact support@atinuda.io before then.\n\nOutfits and photos on your devices and in your own cloud backups are not affected; delete them there if you want to.`,
    });
  }

  /** Erase accounts whose grace period has ended. Returns how many were erased. */
  purgeDeleted() {
    const cutoff = this.now().getTime() - this.policy.deletionGraceDays * 86_400_000;
    let removed = 0;
    for (const account of [...this.accounts.values()]) {
      if (account.deletionRequestedAt && new Date(account.deletionRequestedAt).getTime() < cutoff) {
        this.accounts.delete(account.id);
        removed += 1;
      }
    }
    return removed;
  }
}
