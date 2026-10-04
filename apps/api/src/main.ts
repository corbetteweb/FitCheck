import { CareProviderService, DEFAULT_CARE_CONFIG } from './care/service.ts';
import { metadataAccessToken, onCloudRun } from './content/googleAuth.ts';
import { PhotoScreeningService } from './content/screening.ts';
import { parseStaffTokens } from './http.ts';
import { DEFAULT_MODERATION_POLICY, ModerationService } from './moderation/service.ts';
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
const policy = { ...DEFAULT_POLICY, reviewTargetBusinessDays: Number(process.env.REVIEW_TARGET_BUSINESS_DAYS) || DEFAULT_POLICY.reviewTargetBusinessDays };
const email = await emailSender();
// Applications that need a person go to the review team, who work them on atinuda.io.
const reviewAlerts = { to: process.env.VERIFY_EMAIL || 'verify@atinuda.io', reviewUrl: process.env.REVIEW_URL || 'https://atinuda.io/fitcheck/verification' };
// The atinuda.io review page calls the API with a service token (REVIEWER_SERVICE_TOKENS="atinuda.io:token").
const reviewerServices = parseStaffTokens(process.env.REVIEWER_SERVICE_TOKENS);
// Parents' approval links point at this API's public address (PUBLIC_API_URL).
const publicUrl = process.env.PUBLIC_API_URL || `http://localhost:${port}`;
const verification = { service: new VerificationService(email, policy, () => new Date(), reviewAlerts, publicUrl), reviewers, reviewerServices };

// Moderators are a separate group from verification reviewers (MODERATOR_TOKENS="name:token").
// Urgent reports are emailed the moment they arrive, so they are handled out of hours too.
const reportsEmail = process.env.REPORTS_EMAIL || 'reports@atinuda.io';
const moderation = { service: new ModerationService(DEFAULT_MODERATION_POLICY, () => new Date(), { email, to: reportsEmail }), moderators: parseStaffTokens(process.env.MODERATOR_TOKENS) };
if (!moderation.moderators.length) console.warn('No MODERATOR_TOKENS: reports are accepted but nobody can review them.');
// Retry urgent-report alerts that failed to send (for example while SMTP was down).
setInterval(() => void moderation.service.retryAlerts(), 5 * 60_000).unref();
// Apply the retention policy daily.
setInterval(() => {
  const removed = moderation.service.purgeExpired();
  if (removed) console.log(`Deleted ${removed} closed moderation cases past retention.`);
}, 86_400_000).unref();

// Care providers come from OpenStreetMap. Its usage policies ask apps to identify
// themselves, ideally with a contact address (OSM_CONTACT).
const care = new CareProviderService((url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(30_000) }), {
  ...DEFAULT_CARE_CONFIG,
  overpassUrl: process.env.OVERPASS_URL || DEFAULT_CARE_CONFIG.overpassUrl,
  nominatimUrl: process.env.NOMINATIM_URL || DEFAULT_CARE_CONFIG.nominatimUrl,
  userAgent: process.env.OSM_CONTACT ? `FitCheck/0.1 (${process.env.OSM_CONTACT})` : DEFAULT_CARE_CONFIG.userAgent,
});

// Photos are screened with Google Cloud Vision SafeSearch before they are shared. On Cloud
// Run the service account signs the calls, so no key is needed; elsewhere set
// GOOGLE_VISION_API_KEY. Without either (development) photos pass unscreened, and
// production refuses to start.
const visionKey = process.env.GOOGLE_VISION_API_KEY;
const accessToken = !visionKey && onCloudRun() ? metadataAccessToken((url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(5_000) })) : undefined;
if (!visionKey && !accessToken && process.env.NODE_ENV === 'production') throw new Error('GOOGLE_VISION_API_KEY is required in production outside Google Cloud Run (photo screening).');
if (accessToken) console.log('Photo screening: Cloud Vision with the Cloud Run service account.');
else if (!visionKey) console.warn('No GOOGLE_VISION_API_KEY: photos are not screened (development).');
const screening = new PhotoScreeningService((url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(20_000) }), { apiKey: visionKey, accessToken, maxPerHour: Number(process.env.SCREENING_MAX_PER_HOUR) || 60, endpoint: process.env.GOOGLE_VISION_ENDPOINT || undefined });

createApiServer({ corsOrigins, verification, moderation, care, screening }).listen(port, host, () => {
  console.log(`FitCheck API listening on http://${host}:${port}`);
});
