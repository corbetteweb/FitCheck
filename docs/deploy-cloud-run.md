# Deploying the FitCheck API to Google Cloud Run

Decided 2026-10-04: the API runs on **Google Cloud Run** for now. A Hostinger VPS may come
later. Cloud Run's free tier covers 2 million requests and 180,000 vCPU-seconds a month,
which is more than FitCheck uses today.

All commands run in **Google Cloud Shell** (the `>_` button in the console), which already
has `gcloud`, from a clone of this repository.

## Updating the live API (after merging to `main`)

This is all that is needed once the API is set up. Settings and secrets from the first deploy
are kept, so do **not** run the first-time setup again.

```sh
cd ~/FitCheck            # first time in a new Cloud Shell: git clone https://github.com/corbetteweb/FitCheck.git ~/FitCheck
git pull
gcloud run deploy fitcheck-api --source . --region us-central1
```

The output should say **Building using Dockerfile** ("Buildpacks" means it is running in the
wrong folder). Then check it:

```sh
curl https://fitcheck-api-114456925539.us-central1.run.app/health   # {"status":"ok"}
gcloud run services logs read fitcheck-api --region us-central1 --limit 20
```

The logs should include `Data: Firestore …; loaded … applications, … moderation cases, …
stylist profiles and … accounts.`

## How data is kept

Verification applications, moderation cases (reports), stylist profiles and member accounts
are saved in **Firestore**, in the same project, within its free tier. The API loads them when it starts and saves every change
before it answers, so nothing is lost when Cloud Run stops the server while it is idle.

- Reads come from the server's memory, so the service must run as **one instance**
  (`--max-instances 1`).
- Not saved, and rebuilt as needed: the care-provider cache from OpenStreetMap, and
  rate-limit counters.

---

# First-time setup only

Everything below was done once for Wearence's project (`project-06aa59d6-a5d0-486e-814`).
Running it again only prints "already exists" errors. It is here for setting up a new project.
Start by naming the project, so the commands below can be pasted as they are:

```sh
PROJECT_ID=project-06aa59d6-a5d0-486e-814   # or the new project's ID
```

## 1. Project, billing and APIs

```sh
gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  vision.googleapis.com secretmanager.googleapis.com firestore.googleapis.com
# The Firestore database. Its location can't be changed later; keep it next to Cloud Run.
gcloud firestore databases create --location=us-central1
```

**Billing:** Vision and Cloud Run need billing enabled, even within the free tiers. Under
**Billing → Budgets & alerts**, create a budget of $5 a month with alerts.

## 2. A service account for the API

The API runs as this account. On Cloud Run it calls Vision with the account's identity, so
**no Vision API key is needed** and there is nothing to leak or restrict by IP.

```sh
gcloud iam service-accounts create fitcheck-api --display-name "FitCheck API"
SA="fitcheck-api@$PROJECT_ID.iam.gserviceaccount.com"
# Lets the account use the project's Vision quota.
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member "serviceAccount:$SA" --role roles/serviceusage.serviceUsageConsumer
# Lets the account read and write Firestore.
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member "serviceAccount:$SA" --role roles/datastore.user
# New projects don't give the default build account any access, so source deploys fail with
# "does not have storage.objects.get access". Let it build Cloud Run services.
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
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
  --set-env-vars "NODE_ENV=production,DATA_STORE=firestore,SMTP_USER=verify@atinuda.io,EMAIL_FROM=Wearence <verify@atinuda.io>,VERIFY_EMAIL=verify@atinuda.io,REPORTS_EMAIL=reports@atinuda.io,OSM_CONTACT=verify@atinuda.io" \
  --set-secrets "SMTP_PASS=smtp-pass:latest,REVIEWER_SERVICE_TOKENS=reviewer-service-tokens:latest,MODERATOR_TOKENS=moderator-tokens:latest"
```

| Flag | Why |
| --- | --- |
| `--allow-unauthenticated` | The app and parents' approval links call the API directly. The API does its own authorisation (applicant, reviewer, moderator and service tokens). |
| `--max-instances 1` | The API reads from memory, so all requests must reach the same server |
| `--min-instances 0` | Free when idle. The first request after a pause takes a few seconds. |
| `us-central1` | A Tier 1 region, with the lowest prices and the free tier |

The deploy prints the service URL, for example `https://fitcheck-api-xxxxx-uc.a.run.app`.
Then set the settings that depend on that URL:

```sh
URL=https://fitcheck-api-xxxxx-uc.a.run.app
gcloud run services update fitcheck-api --region us-central1 \
  --update-env-vars "PUBLIC_API_URL=$URL,REVIEW_URL=https://atinuda.io/wearence/verification,CORS_ORIGINS=https://YOUR-WEB-APP-ORIGIN"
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

The logs should include `Photo screening: Cloud Vision with the Cloud Run service account.` and
`Data: Firestore project-06aa59d6-a5d0-486e-814/(default); loaded … applications and … moderation cases.`

## Adding Firestore to a service deployed without it

```sh
gcloud services enable firestore.googleapis.com
gcloud firestore databases create --location=us-central1
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member "serviceAccount:$SA" --role roles/datastore.user
gcloud run deploy fitcheck-api --source . --region us-central1 --update-env-vars DATA_STORE=firestore
```

To see the saved records, open **Firestore → Data** in the console: `verification_applications`
and `moderation_cases`.

## About the Vision API key you created

On Cloud Run the API doesn't use it. Keep it for testing on your own computer
(`GOOGLE_VISION_API_KEY`), restricted to the Cloud Vision API. You can also delete it.

## Local check of the image

```sh
docker build -t fitcheck-api .
docker run -p 8080:8080 -e PORT=8080 -e SMTP_USER=you@example.com -e SMTP_PASS=x -e K_SERVICE=local fitcheck-api
curl localhost:8080/health
```
