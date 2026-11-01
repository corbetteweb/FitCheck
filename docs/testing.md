# Testing Wearence

Wearence opens on the launch screen: **Create account** or **Sign in** (docs/accounts.md).
Sign-in codes are emailed from the API's SMTP sender; a local API without SMTP prints them
in its log. In a browser the session lasts only while the page is open.

Real accounts need a working email address each. Plus addressing (`you+teen@…`) works if your
mail provider supports it. These tools make it possible to try Wearence as different people.

## Without an account (test builds only)

Preview and development builds show **Continue without an account** on the launch screen. It
lasts until the app restarts, and is how to use the test accounts below.

## Start over on a device

Profile → settings → **This device** → **Start over on this device** removes the outfits,
photos, closets and settings from the device, signs it out and returns to the launch screen.
The Wearence account itself is not affected. Applications
already sent for verification stay on the server.

An age-gate pause (after someone answers with an age under the minimum) is kept, so starting
over is never a way round it.

## Test accounts (preview builds only)

Preview builds (`eas build --profile preview`, which sets `EXPO_PUBLIC_TEST_TOOLS=1`) and
development show **Test accounts** in the same section. Choosing one starts over; then choose **Continue without an account** to use it as:

| Account | What it is |
| --- | --- |
| New member | No account: starts at onboarding |
| Adult member | 35, onboarding done, enthusiast |
| Teen member | 16, onboarding done, teen safety defaults |
| Stylist applicant | 35, stylist role added. Finish its setup and apply; approve it on atinuda.io/wearence/verification; then publish its public profile |

Production builds never show test accounts.

## Sample stylists

Six fictional stylists (names end in "(sample)", no links or contact details) fill Discover →
Find a stylist. They are labelled **Sample profile** everywhere and cannot be booked.

From Cloud Shell, using the reviewer service token (never printed):

```bash
API=https://fitcheck-api-114456925539.us-central1.run.app
TOKEN=$(gcloud secrets versions access latest --secret=reviewer-service-tokens | cut -d, -f1 | cut -d: -f2-)

# Add (or replace) the samples
curl -s -X POST "$API/admin/sample-stylists" -H "Authorization: Bearer $TOKEN" -H "X-Acting-Reviewer: tcorbette"

# Remove them
curl -s -X DELETE "$API/admin/sample-stylists" -H "Authorization: Bearer $TOKEN" -H "X-Acting-Reviewer: tcorbette"
```

Remove the samples before launch.

## Preview builds

`apps/mobile/.eas/workflows/build-preview.yml` runs on Expo's servers on every push to `main`
that changes the app. It deploys the web preview (alias `preview`), builds an Android preview
APK, and builds an iOS Simulator preview. Find the runs on expo.dev under the Wearence project →
Workflows.

### iPhone builds

The Simulator build can't be installed on a phone. An iPhone build uses the same `preview`
profile with internal (ad hoc) distribution, which needs an Apple Developer account and each
test iPhone registered with it. Set this up once, from `apps/mobile` on a computer:

1. `npx eas-cli@latest device:create` and open the link on each test iPhone to register it.
2. `npm run build:ios:preview` and sign in to the Apple Developer account when asked. EAS creates
   the signing certificate and provisioning profile and stores them for later builds.

After that, build from expo.dev → Workflows → **Build Wearence iPhone Preview** → Run
(`.eas/workflows/build-ios-device.yml`), or run `npx eas-cli@latest workflow:run
build-ios-device.yml`. Install from the build page's link or QR code on a registered iPhone. A
newly registered iPhone needs a new build before it can install. This workflow has no push
trigger, so `main` keeps building without Apple credentials.
