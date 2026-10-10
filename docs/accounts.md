# Accounts, family accounts and backup (design)

Status: **proposed**, from decisions on 2026-10-10. Today accounts live only on the device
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
| Devices: public keys, last seen | Wearence API | Device unlock and "sign out everywhere" |
| Outfits, photos, closets, preferences | The device, backed up to the member's cloud | Decision 3: personal content stays with the member |
| Shared (community) outfits, public profiles | Wearence API, once the community feed is server-backed | Others must be able to see them; only what the member chose to share |
| Moderation cases and reports | Wearence API | Safety; retention rules in docs/safety.md |

Passwords are stored only as salted scrypt hashes. Phone numbers and emails are never shown to
other members.

## Phase 1: Accounts and sign-in

**Launch screen:** *Sign in* · *Create account*. Existing on-device accounts get *Create
account* pre-filled and keep their outfits (they are already on the device).

**Create account (13 and over):**
1. Email, password (at least 12 characters, checked against common passwords), date of birth
   and country (the existing neutral age gate decides adult or teen).
2. Confirm email with a 6-digit code (sent from verify@atinuda.io, as verification is today).
3. Confirm phone with a 6-digit SMS code (needed for password reset, decision 6).
4. Turn on device unlock: the device creates a key pair in its secure hardware, usable only
   after fingerprint, face or device PIN. The API keeps the public key.

**Sign in:**
- *On a device already set up:* fingerprint, face or PIN. The device signs a challenge from the
  API with its key, so the server knows it is that device and that its owner unlocked it.
- *On a new device:* email and password, then a code sent to the email address. The new
  device then sets up its own unlock.

**Sessions:** short-lived access tokens plus a refresh token kept in the device's secure
storage. *Sign out* ends this device's session; *Sign out everywhere* revokes all devices.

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

## Open decisions

1. **SMS provider** for phone codes (for example Twilio Verify): cost per message and who holds
   the account.
2. **How guardian authority is verified** before a parent can create a child account. Under-13
   accounts need verifiable parental consent; acceptable methods include a payment-card check,
   a government ID check, or a knowledge-based or video check. Wearence keeps only the
   outcome.
3. **Teens (13–17):** keep self sign-up with teen protections (current policy), or require a
   parent for all under-18s?
4. **Sign-in identifier:** email only, or email or phone.
5. **Order:** Phase 1 → 2 → 3a → 4 → 3b is suggested. Phase 1 can begin before decisions 1–2;
   the SMS step plugs in when the provider is chosen.
