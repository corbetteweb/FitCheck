# Stylist profiles

A verified stylist can publish a public profile, and members can find stylists in Discover.

## Who can be public

- Only **approved stylist applications** (reviewed by the Atinuda team; docs/persona-onboarding.md).
- Only **adults**. Applicants under 18 (whose application needed a parent's approval) are
  never listed; their profile stays private, as before.
- The stylist chooses to publish, and can update or remove the profile at any time
  (Profile → Roles → View profile → Public profile).

## What is public

| Field | From |
| --- | --- |
| Name on the profile | Entered when publishing (defaults to the member's display name) |
| About | Optional, up to 500 characters |
| Specialties | Stylist setup (Wearence style tags) |
| Where they work, remote sessions | Stylist setup |
| Links | Stylist setup (website and portfolio links); only `https` links are kept |
| Contact preference | Stylist setup |
| Booking link | Optional, `https` only |

Never public: the application, its id or token, email addresses, date of birth, and outfits
(the portfolio of outfit photos is not published yet; photos stay on the device).

Bookings and payments happen with the stylist directly, not through Wearence.

## API

- `GET /stylists?specialty=&area=&remote=1&limit=` lists public profiles, newest first
  (limit 1–50, default 20). `area` matches part of a service area.
- `GET /stylists/:id` returns one profile, or 404 when it is not public.
- `GET | PUT | DELETE /verification/applications/:id/stylist-profile` with the applicant
  token: the stylist's own profile (including whether it is hidden), publish or update it,
  or remove it. Publishing answers 403 `not_verified`, `not_stylist` or `under_18`.

Profiles are stored in Firestore (`stylist_profiles`). A profile stops being listed if its
application is no longer an approved adult stylist application.

## Safety

- Members can report a profile from its page. Reports go to the moderation queue as an
  account report for the profile (atinuda.io/wearence/moderation).
- A profile is hidden while moderation has it removed or held, or its account suspended or
  banned. The stylist sees that it is hidden; it comes back if the action is reversed.
