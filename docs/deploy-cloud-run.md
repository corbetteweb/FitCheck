# Deploying the FitCheck API to Google Cloud Run

Decided 2026-10-04: the API runs on **Google Cloud Run** for now. A Hostinger VPS may come
later. Cloud Run's free tier covers 2 million requests and 180,000 vCPU-seconds a month,
which is more than FitCheck uses today.

All commands run in **Google Cloud Shell** (the `>_` button in the console), which already
has `gcloud`, from a clone of this repository. Replace `PROJECT_ID` with your project.

## Before you start: one limitation

Until the API has a database, it keeps applications, reports, moderation cases and caches
in memory. Cloud Run stops the server when it is idle, and **that data is lost**.

- Fine for testing.
- Real users need the database step: Firestore, in the same project, free tier.
- The service must run as **one instance** (`--max-instances 1`), so all requests see the
  same data.

## 1. Project, billing and APIs

```sh
gcloud config set project PROJECT_ID
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  vision.googleapis.com secretmanager.googleapis.com
```

**Billing:** Vision and Cloud Run need billing enabled, even within the free tiers. Under
**Billing → Budgets & alerts**, create a budget of $5 a month with alerts.

## 2. A service account for the API

The API runs as this account. On Cloud Run it calls Vision with the account's identity, so
**no Vision API key is needed** and there is nothing to leak or restrict by IP.

```sh
gcloud iam service-accounts create fitcheck-api --display-name "FitCheck API"
SA=fitcheck-api@PROJECT_ID.iam.gserviceaccount.com
# Lets the account use the project's Vision quota.
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member "serviceAccount:$SA" --role roles/serviceusage.serviceUsageConsumer
# New projects don't give the default build account any access, so source deploys fail with
# "does not have storage.objects.get access". Let it build Cloud Run services.
PROJECT_NUMBER=$(gcloud projects describe PROJECT_ID --format='value(projectNumber)')
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member "serviceAccount:$PROJECT_NUMBER-compute@developer.gserviceaccount.com" --role roles/run.builder
```

## 3. Secrets

Passwords and tokens go into Secret Manager, never into the command line history or the
repository.

```sh
# Hostinger mailbox password for SMTP_USER.
printf '%s' 'THE-MAILBOX-PASSWORD' | gcloud secrets create smtp-pass --data-file=-
# Long random tokens: one for atinuda.io, and one per moderator.
printf 'atinuda.io:%s' "$(openssl rand -hex 32)" | gcloud secrets create reviewer-service-tokens --data-file=-
printf 'tim:%s' "$(openssl rand -hex 32)" | gcloud secrets create moderator-tokens --data-file=-
for s in smtp-pass reviewer-service-tokens moderator-tokens; do
  gcloud secrets add-iam-policy-binding $s --member "serviceAccount:$SA" --role roles/secretmanager.secretAccessor
done
```

Read a token back when you need to put it into atinuda.io's config, or into a moderator's
tool:

```sh
gcloud secrets versions access latest --secret reviewer-service-tokens
```

## 4. Deploy

From the repository root, which contains the `Dockerfile` (`cd ~/FitCheck` in Cloud Shell).
The deploy should say **Building using Dockerfile**; "Building using Buildpacks" means it is
running in the wrong folder.

```sh
gcloud run deploy fitcheck-api --source . --region us-central1 \
  --service-account "$SA" --allow-unauthenticated \
  --min-instances 0 --max-instances 1 \
  --set-env-vars "NODE_ENV=production,SMTP_USER=verify@atinuda.io,EMAIL_FROM=FitCheck <verify@atinuda.io>,VERIFY_EMAIL=verify@atinuda.io,REPORTS_EMAIL=reports@atinuda.io,OSM_CONTACT=verify@atinuda.io" \
  --set-secrets "SMTP_PASS=smtp-pass:latest,REVIEWER_SERVICE_TOKENS=reviewer-service-tokens:latest,MODERATOR_TOKENS=moderator-tokens:latest"
```

| Flag | Why |
| --- | --- |
| `--allow-unauthenticated` | The app and parents' approval links call the API directly. The API does its own authorisation (applicant, reviewer, moderator and service tokens). |
| `--max-instances 1` | Keeps one copy of the in-memory data, until the database step |
| `--min-instances 0` | Free when idle. The first request after a pause takes a few seconds. |
| `us-central1` | A Tier 1 region, with the lowest prices and the free tier |

The deploy prints the service URL, for example `https://fitcheck-api-xxxxx-uc.a.run.app`.
Then set the settings that depend on that URL:

```sh
URL=https://fitcheck-api-xxxxx-uc.a.run.app
gcloud run services update fitcheck-api --region us-central1 \
  --update-env-vars "PUBLIC_API_URL=$URL,REVIEW_URL=https://atinuda.io/fitcheck/verification,CORS_ORIGINS=https://YOUR-WEB-APP-ORIGIN"
```

## 5. Point the app and atinuda.io at it

- **App:** build with `EXPO_PUBLIC_API_URL=$URL` (see `apps/mobile/.env.example`).
- **atinuda.io:** in the private server config (`docs/fitcheck/VERIFICATION-REVIEW.md` in the
  atinuda repo):

  ```php
  'fitcheck' => [
      'api_url' => 'https://fitcheck-api-xxxxx-uc.a.run.app',
      'service_token' => '<the part after "atinuda.io:" in reviewer-service-tokens>',
  ],
  ```

## 6. Check it

```sh
curl "$URL/health"                                   # {"status":"ok"}
gcloud run services logs read fitcheck-api --region us-central1 --limit 20
```

The logs should include `Photo screening: Cloud Vision with the Cloud Run service account.`

## Updating

Run the same `gcloud run deploy` command again after merging to `main`. Environment
variables and secrets are kept.

## About the Vision API key you created

On Cloud Run the API doesn't use it. Keep it for testing on your own computer
(`GOOGLE_VISION_API_KEY`), restricted to the Cloud Vision API. You can also delete it.

## Local check of the image

```sh
docker build -t fitcheck-api .
docker run -p 8080:8080 -e PORT=8080 -e SMTP_USER=you@example.com -e SMTP_PASS=x -e K_SERVICE=local fitcheck-api
curl localhost:8080/health
```
