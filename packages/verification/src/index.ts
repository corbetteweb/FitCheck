/**
 * Verification rules for professional and business roles (docs/persona-onboarding.md):
 * a work email at the organization's own domain gets a one-time code; anything else goes
 * to manual review with evidence.
 */

/** Public suffixes with two labels that are common for our launch markets. */
const MULTI_LABEL_SUFFIXES = new Set([
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'ltd.uk', 'plc.uk', 'me.uk',
  'com.au', 'net.au', 'org.au', 'co.nz', 'org.nz', 'co.za', 'co.jp', 'ne.jp', 'or.jp',
  'com.br', 'com.mx', 'com.ar', 'com.tr', 'com.sg', 'com.hk', 'co.in', 'co.kr', 'com.cn', 'qc.ca',
]);

/** Consumer email providers: an address here never proves control of an organization. */
export const FREE_MAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com',
  'yahoo.com', 'ymail.com', 'rocketmail.com', 'icloud.com', 'me.com', 'mac.com',
  'aol.com', 'proton.me', 'protonmail.com', 'pm.me', 'gmx.com', 'gmx.net', 'mail.com',
  'zoho.com', 'yandex.com', 'yandex.ru', 'hey.com', 'fastmail.com', 'tutanota.com',
  'yahoo.co.uk', 'hotmail.co.uk', 'btinternet.com', 'sympatico.ca', 'videotron.ca',
]);

const EMAIL_PATTERN = /^[^\s@]+@([a-z0-9-]+\.)+[a-z]{2,}$/i;
const HOST_PATTERN = /^([a-z0-9-]+\.)+[a-z]{2,}$/i;

/** Hostname from a website the member typed ("koio.com", "https://www.koio.com/shop"). */
export function hostFromWebsite(website: string): string | undefined {
  const trimmed = website.trim().toLowerCase();
  if (!trimmed) return undefined;
  try {
    const host = new URL(/^[a-z]+:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`).hostname.replace(/\.$/, '');
    return HOST_PATTERN.test(host) ? host : undefined;
  } catch {
    return undefined;
  }
}

export function isValidWebsite(website: string) {
  return Boolean(hostFromWebsite(website));
}

export function isValidEmail(email: string) {
  return EMAIL_PATTERN.test(email.trim());
}

/** The registrable domain (eTLD+1): "shop.koio.com" → "koio.com", "a.b.co.uk" → "b.co.uk". */
export function registrableDomain(host: string): string {
  const labels = host.toLowerCase().replace(/\.$/, '').split('.').filter(Boolean);
  if (labels.length <= 2) return labels.join('.');
  const lastTwo = labels.slice(-2).join('.');
  return MULTI_LABEL_SUFFIXES.has(lastTwo) ? labels.slice(-3).join('.') : lastTwo;
}

export function emailDomain(email: string) {
  return email.trim().toLowerCase().split('@')[1] ?? '';
}

export function isFreeMail(email: string) {
  const domain = emailDomain(email);
  return FREE_MAIL_DOMAINS.has(domain) || FREE_MAIL_DOMAINS.has(registrableDomain(domain));
}

export type VerificationMethod = 'email_domain' | 'manual';
/** 'awaiting_parent': a teen's application waits for a parent or guardian to approve it. */
export type VerificationStatus = 'awaiting_parent' | 'awaiting_code' | 'pending_review' | 'approved' | 'rejected';

/**
 * Roles 13–17-year-olds may request, with a parent or guardian's approval (decided
 * 2026-10-04). Brand and retailer roles stay 18+.
 */
export const TEEN_ROLES_WITH_PARENTAL_APPROVAL = ['stylist', 'maker'] as const;

/** Stylists and makers have no work email to check; a person reviews their site and links. */
export const PORTFOLIO_REVIEW_REASON = 'Our team will review your website and links.';

export const PARENTAL_APPROVAL_REASON = 'We emailed your parent or guardian to approve this. Once they do, our team will review your links.';

export type VerificationRequest = {
  method: VerificationMethod;
  status: VerificationStatus;
  website?: string;
  workEmail?: string;
  evidenceLinks: string[];
  note?: string;
  /** Why this method was chosen, shown to the member in plain language. */
  reason: string;
  createdAt: string;
  /** Set once the application exists on the server. */
  applicationId?: string;
  /** Lets this device act on its own application. Move to secure storage with real auth. */
  applicantToken?: string;
  codeExpiresAt?: string;
};

/**
 * Pick the verification path: a matching, non-free work email gets a code; otherwise
 * manual review. Members can always ask for manual review instead.
 */
export function chooseVerification(input: { website?: string; workEmail?: string; evidenceLinks?: string[]; note?: string; preferManual?: boolean }, now = new Date()): VerificationRequest {
  const base = { website: input.website?.trim() || undefined, workEmail: input.workEmail?.trim().toLowerCase() || undefined, evidenceLinks: (input.evidenceLinks ?? []).map((link) => link.trim()).filter(Boolean), note: input.note?.trim() || undefined, createdAt: now.toISOString() };
  // Keep stored requests free of undefined keys so they round-trip exactly.
  for (const key of Object.keys(base) as (keyof typeof base)[]) if (base[key] === undefined) delete base[key];
  const manual = (reason: string): VerificationRequest => ({ ...base, method: 'manual', status: 'pending_review', reason });
  const host = base.website ? hostFromWebsite(base.website) : undefined;

  if (input.preferManual) return manual('You asked for a manual review.');
  if (!host) return manual('No website was given, so our team will review your links.');
  if (!base.workEmail || !isValidEmail(base.workEmail)) return manual('No work email was given, so our team will review your links.');
  if (isFreeMail(base.workEmail)) return manual(`${emailDomain(base.workEmail)} is a personal email provider, so our team will review your links instead.`);
  if (registrableDomain(emailDomain(base.workEmail)) !== registrableDomain(host)) {
    return manual(`Your email (${emailDomain(base.workEmail)}) is not at your website's domain (${registrableDomain(host)}), so our team will review your links instead.`);
  }
  return { ...base, method: 'email_domain', status: 'awaiting_code', reason: `Your email matches ${registrableDomain(host)}, so a one-time code will confirm it.` };
}

export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  awaiting_parent: 'Waiting for a parent or guardian',
  awaiting_code: 'Waiting for email code',
  pending_review: 'Pending review',
  approved: 'Verified',
  rejected: 'Not approved',
};
