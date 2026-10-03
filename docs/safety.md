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

## Until there is a moderation API

Reports are saved on the device with status `queued`. Each submit is written before the
confirmation appears, so a confirmed report is never lost.

When `/reports` exists (see `docs/architecture.md`), the API needs to:

1. Accept queued reports, then mark them `submitted`.
2. Keep evidence and audit history under a written retention policy. *(Proposed, needs a
   decision: keep resolved reports and evidence for 12 months, longer when legally required, for
   example child-safety reports that must be escalated to authorities.)*
3. Route urgent reports to a reviewer immediately, outside normal working hours as well.
