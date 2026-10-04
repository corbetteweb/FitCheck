# Wearence editorial content

The official **Wearence Editorial** account makes sure a new member's Home and Discover are
never empty, and shows from day one what the product is about: culture, craft, care, reuse
and the life of clothing.

Items marked **Proposed** are starting defaults for the product owner to confirm or change.

## Default follow

- Every new account follows Wearence Editorial once, on first launch.
- Members can unfollow from the profile like any other creator. Unfollowing is permanent:
  the default is never re-applied (`defaultsApplied` in the stored social state).
- Installs that already had follows from before this change get the default once as well.
- The account is marked **Official** wherever its name appears.

## Content kinds

| Kind | Purpose | Example |
| --- | --- | --- |
| Trend | What is emerging this season, framed around longevity | "Autumn 2026: the chore coat comes back" |
| Gallery | Curated sets of community or editorial photos | "Resoled, rewaxed, reworn" |
| Style inspiration | Ways to wear and rewear pieces | "Three ways to wear an inherited blazer" |
| Garment story | The life of one garment or material | "The life of a wool coat" |
| Maker spotlight | Designers, makers, repairers | "Inside a neighbourhood cobbler" |
| Collection | Seasonal or thematic edits | "Made to last: the autumn edit" |

Every piece carries style tags from the shared vocabulary (`features/feed/styleTags.ts`)
so feed personalization can rank it alongside member posts. Tags describe clothing and
aesthetics only, never personal traits.

## Volume and cadence (Proposed)

- **At launch:** at least 15 pieces covering all six kinds, and at least one piece for
  every style tag offered at onboarding. The seed set in `features/feed/posts.ts` meets
  this with placeholder copy.
- **Ongoing:** 2–3 pieces a week; one seasonal collection a quarter; one maker spotlight
  a month.
- **Freshness:** Home's editors' picks show the 3 newest pieces, so publishing weekly
  keeps the fallback current.

## Ownership and moderation

- **Editorial owner (decided 2026-10-04): the product owner, Timothy Corbette.** Owns the
  calendar, writes or commissions pieces, approves publication, and replaces the
  placeholder seed copy before launch.
- Editorial posts go through the same moderation and reporting paths as member posts.
  The Official badge does not exempt them.
- Featuring a member's outfit in a gallery requires that member's opt-in, and credits
  them.
- Placeholder copy in the seed set names no real people or businesses, and must be
  replaced before public launch.

## Fallbacks before personalized recommendations

1. **Home:** shows posts from followed creators, newest first. If none exist (including
   after unfollowing everyone), it shows the 3 newest editorial pieces under
   "Editors' picks", explains why, and keeps "Creators to follow" visible.
2. **Discover:** always opens with "From the Wearence editors" (collections, spotlights,
   garment stories, galleries), then the static explore sections.
3. **Personalization** (separate story) ranks within these lists by declared style
   interests. It reorders and reduces content, and never empties a section.

## Moving to the API

Today the account, posts and default follow live on the device. When the API exists:

- Editorial posts become ordinary posts from the official account.
- The default follow becomes a server-side step in account creation, keeping the same
  once-only rule.
