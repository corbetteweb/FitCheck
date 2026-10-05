# Closets and outfit visibility

Code: `apps/mobile/src/features/fitcheck/closets.ts` (rules, tested in `test/closets.test.ts`).
Screens: Portfolio (closet switcher), `app/closets.tsx` (manage), post preview and outfit detail
(who can see an outfit).

## Who can see an outfit

- Every saved outfit is **private** (only its owner) or **community** (shared).
- New outfits are private unless the member chooses **Share with the community** when saving.
- Private is a finished state, not a draft. Switching between the two on the outfit's detail
  screen keeps the outfit, its photos and garment details.
- Photos are sent for screening only when an outfit is shared, never for private outfits.
  A shared outfit stays visible only to its owner until every photo is checked and allowed.
  If one photo is blocked, the outfit is not shared, and the member can keep it private.
- Outfits saved before this change were published to share, so they stay **community**.
- The community feed still shows sample posts only. Members' outfits are kept on their
  device; when a server feed is added, it should take only outfits for which `isOnCommunity`
  is true.

## Closets

- Every member has their own closet (`closet-own`). It cannot be deleted.
- An **adult** account can add up to 6 **child's closets**. Teens and younger cannot.
  - The adult confirms they are the child's parent or legal guardian; the confirmation time
    is kept on the closet (`guardianConfirmedAt`).
  - Only a first name or nickname is asked for, nothing else about the child.
  - The child does not sign in. The closet is managed from the adult's account on this device.
- **Outfits in a child's closet are always private.** No sharing choice is offered, and even an
  outfit marked community by mistake is treated as private. Their photos are never sent for
  screening. Sharing from a child's closet would need its own guardian controls and review
  before it is added.
- **Active closet:** Portfolio shows one closet at a time and says which. New outfits are saved
  to it, and the post preview names it when there is more than one.
- **Renaming:** any closet can be renamed.
- **Deleting** a child's closet asks first, then deletes the closet, every outfit in it and
  their photos from the device (photos another outfit still uses are kept). The app then
  shows the member's own closet.
- **Export:** not available yet. When added, it should export each closet the adult manages,
  with a child's closet clearly labelled and kept private.
- An outfit whose closet is missing (for example, from damaged saved data) moves to the
  member's own closet and is made private.

## Saved data

Outfits, closets and the active closet are saved together in `@fitcheck/portfolio-state`
(version 3). Versions 1 and 2 are upgraded when loaded.
