# Blocking and reporting

These are the product rules behind the block and report features. The records match `Block` and
`Report` in `docs/data-model.md`. The logic lives in `apps/mobile/src/features/safety`. Report reasons and priorities come from
the shared `@fitcheck/safety` package (`packages/safety`), so the app and API agree.

## Blocking

- **What blocking does:** it ends follows and pending follow requests in **both** directions at
  once.
- **One gate for interactions:** every interaction between two accounts goes through
  `canInteract(blocks, actor, target, interaction)`. That covers follow, comment, react, message
  and viewing profile content. Comments, reactions and messaging don't exist yet, so when they're
  built they must call this gate, and they'll inherit blocking automatically.
- **Discovery:** feeds, editors' picks, Discover and "Creators to follow" leave out accounts
  blocked in either direction (`isBlockedEitherWay`).
- **No notification:** the blocked account is never told it was blocked or unblocked.
- **Review and unblock:** members can see and unblock accounts under Profile → Blocked accounts.
  Unblocking does not restore follows.
- The official Wearence Editorial account can be unfollowed but not blocked or reported from its
  profile.
- **Child accounts (pending):** stricter defaults depend on the *Parent-created child accounts*
  story. The plan is that a parent-controlled `contactPolicy` decides who can follow or contact a
  child, and is checked inside `canInteract` before the block list.

## Reporting

- **Where you can report:** post cards (More options → Report post) and profiles (Report account)
  today. Comments, reactions and messages will use the same `/report?type=&id=` screen when they
  exist.
- **Reasons:** child safety, threats or someone in danger, nudity or sexual content, harassment or
  bullying, hate, impersonation, privacy violation, spam or scam, and something else. Each report
  has an optional note of up to 1,000 characters.
- **Priority:**
  - **Urgent:** child safety, and threats or imminent harm. The confirmation for these tells the
    reporter to contact emergency services if someone is in immediate danger.
  - **High:** sexual content, harassment, hate, and privacy violations.
  - **Normal:** everything else.
  - `reviewQueue` sorts urgent first, then high, then normal, oldest first within each.
- **Confirmation:** the reporter sees a confirmation with no investigation details, and can block
  the account straight from it. Reported posts are hidden from the reporter's feeds.
- **Privacy:** the reported account never sees who reported it or their note
  (`publicReportView`).
- **Evidence:** each report stores what the reporter saw (title and text) in case the content is
  later edited or deleted.
- **Removed content:** a post with `moderationStatus: 'removed'` never ranks, and shows a
  "Removed" placeholder wherever it's rendered directly.

## Moderation API

Each report is saved on the device first, so a confirmed report is never lost. It is then
sent to `POST /reports` (see `apps/api/README.md`) and marked `submitted` with the API's
receipt. Reports that can't be sent stay `queued` and are sent on the next launch or report;
the API ignores repeats.

On the API:

1. **Cases:** reports about the same item join one moderation case. The moderation team
   works the queue urgent first, then oldest first, and every step is recorded in the case's
   audit trail with the moderator's name.
2. **Actions:** content removal, warnings, feature restrictions, temporary suspensions, bans
   and child-safety referrals. Each needs a recorded reason, and an appeal can reverse them.
   The app can read the actions in force from `GET /moderation/enforcement`.
3. **Retention (decided 2026-10-04):** closed cases and their evidence are deleted after 12
   months, except child-safety cases, which may have to be preserved for authorities.
4. **Urgent reports (decided 2026-10-04):** child safety and threats are handled
   automatically the moment they arrive, including out of hours:
   - **Escalation:** the case skips triage and opens as `escalated`, due within 1 hour.
   - **Alert:** an email goes to **reports@atinuda.io** (`REPORTS_EMAIL`), once per case. It
     contains only the case id, reason, what was reported, the number of reports, the steps
     taken and the due time. Evidence and the reporter's details stay in the queue. A failed
     email is recorded in the audit trail and retried every 5 minutes.
   - **Interim hold:** a post, comment or message reported for child safety is hidden from
     everyone at once, and shows as "Under review", until a moderator acts or closes the
     case. Closing without action releases it.
   - **What isn't automatic:** threats are escalated and alerted but not hidden, and accounts
     are never suspended automatically, so a single false report can't take a post or
     account down.

**In the app:** on launch the app fetches `GET /moderation/enforcement` and caches it, so it
still applies offline.

- **Removed posts:** they never rank, and show a "Removed" placeholder wherever they're
  opened directly.
- **Suspended or banned accounts:** they're left out of feeds and suggestions, can't be
  followed, and their profile shows "Account unavailable" until a suspension ends.
- **Reversed actions:** when an appeal reverses an action, it stops applying at the next
  launch.

**Not built yet:**

- Storing cases in a database.
- Linking reports to signed-in accounts instead of the device's member id.

## Photo screening

Decided 2026-10-04: outfit photos are checked with **Google Cloud Vision SafeSearch** before
they are shared.

1. **Checking:** when a member publishes, the app sends the photo to the API's
   `POST /content/screen`.
   - The API asks Vision for SafeSearch only, applies the shared policy
     (`packages/safety/src/screening.ts`), and returns the outcome.
   - The photo is not stored by FitCheck. Google processes it to return the rating, under
     Google Cloud's data terms.
2. **Outcomes:**
   | Outcome | When | What happens |
   | --- | --- | --- |
   | Allowed | Ordinary fashion, including swimwear and athletic wear | Published normally |
   | Limited | Nudity possible, very racy, or Vision gave no answer | Published, but only the owner can see it, with a note saying why |
   | Blocked | Sexual content likely | Not published. The draft is kept so the member can choose another photo. |
3. **Under-18s:** members under 18 get stricter thresholds. Racy-likely or possible nudity
   is blocked.
4. **Offline or service down:** the outfit still publishes, as "only you can see this until
   the photo is checked". It is checked automatically once back online.
5. **Photos that can't be checked:** a photo the app cannot read for checking is kept private
   to its owner.
6. **Limits:** the API refuses to start in production without `GOOGLE_VISION_API_KEY`. Each
   address can check 60 photos an hour.

**Cost:** the first 1,000 checks a month are free, then about $1.50 per 1,000 (Google Cloud
pricing, October 2026).

**Not covered yet:**

- **Known child-abuse imagery:** matching against known images needs PhotoDNA, an
  application from Atinuda.
- **Moderator review of limited photos:** this needs photo storage, which is a later decision.
