# @fitcheck/api

Node/TypeScript API for FitCheck. It serves the fashion catalog that powers brand, retailer,
store-location and product autocomplete in the creation flow, role verification, and reports
and moderation.

It has no runtime dependencies and runs TypeScript directly with Node's built-in type
stripping (Node 22.18+). The framework decision in `docs/architecture.md` is still open;
the handlers are kept small so they can move into NestJS or another framework unchanged.

## Run

```sh
npm run api                       # from the repo root, watches for changes
PORT=4000 CORS_ORIGINS=http://localhost:8081 npm start --workspace @fitcheck/api
```

**Deploying:** the API runs on Google Cloud Run from the root `Dockerfile`; see `docs/deploy-cloud-run.md`.

Point the app at it with `EXPO_PUBLIC_CATALOG_API_URL` (see `apps/mobile/.env.example`).
Without that variable, or when the API is unreachable, the app searches the same seed
catalog on-device.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Listen port |
| `HOST` | `0.0.0.0` | Listen address |
| `CORS_ORIGINS` | none | Comma-separated browser origins allowed to call the API, or `*` |
| `REVIEWER_TOKENS` | none | `name:token` pairs (comma-separated, tokens at least 16 characters) for the review team |
| `REPORTS_EMAIL` | `reports@atinuda.io` | Where urgent reports (child safety, threats) are emailed the moment they arrive. Uses the SMTP settings below. |
| `MODERATOR_TOKENS` | none | `name:token` pairs for the moderation team, in the same format. Without them, reports are still accepted but nobody can review them. |
| `DATA_STORE` | `memory` | `firestore` saves verification applications and moderation cases in Firestore. `memory` keeps them only in memory, so a restart loses them (development). |
| `FIRESTORE_PROJECT` | the Cloud Run project | Google Cloud project for Firestore. Needed only outside Cloud Run. |
| `FIRESTORE_DATABASE` | `(default)` | Firestore database id. The free tier covers `(default)`. |
| `FIRESTORE_EMULATOR_HOST` | none | `host:port` of the local Firestore emulator, for testing without Google Cloud |
| `GOOGLE_VISION_API_KEY` | none | Google Cloud Vision key for photo screening, restricted to the Vision API. Not needed on Cloud Run, where the service account is used. Required in production elsewhere. |
| `GOOGLE_VISION_ENDPOINT` | Google's `images:annotate` | Override for a regional endpoint or a test stand-in |
| `SCREENING_MAX_PER_HOUR` | `60` | Photos one address may screen per hour |
| `OSM_CONTACT` | none | Contact email sent to OpenStreetMap's services in the User-Agent header, as their usage policies ask. Set it in production. |
| `OVERPASS_URL` | `https://overpass-api.de/api/interpreter` | Overpass server used for care-provider listings |
| `NOMINATIM_URL` | `https://nominatim.openstreetmap.org/search` | Nominatim server used for town and postcode lookups |
| `REVIEW_TARGET_BUSINESS_DAYS` | `2` | Business days (weekends skipped) before a manual review is flagged overdue |
| `VERIFY_EMAIL` | `verify@atinuda.io` | Told when an application needs a person to review it |
| `REVIEW_URL` | `https://atinuda.io/wearence/verification` | Review page linked from that email |
| `PUBLIC_API_URL` | `http://localhost:<PORT>` | This API's public address, used in the approval links emailed to parents |
| `REVIEWER_SERVICE_TOKENS` | none | `name:token` pairs for services that review on behalf of signed-in staff, such as the atinuda.io review page. Each request must name the staff member in `X-Acting-Reviewer` (verification) or `X-Acting-Moderator` (moderation). |
| `SMTP_USER` / `SMTP_PASS` | none | Hostinger Email mailbox (full address) and its password. Required in production. |
| `SMTP_HOST` | `smtp.hostinger.com` | SMTP server |
| `SMTP_PORT` | `465` | `465` uses SSL. `587` uses STARTTLS, Hostinger's fallback. |
| `SMTP_SECURE` | from the port | Set to `true` or `false` to override |
| `EMAIL_FROM` | `SMTP_USER` | Sender shown to applicants, for example `Wearence <verify@yourdomain.com>` |

## Endpoints

### `GET /catalog/search`

| Param | Required | Notes |
| --- | --- | --- |
| `kind` | yes | `brand`, `retailer`, `location` or `product` |
| `q` | yes | Matched against names and aliases, ignoring case, accents and punctuation, with small-typo tolerance |
| `limit` | no | 1–20, default 5 |
| `category` | no | Garment category. Ranks brands known for it higher; filters products |
| `retailerId` | no | Filters locations to that retailer; ranks brands the retailer carries higher |
| `brandId` | no | Filters products to that brand; ranks retailers that carry it higher |

Response: `{ "kind": "brand", "results": [ ... ] }`. Errors: `{ "error": { "code", "message" } }`.

### `GET /catalog/:kind/:id`

Resolves a stored catalog id to its record: `{ "kind", "result" }`, or 404.

### `GET /health`

`{ "status": "ok" }`

## Role verification

Professional and business roles are verified as described in
`docs/persona-onboarding.md`. The rules (registrable domains, free-mail providers,
`chooseVerification`) live in `packages/verification` and are re-run on the server, so the
app is never trusted to pick its own method.

**Email** is sent through **Hostinger Email** over SMTP (`SmtpEmailSender`, built on
nodemailer).

- **Setup:** create a mailbox such as `verify@yourdomain.com` in hPanel, then set `SMTP_USER`,
  `SMTP_PASS` and `EMAIL_FROM`.
- **Development:** without credentials, `ConsoleEmailSender` only logs messages, codes
  included.
- **Production:** with `NODE_ENV=production` the API refuses to start without SMTP credentials.
- **Failures:** if a send fails, no application is created, and the app offers a retry.
- **Delivery:** to land in inboxes, set up SPF, DKIM and DMARC for the sending domain in
  Hostinger's DNS settings.

### Applicants

Creating an application returns an `applicantToken`. Every later applicant call sends it as
`Authorization: Bearer <token>`.

**Applicants under 18:** send `applicantAgeBand: "teen"` and `parentEmail`.
- Only `stylist` and `maker` are allowed; other roles get 403.
- The application starts as `awaiting_parent`, and the parent is emailed a link to
  `GET /parental-approvals/:token`. This is a plain HTML page with no scripts, `no-store`,
  `no-referrer` and a strict CSP. It has Approve and Decline buttons, which POST
  `decision=approve|decline`.
- Approval moves the application to `pending_review`. Declining rejects it.
- The link lasts 7 days and works once. `POST /verification/applications/:id/parent-resend`
  sends a new link (rate-limited) and replaces the old one.

| Route | Purpose |
| --- | --- |
| `POST /verification/applications` | Create an application. Body: `role`, `organizationId` or `proposedName`, `website`, `workEmail`, `evidenceLinks`, `note`, `preferManual`. A matching work email gets a code; anything else goes to review. |
| `POST /verification/applications/:id/code` | Confirm the 6-digit code (`{ "code": "123456" }`). |
| `POST /verification/applications/:id/resend` | Send a new code. Rate-limited, with `Retry-After`. |
| `GET /verification/applications/:id` | Current status and reason. The email is masked and no secrets are returned. |

**Code rules:**

- Codes expire after 15 minutes and are stored only as salted hashes.
- After 5 wrong codes the application moves to manual review.
- After a code is sent, there's a 60-second wait before another can be requested, and at most
  5 codes are sent per hour.

### Review team

Reviewer calls send `Authorization: Bearer <reviewer token>`. The atinuda.io review page
(signed-in Atinuda owners and admins) uses a service token from `REVIEWER_SERVICE_TOKENS`
instead, and sends `X-Acting-Reviewer: <staff username>`. Decisions are then recorded as
`atinuda.io/<username>`.

When an application needs a person, an email goes to `VERIFY_EMAIL` with the role,
organisation, reason and due time, plus a link to `REVIEW_URL`. It never contains the
applicant's email. Due times are 2 business days.

| Route | Purpose |
| --- | --- |
| `GET /review/applications?status=pending_review` | The queue, oldest first, with `dueAt` and `overdue`. |
| `GET /review/applications/:id` | Full details and the audit trail (no secrets). |
| `POST /review/applications/:id/decision` | `{ "outcome": "approved" \| "rejected", "reason": "..." }`. A rejection needs a reason of at least 10 characters that the applicant can act on. Each decision is recorded with the reviewer's name. |

Applications are saved in Firestore when `DATA_STORE=firestore` (the `verification_applications`
collection); otherwise they live in memory and are lost on restart.

## Reports and moderation

The rules are in `docs/safety.md`. Reasons, priorities, case states and enforcement actions
come from `packages/safety`, shared with the app.

### From the app

| Route | Purpose |
| --- | --- |
| `POST /reports` | File a report. Body: `clientId` (the app's report id), `reporterUserId`, `targetType` (`user`, `post`, `comment` or `message`), `targetId`, `targetOwnerUserId`, `reason`, `details`, `evidence` (`title`, `text`), `createdAt`. Returns `202` with only a receipt (`id`, `status`, `receivedAt`). Sending the same `clientId` again returns the same receipt. At most 20 reports per hour from one address. |
| `GET /moderation/enforcement` | Actions in force for the app to apply: `content` (removed items) and `accounts` (suspensions with `until`, and bans). No reasons, reporters or moderator names. |

The app saves every report on the device first, then sends it. Reports that can't be sent
(offline, rate-limited) stay queued and are sent on the next launch or report.

### Moderation team

Moderator calls send `Authorization: Bearer <moderator token>`. The atinuda.io moderation page
(signed-in Atinuda owners and admins) instead uses its service token from
`REVIEWER_SERVICE_TOKENS` and names the signed-in person in `X-Acting-Moderator`, so each
decision is recorded as `moderator:atinuda.io/<username>`.

| Route | Purpose |
| --- | --- |
| `GET /moderation/cases?state=` | Open cases (or one state): urgent first, then oldest first, with `dueAt` and `overdue`. |
| `GET /moderation/cases/:id` | The case, every report about the item with its evidence, the actions and the audit trail. |
| `POST /moderation/cases/:id/transition` | `{ "to", "note" }`. Moves the case along its lifecycle (`received → triaged → under_review → actioned → closed`, with `escalated` for serious cases). Closing without an action, and reopening, need a note of at least 10 characters. |
| `POST /moderation/cases/:id/action` | `{ "action", "reason", "days"? }`. Allowed only while under review or escalated. Actions: `content_removal` (not for accounts), `warning`, `feature_restriction`, `temporary_suspension` (1–90 `days`), `permanent_ban`, `child_safety_escalation` (escalated cases only). |
| `POST /moderation/cases/:id/reverse` | `{ "reason" }`. Reverses the actions in force after an appeal or correction. The case must be reopened first. |

**How cases work:**

- **One case per item:** every report about the same item joins its open case. A more
  serious report raises the case's priority and brings its due time forward.
- **Review targets (proposed):** urgent within 1 hour, high within 24 hours, normal within
  72 hours.
- **Urgent reports:** child safety and threats skip triage and open as `escalated`.
  - An alert is emailed to `REPORTS_EMAIL` (default `reports@atinuda.io`) once per case,
    with ids and categories only. Failed alerts are retried every 5 minutes.
  - Content reported for child safety is put on an interim hold. `GET /moderation/enforcement`
    lists it as `status: "held"` until a moderator acts or closes the case.
- **Retention:** closed cases and their evidence are deleted after 12 months. Child-safety
  cases are kept, because they may have to be preserved for authorities.

Cases, with their reports, are saved in Firestore when `DATA_STORE=firestore` (the
`moderation_cases` collection), like applications.

## Photo screening

`POST /content/screen`: the body is the photo itself (`image/jpeg`, `png`, `webp` or `gif`, up
to 8 MB). Members under 18 send `X-Age-Band: teen`.
- **Response:** `{ "outcome": "allowed" | "limited" | "blocked", "screened": true }`.
- **How it works:** the photo goes to Google Cloud Vision SafeSearch (SafeSearch only) and is
  not stored.
- **Errors:** unsupported types get 415, oversized photos 413, unreadable photos 422, and 503
  when Vision is unavailable.
- **Without a key:** in development, photos pass with `screened: false`.

The rules are in `docs/safety.md` ("Photo screening") and `packages/safety/src/screening.ts`.

## Care and repair providers

Tailors, shoe repairers and dry cleaners come from OpenStreetMap; see `docs/care-providers.md`.
Responses include `attribution` (© OpenStreetMap contributors), which the app must show.

| Route | Purpose |
| --- | --- |
| `GET /care/places?q=` | Town, city or postcode lookup (Nominatim): `{ places: [{ label, latitude, longitude }] }` |
| `GET /care/providers?lat=&lon=&radiusKm=&category=` | Providers nearest first. `radiusKm` up to 25 (default 10). `category` takes a comma-separated list of `tailor`, `alterations`, `dry_cleaner`, `cobbler`, and the other `CareProviderCategory` values. Results are cached per area for a week, and served stale if OSM is down. |

## Catalog data

Seed data and search logic live in `packages/catalog` and are shared with the app's
offline fallback. Add brands there with their common spellings as `aliases`.
