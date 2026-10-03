# @fitcheck/api

Node/TypeScript API for FitCheck. It currently serves the fashion catalog that powers
brand, retailer, store-location and product autocomplete in the creation flow.

It has no runtime dependencies and runs TypeScript directly with Node's built-in type
stripping (Node 22.18+). The framework decision in `docs/architecture.md` is still open;
the handlers are kept small so they can move into NestJS or another framework unchanged.

## Run

```sh
npm run api                       # from the repo root, watches for changes
PORT=4000 CORS_ORIGINS=http://localhost:8081 npm start --workspace @fitcheck/api
```

Point the app at it with `EXPO_PUBLIC_CATALOG_API_URL` (see `apps/mobile/.env.example`).
Without that variable, or when the API is unreachable, the app searches the same seed
catalog on-device.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Listen port |
| `HOST` | `0.0.0.0` | Listen address |
| `CORS_ORIGINS` | none | Comma-separated browser origins allowed to call the API, or `*` |
| `REVIEWER_TOKENS` | none | `name:token` pairs (comma-separated, tokens at least 16 characters) for the review team |
| `REVIEW_TARGET_HOURS` | `48` | How long a manual review should take before it is flagged overdue |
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

Reviewer calls send `Authorization: Bearer <reviewer token>`.

| Route | Purpose |
| --- | --- |
| `GET /review/applications?status=pending_review` | The queue, oldest first, with `dueAt` and `overdue`. |
| `GET /review/applications/:id` | Full details and the audit trail (no secrets). |
| `POST /review/applications/:id/decision` | `{ "outcome": "approved" \| "rejected", "reason": "..." }`. A rejection needs a reason of at least 10 characters that the applicant can act on. Each decision is recorded with the reviewer's name. |

Applications are kept in memory for now and are lost on restart. Postgres arrives with the
backend scaffold.

## Catalog data

Seed data and search logic live in `packages/catalog` and are shared with the app's
offline fallback. Add brands there with their common spellings as `aliases`.
