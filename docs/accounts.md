# Accounts, family accounts and backup (design)

Status: **agreed**, from decisions on 2026-10-10 (open items resolved the same day). Today accounts live only on the device
(docs/testing.md). This is the plan for real accounts, in phases that each ship on their own.

## Decisions

1. People sign in or sign up on the **launch screen**.
2. **Parents create children's accounts.** A child installs Wearence on their own device and
   joins with a **one-time code** from the parent. The parent's profile has **Manage kids'
   accounts**, with a button to generate a new code.
3. Members' content (outfits, photos, closets) is **backed up to their own cloud storage**:
   iCloud, Google Drive or OneDrive. It is not kept on Wearence's servers.
4. **Device security:** the device's fingerprint, face or PIN unlocks Wearence and acts as the
   second factor on that device.
5. **Deleting:** members choose to delete from this device only, or their account from the
   server.
6. **Password reset** needs both the email address and the phone number to be confirmed.

## What lives where

| Data | Where | Why |
| --- | --- | --- |
| Account: email, phone, password hash, age band, roles, verification links | Wearence API (Firestore) | Needed to sign in on any device and to run verification and safety |
| Family links: guardian ↔ child, child device codes | Wearence API | The parent manages children from their own device |
| Devices: session name, hashed tokens, last used | Wearence API | Device unlock and "sign out everywhere" |
| Outfits, photos, closets, preferences | The device, backed up to the member's cloud | Decision 3: personal content stays with the member |
| Shared (community) outfits, public profiles | Wearence API, once the community feed is server-backed | Others must be able to see them; only what the member chose to share |
| Moderation cases and reports | Wearence API | Safety; retention rules in docs/safety.md |

Passwords are stored only as salted scrypt hashes. Phone numbers and emails are never shown to
other members.

## Phase 1: Accounts and sign-in

**Launch screen:** *Sign in* · *Create account*. Existing on-device accounts get *Create
account* pre-filled and keep their outfits (they are already on the device). Each device's
content is tied to one account: signing in as someone else first asks to remove it.

**Create account (13 and over; under-13s join through a parent, Phase 2):**
1. Email, password (at least 12 characters, checked against common passwords), date of birth
   and country (the existing neutral age gate decides adult or teen).
2. Confirm email with a 6-digit code (sent from verify@atinuda.io, as verification is today).
3. Confirm phone with a 6-digit SMS code (needed for password reset, decision 6). Switched on
   once an SMS provider is chosen; until then the phone is collected but not confirmed.
4. Device unlock turns on by itself when the device has a screen lock: the session's refresh
   token is kept in secure storage (iOS Keychain, Android Keystore) for this device only, and
   Wearence asks for the fingerprint, face or device PIN before using it. Without a screen
   lock, or in a browser, the session lasts only while the app is open.

**Sign in:**
- *On a device already set up:* fingerprint, face or PIN releases the refresh token, which the
  API swaps for new tokens (both are replaced each time, and the old ones stop working).
- *On a new device:* email and password, then a code sent to the email address. The new
  device then sets up its own unlock.

**Sessions:** access tokens last 60 minutes; refresh tokens 180 days. The API stores only
their hashes. *Sign out* ends this device's session; *Sign out everywhere* revokes all devices;
a device can also be signed out from another one.

**Limits:** codes expire after 15 minutes, allow 5 tries, and at most one a minute and five an
hour are sent. Ten wrong passwords lock sign-in for 15 minutes. Sign-up, resend and sign-in
answer the same whether or not an email has an account; the owner of an existing account is
emailed instead.

**API (phase 1):** `POST /accounts`, `POST /accounts/confirm`, `POST /accounts/resend-code`,
`POST /sessions`, `POST /sessions/refresh`; signed in: `GET`/`PATCH /accounts/me`,
`POST /accounts/me/delete`, `DELETE /sessions/current`, `DELETE /sessions/:id`,
`DELETE /sessions`.

**Delete (decision 5):**
- *Remove from this device:* signs out and wipes local data, as **Start over** does today.
  The account and the cloud backup remain.
- *Delete my account:* after unlock or password, deletes the account and its server data
  within 30 days. A guardian's deletion also deletes their children's accounts after a
  warning. Moderation records needed for child safety are kept as docs/safety.md requires.
  The member is told the cloud backup is theirs to delete.

## Phase 2: Family accounts

- Only a signed-in **adult** whose **guardian authority is verified** can create a child
  account (docs/quality-safety-accessibility.md §3). The verification method is an open
  decision below.
- **Manage kids' accounts** (on the parent's profile): add a child (first name or nickname and
  date of birth only), see their devices, **Generate new code**, remove a device, delete the
  child's account. The existing child closets (docs/closets.md) move into these accounts.
- **Codes:** 8 characters, no look-alike characters, single use, expire after 24 hours.
  Generating a new code cancels the old one. Codes are stored hashed and attempts are rate
  limited.
- **Child device:** *I have a code from my parent* on the launch screen → enter code → the
  device sets up unlock with the device PIN or fingerprint. The child never has an email,
  phone or password.
- Child accounts always use child defaults: private, no messages, no adult contact, no
  location, nothing shared publicly.

## Phase 3: Cloud backup

1. **Backup file (works everywhere first):** *Back up now* creates one encrypted file
   (outfits, closets, photos). It is saved with the system share sheet or file picker to
   iCloud Drive, Google Drive or OneDrive. *Restore* opens it after signing in. The file is
   encrypted with a key held by the member's account, so it is useless without signing in, and
   Wearence never receives it.
2. **Automatic backup:** iCloud on iOS. Google Drive (the app's private folder) on Android.
   OneDrive through Microsoft sign-in, both platforms. Each needs its own developer
   registration and review (Apple iCloud container, Google OAuth, Microsoft app
   registration).

## Phase 4: Password reset

*Forgot password* → code to the email address **and** code by SMS to the phone → new password
→ all other devices signed out. If either the email or the phone is lost, the member contacts
support; Atinuda staff check identity and reset by hand. That process is defined before launch.

## Resolved decisions (2026-10-10)

1. **Guardian authority:** a **payment-card check**. A small authorisation on the parent's card
   confirms an adult cardholder (through a payment provider such as Stripe). Wearence keeps only
   the outcome and the date, never card details.
2. **Teens (13–17)** keep **signing up themselves**, with teen protections (current policy). A
   parent is still needed for teen stylist and maker roles. Parent-created accounts with codes
   are for **under-13s**.
3. **Sign-in is by email.** The phone number is used only to confirm identity and for password
   reset.
4. **SMS provider: decided later.** Phase 1 ships with email confirmation only. The phone step,
   and so the phone half of password reset (Phase 4), switch on when a provider is chosen.
5. **Order:** Phase 1 → 2 → 3a → 4 → 3b.

## Still to set up before the phases that need them

- Phase 2: a payment provider account (for example Stripe) for the card check.
- Phase 3b: Apple iCloud container, Google OAuth client and Microsoft app registration.
- Phase 4: the SMS provider, and the support process for members who lose their email or
  phone.
