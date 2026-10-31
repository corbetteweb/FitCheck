import { ACCOUNTS_COLLECTION, AccountService } from './accounts/service.ts';
import { CareProviderService, DEFAULT_CARE_CONFIG } from './care/service.ts';
import { metadataAccessToken, onCloudRun } from './content/googleAuth.ts';
import { PortraitService } from './content/portraits.ts';
import { LabelScanService } from './content/labels.ts';
import { PhotoScreeningService } from './content/screening.ts';
import { parseStaffTokens } from './http.ts';
import { INTELLIGENCE_OUTBOX_COLLECTION, IntelligenceOutbox } from './intelligence/service.ts';
import { CASES_COLLECTION, DEFAULT_MODERATION_POLICY, ModerationService } from './moderation/service.ts';
import { moderationHides, STYLIST_PROFILES_COLLECTION, StylistProfileService } from './profiles/service.ts';
import { createApiServer } from './server.ts';
import { Collection, type DocumentBackend } from './storage/collection.ts';
import { FirestoreBackend, metadataProjectId } from './storage/firestore.ts';
import { ConsoleEmailSender, type EmailSender, SmtpEmailSender, smtpConfigFromEnv } from './verification/email.ts';
import { parseReviewerTokens } from './verification/routes.ts';
import { APPLICATIONS_COLLECTION, DEFAULT_POLICY, VerificationService } from './verification/service.ts';

const port = Number(process.env.PORT || 4000);
const host = process.env.HOST || '0.0.0.0';
const corsOrigins = (process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean);
const production = process.env.NODE_ENV === 'production';
const googleFetch = (url: string, init: RequestInit) => fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
// On Cloud Run the service account signs Google calls (Vision, Firestore); no keys needed.
const googleToken = onCloudRun() ? metadataAccessToken(googleFetch) : undefined;

/**
 * Where applications and moderation cases are saved: Firestore (DATA_STORE=firestore), or
 * nowhere (memory, the default for development), in which case a restart loses them.
 */
async function documentBackend(): Promise<{ backend?: DocumentBackend; label: string }> {
  const store = process.env.DATA_STORE || 'memory';
  if (store === 'memory') return { label: 'memory only (lost on restart)' };
  if (store !== 'firestore') throw new Error(`DATA_STORE must be firestore or memory, not "${store}".`);
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  const projectId = process.env.FIRESTORE_PROJECT || process.env.GOOGLE_CLOUD_PROJECT || (onCloudRun() ? await metadataProjectId(googleFetch) : undefined);
  if (!projectId) throw new Error('Set FIRESTORE_PROJECT to use Firestore outside Google Cloud Run.');
  if (!emulator && !googleToken) throw new Error('Firestore needs Google Cloud Run, or FIRESTORE_EMULATOR_HOST for the local emulator.');
  const database = process.env.FIRESTORE_DATABASE || '(default)';
  return {
    backend: new FirestoreBackend(googleFetch, { projectId, database, ...(emulator ? { baseUrl: `http://${emulator}` } : { accessToken: googleToken }) }),
    label: `Firestore ${projectId}/${database}${emulator ? ` (emulator ${emulator})` : ''}`,
  };
}
const { backend, label: storageLabel } = await documentBackend();

async function emailSender(): Promise<EmailSender> {
  const smtp = smtpConfigFromEnv();
  if (smtp) {
    console.log(`Verification email via SMTP ${smtp.host}:${smtp.port} as ${smtp.from}`);
    return SmtpEmailSender.fromConfig(smtp);
  }
  // The console sender prints codes, so it must never serve real applicants.
  if (production) throw new Error('SMTP_USER and SMTP_PASS are required in production (Hostinger Email).');
  console.warn('No SMTP credentials: verification emails are only logged (development).');
  return new ConsoleEmailSender();
}

const reviewers = parseReviewerTokens(process.env.REVIEWER_TOKENS);
const policy = { ...DEFAULT_POLICY, reviewTargetBusinessDays: Number(process.env.REVIEW_TARGET_BUSINESS_DAYS) || DEFAULT_POLICY.reviewTargetBusinessDays };
const email = await emailSender();
// Applications that need a person go to the review team, who work them on atinuda.io.
const reviewAlerts = { to: process.env.VERIFY_EMAIL || 'verify@atinuda.io', reviewUrl: process.env.REVIEW_URL || 'https://atinuda.io/wearence/verification' };
// The atinuda.io review page calls the API with a service token (REVIEWER_SERVICE_TOKENS="atinuda.io:token").
const reviewerServices = parseStaffTokens(process.env.REVIEWER_SERVICE_TOKENS);
// Parents' approval links point at this API's public address (PUBLIC_API_URL).
const publicUrl = process.env.PUBLIC_API_URL || `http://localhost:${port}`;
const verification = { service: new VerificationService(email, policy, () => new Date(), reviewAlerts, publicUrl, new Collection(APPLICATIONS_COLLECTION, backend)), reviewers, reviewerServices };

// Moderators are a separate group from verification reviewers (MODERATOR_TOKENS="name:token").
// Urgent reports are emailed the moment they arrive, so they are handled out of hours too.
const reportsEmail = process.env.REPORTS_EMAIL || 'reports@atinuda.io';
const moderation = { service: new ModerationService(DEFAULT_MODERATION_POLICY, () => new Date(), { email, to: reportsEmail }, new Collection(CASES_COLLECTION, backend)), moderators: parseStaffTokens(process.env.MODERATOR_TOKENS), services: reviewerServices };
// The atinuda.io staff pages use the same service token for moderation (X-Acting-Moderator).
if (!moderation.moderators.length && !reviewerServices.length) console.warn('No MODERATOR_TOKENS or REVIEWER_SERVICE_TOKENS: reports are accepted but nobody can review them.');

// Public stylist profiles: only approved adult stylists, hidden while moderation has them
// suspended, banned, removed or held (docs/stylist-profiles.md).
const profiles = new StylistProfileService(
  (id) => { try { return verification.service.get(id); } catch { return undefined; } },
  () => new Date(),
  (profileId) => moderationHides(moderation.service.enforcement(), profileId),
  new Collection(STYLIST_PROFILES_COLLECTION, backend),
);

// Member accounts and device sessions (docs/accounts.md). Codes go out from the same sender as verification.
const accounts = { service: new AccountService(email, () => new Date(), new Collection(ACCOUNTS_COLLECTION, backend)) };
const intelligence = backend ? new IntelligenceOutbox(
  new Collection(INTELLIGENCE_OUTBOX_COLLECTION, backend),
  {
    endpoint: process.env.ATINUDA_INTELLIGENCE_URL,
    token: process.env.ATINUDA_INTELLIGENCE_TOKEN,
    canDeliver: (event) => accounts.service.permitsAnalytics(event.actorRef, event.occurredAt),
  },
) : undefined;
if (!intelligence && production) console.warn('Cross-product Intelligence events disabled: durable DATA_STORE=firestore is required.');

// Load saved records before answering any request.
const [applicationCount, caseCount, profileCount, accountCount, intelligenceCount] = await Promise.all([verification.service.load(), moderation.service.load(), profiles.load(), accounts.service.load(), intelligence?.load() ?? Promise.resolve(0)]);
console.log(`Data: ${storageLabel}; loaded ${applicationCount} applications, ${caseCount} moderation cases, ${profileCount} stylist profiles, ${accountCount} accounts and ${intelligenceCount} pending Intelligence events.`);
if (!backend && production) console.warn('DATA_STORE is not firestore: applications and reports are lost whenever the server restarts.');

/** Upkeep that runs outside requests: retry failed urgent alerts, apply retention, save. */
async function upkeep() {
  try {
    await moderation.service.retryAlerts();
    const removed = moderation.service.purgeExpired();
    if (removed) console.log(`Deleted ${removed} closed moderation cases past retention.`);
    const erased = accounts.service.purgeDeleted();
    const delivery = await intelligence?.deliverDue();
    if (delivery && (delivery.delivered || delivery.failed)) console.log(`Intelligence outbox: delivered ${delivery.delivered}, failed ${delivery.failed}.`);
    if (erased) console.log(`Erased ${erased} accounts whose deletion grace period ended.`);
    await Promise.all([moderation.service.flush(), verification.service.flush(), accounts.service.flush(), intelligence?.flush()]);
  } catch (error) {
    console.error('Upkeep failed:', error);
  }
}
// At start (Cloud Run starts the server on demand), then every 5 minutes while it runs.
void upkeep();
setInterval(() => void upkeep(), 5 * 60_000).unref();

// Care providers come from OpenStreetMap. Its usage policies ask apps to identify
// themselves, ideally with a contact address (OSM_CONTACT).
const care = new CareProviderService((url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(30_000) }), {
  ...DEFAULT_CARE_CONFIG,
  overpassUrl: process.env.OVERPASS_URL || DEFAULT_CARE_CONFIG.overpassUrl,
  nominatimUrl: process.env.NOMINATIM_URL || DEFAULT_CARE_CONFIG.nominatimUrl,
  userAgent: process.env.OSM_CONTACT ? `Wearence/0.1 (${process.env.OSM_CONTACT})` : DEFAULT_CARE_CONFIG.userAgent,
});

// Photos are screened with Google Cloud Vision SafeSearch before they are shared. On Cloud
// Run the service account signs the calls, so no key is needed; elsewhere set
// GOOGLE_VISION_API_KEY. Without either (development) photos pass unscreened, and
// production refuses to start.
const visionKey = process.env.GOOGLE_VISION_API_KEY;
const accessToken = visionKey ? undefined : googleToken;
if (!visionKey && !accessToken && production) throw new Error('GOOGLE_VISION_API_KEY is required in production outside Google Cloud Run (photo screening).');
if (accessToken) console.log('Photo screening: Cloud Vision with the Cloud Run service account.');
else if (!visionKey) console.warn('No GOOGLE_VISION_API_KEY: photos are not screened (development).');
const screening = new PhotoScreeningService((url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(20_000) }), { apiKey: visionKey, accessToken, maxPerHour: Number(process.env.SCREENING_MAX_PER_HOUR) || 60, endpoint: process.env.GOOGLE_VISION_ENDPOINT || undefined });

const labelScanning = new LabelScanService((url, init) => fetch(url, { ...init, signal: AbortSignal.timeout(20_000) }), { apiKey: visionKey, accessToken, maxPerHour: Math.max(1, Number(process.env.LABEL_SCAN_MAX_PER_HOUR) || 60), endpoint: process.env.GOOGLE_VISION_ENDPOINT || undefined });
const portraits = new PortraitService((url, init) => fetch(url, init), { endpoint: process.env.PORTRAIT_WORKER_URL || undefined, token: process.env.PORTRAIT_WORKER_TOKEN || undefined, maxPerHour: Math.max(1, Number(process.env.PORTRAIT_MAX_PER_HOUR) || 30) });
const server = createApiServer({ corsOrigins, verification, moderation, care, screening, labelScanning, portraits, profiles, accounts, intelligence }).listen(port, host, () => {
  console.log(`Wearence API listening on http://${host}:${port}`);
});

// Cloud Run sends SIGTERM before stopping the server: save anything still pending first.
process.once('SIGTERM', () => {
  server.close();
  void Promise.all([verification.service.flush(), moderation.service.flush(), accounts.service.flush(), intelligence?.flush()])
    .catch((error: unknown) => console.error('Could not save before stopping:', error))
    .finally(() => process.exit(0));
});
