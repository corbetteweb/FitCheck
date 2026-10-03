import { parseStaffTokens } from './http.ts';
import { ModerationService } from './moderation/service.ts';
import { createApiServer } from './server.ts';
import { ConsoleEmailSender, type EmailSender, SmtpEmailSender, smtpConfigFromEnv } from './verification/email.ts';
import { parseReviewerTokens } from './verification/routes.ts';
import { DEFAULT_POLICY, VerificationService } from './verification/service.ts';

const port = Number(process.env.PORT || 4000);
const host = process.env.HOST || '0.0.0.0';
const corsOrigins = (process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean);

async function emailSender(): Promise<EmailSender> {
  const smtp = smtpConfigFromEnv();
  if (smtp) {
    console.log(`Verification email via SMTP ${smtp.host}:${smtp.port} as ${smtp.from}`);
    return SmtpEmailSender.fromConfig(smtp);
  }
  // The console sender prints codes, so it must never serve real applicants.
  if (process.env.NODE_ENV === 'production') throw new Error('SMTP_USER and SMTP_PASS are required in production (Hostinger Email).');
  console.warn('No SMTP credentials: verification emails are only logged (development).');
  return new ConsoleEmailSender();
}

const reviewers = parseReviewerTokens(process.env.REVIEWER_TOKENS);
const policy = { ...DEFAULT_POLICY, reviewTargetHours: Number(process.env.REVIEW_TARGET_HOURS) || DEFAULT_POLICY.reviewTargetHours };
const verification = { service: new VerificationService(await emailSender(), policy), reviewers };

// Moderators are a separate group from verification reviewers (MODERATOR_TOKENS="name:token").
const moderation = { service: new ModerationService(), moderators: parseStaffTokens(process.env.MODERATOR_TOKENS) };
if (!moderation.moderators.length) console.warn('No MODERATOR_TOKENS: reports are accepted but nobody can review them.');
// Apply the retention policy daily.
setInterval(() => {
  const removed = moderation.service.purgeExpired();
  if (removed) console.log(`Deleted ${removed} closed moderation cases past retention.`);
}, 86_400_000).unref();

createApiServer({ corsOrigins, verification, moderation }).listen(port, host, () => {
  console.log(`FitCheck API listening on http://${host}:${port}`);
});
