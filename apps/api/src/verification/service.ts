import { chooseVerification, emailDomain, isValidEmail, isValidWebsite, type VerificationMethod } from '@fitcheck/verification';

import { ApiError } from '../http.ts';

import type { EmailSender } from './email.ts';
import { generateCode, generateSalt, generateToken, hashSecret, matchesHash } from './secrets.ts';

export const VERIFIABLE_ROLES = ['stylist', 'maker', 'brand', 'retailer'] as const;
export type VerifiableRole = (typeof VERIFIABLE_ROLES)[number];
export type ApplicationStatus = 'awaiting_code' | 'pending_review' | 'approved' | 'rejected';

export type AuditEntry = { at: string; actor: string; action: string; detail?: string };

export type Application = {
  id: string;
  role: VerifiableRole;
  organizationId?: string;
  proposedName?: string;
  website?: string;
  workEmail?: string;
  evidenceLinks: string[];
  note?: string;
  method: VerificationMethod;
  status: ApplicationStatus;
  reason: string;
  createdAt: string;
  updatedAt: string;
  /** Review target for manual applications. */
  dueAt?: string;
  applicantTokenHash: string;
  code?: { hash: string; salt: string; expiresAt: string; attempts: number; sentAt: string[] };
  decision?: { by: string; at: string; outcome: 'approved' | 'rejected'; reason?: string };
  audit: AuditEntry[];
};

export type VerificationPolicy = {
  codeTtlMinutes: number;
  maxCodeAttempts: number;
  resendCooldownSeconds: number;
  maxSendsPerHour: number;
  /** Decided 2026-10-04: manual reviews within 2 business days (docs/persona-onboarding.md). */
  reviewTargetBusinessDays: number;
};

export const DEFAULT_POLICY: VerificationPolicy = { codeTtlMinutes: 15, maxCodeAttempts: 5, resendCooldownSeconds: 60, maxSendsPerHour: 5, reviewTargetBusinessDays: 2 };

/** Who is told when an application needs a person to review it (verify@atinuda.io). */
export type ReviewAlerts = { to: string; reviewUrl: string };

/** The same time of day `days` working days later, skipping Saturdays and Sundays (UTC). */
export function addBusinessDays(from: Date, days: number) {
  const due = new Date(from.getTime());
  let added = 0;
  while (added < days) {
    due.setUTCDate(due.getUTCDate() + 1);
    const weekday = due.getUTCDay();
    if (weekday !== 0 && weekday !== 6) added += 1;
  }
  return due;
}

/** Verification failures; an ApiError so the server answers them like any other. */
export class VerificationError extends ApiError {}

export type NewApplication = {
  role: string;
  organizationId?: string;
  proposedName?: string;
  website?: string;
  workEmail?: string;
  evidenceLinks?: string[];
  note?: string;
  preferManual?: boolean;
};

const MAX_TEXT = 300;
const MAX_LINKS = 5;

function clean(value: unknown, max = MAX_TEXT) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined;
}

function maskEmail(email?: string) {
  if (!email) return undefined;
  const [local, domain] = email.split('@');
  return `${local.slice(0, 1)}${'•'.repeat(Math.max(1, local.length - 1))}@${domain}`;
}

/** What an applicant may see about their own application: no hashes, tokens or reviewer notes. */
export function applicantView(application: Application) {
  return {
    id: application.id,
    role: application.role,
    method: application.method,
    status: application.status,
    reason: application.status === 'rejected' && application.decision?.reason ? application.decision.reason : application.reason,
    workEmail: maskEmail(application.workEmail),
    codeExpiresAt: application.status === 'awaiting_code' ? application.code?.expiresAt : undefined,
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  };
}

/** What reviewers see: everything except secrets. */
export function reviewerView(application: Application, now: Date) {
  const { applicantTokenHash: _token, code, ...rest } = application;
  return { ...rest, codeSends: code?.sentAt.length ?? 0, overdue: Boolean(application.dueAt && application.status === 'pending_review' && new Date(application.dueAt) < now) };
}

/**
 * Role verification: re-runs the shared rules on the server (never trusting the app),
 * sends one-time codes for matching work emails, and keeps a review queue with an audit
 * trail for everything else.
 */
export class VerificationService {
  private readonly applications = new Map<string, Application>();
  private sequence = 0;

  private readonly email: EmailSender;
  private readonly policy: VerificationPolicy;
  private readonly clock: () => Date;
  private readonly reviewAlerts?: ReviewAlerts;

  constructor(email: EmailSender, policy: VerificationPolicy = DEFAULT_POLICY, clock: () => Date = () => new Date(), reviewAlerts?: ReviewAlerts) {
    this.email = email;
    this.policy = policy;
    this.clock = clock;
    this.reviewAlerts = reviewAlerts;
  }

  /**
   * Tell the review team an application is waiting. Only the role, organisation and due
   * time are sent; the details are in the review page. A failed email never blocks the
   * application, and is recorded in its audit trail.
   */
  private async notifyReviewers(application: Application) {
    if (!this.reviewAlerts) return;
    const organisation = application.proposedName ? `${application.proposedName} (new, not in the catalog)` : application.organizationId;
    try {
      await this.email.send({
        to: this.reviewAlerts.to,
        subject: `[FitCheck] ${application.role} verification to review`,
        text: [
          `A ${application.role} application needs review.`,
          `Application: ${application.id}`,
          ...(organisation ? [`Organisation: ${organisation}`] : []),
          `Why it needs a person: ${application.reason}`,
          `Review by: ${application.dueAt}`,
          '',
          `Review it at ${this.reviewAlerts.reviewUrl}`,
        ].join('\n'),
      });
      this.log(application, 'system', 'review_alert_sent', this.reviewAlerts.to);
    } catch (error) {
      this.log(application, 'system', 'review_alert_failed', error instanceof Error ? error.message.slice(0, 200) : 'unknown error');
    }
  }

  private now() {
    return this.clock();
  }

  private log(application: Application, actor: string, action: string, detail?: string) {
    const at = this.now().toISOString();
    application.audit.push({ at, actor, action, ...(detail ? { detail } : {}) });
    application.updatedAt = at;
  }

  private toManual(application: Application, reason: string) {
    application.method = 'manual';
    application.status = 'pending_review';
    application.reason = reason;
    application.dueAt = addBusinessDays(this.now(), this.policy.reviewTargetBusinessDays).toISOString();
    delete application.code;
  }

  private async sendCode(application: Application) {
    if (!application.workEmail) throw new VerificationError(409, 'no_email', 'This application has no work email.');
    const now = this.now();
    const sentAt = application.code?.sentAt ?? [];
    const recent = sentAt.filter((at) => now.getTime() - new Date(at).getTime() < 3_600_000);
    const last = sentAt.at(-1);
    if (last && now.getTime() - new Date(last).getTime() < this.policy.resendCooldownSeconds * 1000) {
      const wait = Math.ceil((this.policy.resendCooldownSeconds * 1000 - (now.getTime() - new Date(last).getTime())) / 1000);
      throw new VerificationError(429, 'resend_too_soon', `Wait ${wait} seconds before asking for another code.`, wait);
    }
    if (recent.length >= this.policy.maxSendsPerHour) throw new VerificationError(429, 'too_many_codes', 'Too many codes were sent. Try again in an hour, or ask for a manual review.', 3600);

    const code = generateCode();
    const salt = generateSalt();
    application.code = { hash: hashSecret(code, salt), salt, expiresAt: new Date(now.getTime() + this.policy.codeTtlMinutes * 60_000).toISOString(), attempts: 0, sentAt: [...recent, now.toISOString()] };
    await this.email.send({
      to: application.workEmail,
      subject: 'Your verification code',
      text: `Your code is ${code}. It expires in ${this.policy.codeTtlMinutes} minutes. If you did not ask for this, you can ignore this email.`,
    });
    this.log(application, 'system', 'code_sent', `to ${emailDomain(application.workEmail)}`);
  }

  async create(input: NewApplication): Promise<{ application: Application; applicantToken: string }> {
    if (!VERIFIABLE_ROLES.includes(input.role as VerifiableRole)) throw new VerificationError(400, 'invalid_role', `role must be one of: ${VERIFIABLE_ROLES.join(', ')}`);
    const role = input.role as VerifiableRole;
    const website = clean(input.website);
    const workEmail = clean(input.workEmail)?.toLowerCase();
    const evidenceLinks = (Array.isArray(input.evidenceLinks) ? input.evidenceLinks : []).map((link) => clean(link)).filter((link): link is string => Boolean(link));
    if (website && !isValidWebsite(website)) throw new VerificationError(400, 'invalid_website', 'website must be a web address.');
    if (workEmail && !isValidEmail(workEmail)) throw new VerificationError(400, 'invalid_email', 'workEmail must be an email address.');
    if (evidenceLinks.length > MAX_LINKS || evidenceLinks.some((link) => !isValidWebsite(link))) throw new VerificationError(400, 'invalid_links', `evidenceLinks must be up to ${MAX_LINKS} web addresses.`);
    if ((role === 'brand' || role === 'retailer') && !clean(input.organizationId) && !clean(input.proposedName)) {
      throw new VerificationError(400, 'missing_organization', 'organizationId or proposedName is required for brand and retailer roles.');
    }

    // Stylists and makers are always reviewed with their links; organizations may use email.
    const decision = chooseVerification({ website, workEmail: role === 'brand' || role === 'retailer' ? workEmail : undefined, evidenceLinks, preferManual: input.preferManual === true }, this.now());
    const createdAt = this.now().toISOString();
    const applicantToken = generateToken();
    this.sequence += 1;
    const application: Application = {
      id: `app_${Date.parse(createdAt).toString(36)}${this.sequence.toString(36).padStart(3, '0')}`,
      role,
      ...(clean(input.organizationId) ? { organizationId: clean(input.organizationId) } : {}),
      ...(clean(input.proposedName) ? { proposedName: clean(input.proposedName) } : {}),
      ...(website ? { website } : {}),
      ...(workEmail ? { workEmail } : {}),
      evidenceLinks,
      ...(clean(input.note, 1000) ? { note: clean(input.note, 1000) } : {}),
      method: decision.method,
      status: decision.status === 'awaiting_code' ? 'awaiting_code' : 'pending_review',
      reason: decision.reason,
      createdAt,
      updatedAt: createdAt,
      applicantTokenHash: hashSecret(applicantToken),
      audit: [],
    };
    this.log(application, 'applicant', 'created', `${application.method} for ${role}`);
    if (application.status === 'awaiting_code') await this.sendCode(application);
    else this.toManual(application, application.reason);
    this.applications.set(application.id, application);
    if (application.status === 'pending_review') void this.notifyReviewers(application);
    return { application, applicantToken };
  }

  /** The application, if this token belongs to its applicant. */
  forApplicant(id: string, token: string | undefined) {
    const application = this.applications.get(id);
    if (!application || !token || !matchesHash(token, application.applicantTokenHash)) throw new VerificationError(404, 'not_found', 'Application not found.');
    return application;
  }

  async resendCode(id: string, token: string | undefined) {
    const application = this.forApplicant(id, token);
    if (application.status !== 'awaiting_code') throw new VerificationError(409, 'not_awaiting_code', 'This application is not waiting for a code.');
    await this.sendCode(application);
    return application;
  }

  confirmCode(id: string, token: string | undefined, code: unknown) {
    const application = this.forApplicant(id, token);
    if (application.status !== 'awaiting_code' || !application.code) throw new VerificationError(409, 'not_awaiting_code', 'This application is not waiting for a code.');
    if (new Date(application.code.expiresAt) < this.now()) throw new VerificationError(410, 'code_expired', 'That code has expired. Ask for a new one.');
    if (typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) throw new VerificationError(400, 'invalid_code_format', 'Enter the 6-digit code from the email.');

    if (!matchesHash(code.trim(), application.code.hash, application.code.salt)) {
      application.code.attempts += 1;
      this.log(application, 'applicant', 'code_incorrect', `attempt ${application.code.attempts}`);
      if (application.code.attempts >= this.policy.maxCodeAttempts) {
        this.toManual(application, 'Too many incorrect codes, so our team will review your application instead.');
        this.log(application, 'system', 'moved_to_review', 'too many incorrect codes');
        void this.notifyReviewers(application);
        throw new VerificationError(423, 'moved_to_review', application.reason);
      }
      const left = this.policy.maxCodeAttempts - application.code.attempts;
      throw new VerificationError(400, 'code_incorrect', `That code is not right. ${left} ${left === 1 ? 'try' : 'tries'} left.`);
    }

    application.status = 'approved';
    application.reason = 'Your work email was confirmed.';
    application.decision = { by: 'email_code', at: this.now().toISOString(), outcome: 'approved' };
    delete application.code;
    this.log(application, 'applicant', 'code_confirmed');
    return application;
  }

  /** Manual review queue, oldest first; overdue applications are flagged. */
  queue(status: ApplicationStatus = 'pending_review') {
    return [...this.applications.values()].filter((item) => item.status === status).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  get(id: string) {
    const application = this.applications.get(id);
    if (!application) throw new VerificationError(404, 'not_found', 'Application not found.');
    return application;
  }

  decide(id: string, reviewer: string, outcome: unknown, reason: unknown) {
    const application = this.get(id);
    if (outcome !== 'approved' && outcome !== 'rejected') throw new VerificationError(400, 'invalid_outcome', 'outcome must be approved or rejected.');
    if (application.status === 'approved' || application.status === 'rejected') throw new VerificationError(409, 'already_decided', 'This application was already decided.');
    const why = clean(reason, 1000);
    if (outcome === 'rejected' && (!why || why.length < 10)) throw new VerificationError(400, 'reason_required', 'Give the applicant a reason they can act on (at least 10 characters).');
    application.status = outcome;
    application.decision = { by: reviewer, at: this.now().toISOString(), outcome, ...(why ? { reason: why } : {}) };
    if (outcome === 'approved') application.reason = 'Approved by our team.';
    delete application.code;
    this.log(application, `reviewer:${reviewer}`, outcome, why);
    return application;
  }
}
