import { createApiServer } from './server.ts';
import { ConsoleEmailSender } from './verification/email.ts';
import { parseReviewerTokens } from './verification/routes.ts';
import { DEFAULT_POLICY, VerificationService } from './verification/service.ts';

const port = Number(process.env.PORT || 4000);
const host = process.env.HOST || '0.0.0.0';
const corsOrigins = (process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean);

const reviewers = parseReviewerTokens(process.env.REVIEWER_TOKENS);
const policy = { ...DEFAULT_POLICY, reviewTargetHours: Number(process.env.REVIEW_TARGET_HOURS) || DEFAULT_POLICY.reviewTargetHours };
// TODO(email provider): replace ConsoleEmailSender once a provider is chosen; it only logs codes.
if (process.env.NODE_ENV === 'production') console.warn('Verification emails are only logged: no email provider is configured.');
const verification = { service: new VerificationService(new ConsoleEmailSender(), policy), reviewers };

createApiServer({ corsOrigins, verification }).listen(port, host, () => {
  console.log(`FitCheck API listening on http://${host}:${port}`);
});
