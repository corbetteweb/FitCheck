# Testing Wearence

Accounts live only on the device for now (real sign-in accounts are planned next). These
tools make it possible to try Wearence as different people.

## Start over on a device

Profile → settings → **This device** → **Start over on this device** removes the account,
outfits, photos, closets and settings from the device and returns to sign-up. Applications
already sent for verification stay on the server.

An age-gate pause (after someone answers with an age under the minimum) is kept, so starting
over is never a way round it.

## Test accounts (preview builds only)

Preview builds (`eas build --profile preview`, which sets `EXPO_PUBLIC_TEST_TOOLS=1`) and
development show **Test accounts** in the same section. Choosing one starts over and signs in as:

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
