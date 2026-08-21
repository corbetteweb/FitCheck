# FitCheck Domain Model

## Design principle

The core graph is:

**People → Wardrobes → Garments → Fits → Brands → Reactions → Trends**

A garment must remain identifiable across multiple outfits so FitCheck can eventually measure rewear, wardrobe utilization, preferences, and trend signals.

## User

Represents a FitCheck account.

Key fields:
- id
- username
- displayName
- bio
- avatarUrl
- accountVisibility
- createdAt
- updatedAt

Relationships:
- owns one Wardrobe
- creates many Fits
- follows many Users
- has many followers
- creates Reactions

## Wardrobe

Represents a user's collection of known garments.

Key fields:
- id
- userId
- createdAt

Relationships:
- belongs to User
- contains many Garments

## Garment

A reusable clothing/accessory entity.

Key fields:
- id
- wardrobeId
- category
- subcategory
- productName
- primaryColor
- material
- sourceType
- purchasePrice (optional)
- acquiredAt (optional)
- createdAt
- updatedAt

Relationships:
- belongs to Wardrobe
- optionally references Brand
- optionally references Store / Maker
- appears in many Fits through FitGarment

## Brand

Key fields:
- id
- name
- slug
- website (optional)
- verified

## Fit

A posted outfit / FitCheck.

Key fields:
- id
- userId
- imageUrl
- caption
- visibility
- occasion (optional)
- styleTags
- status
- capturedAt
- publishedAt
- createdAt
- updatedAt

Relationships:
- belongs to User
- contains many Garments through FitGarment
- receives many Reactions

## FitGarment

Join entity connecting reusable garments to an outfit.

Key fields:
- fitId
- garmentId
- layer / position (optional)
- notes (optional)

This entity allows the same Garment to appear in many Fits.

## Follow

Key fields:
- followerUserId
- followedUserId
- status
- createdAt

Statuses can support public accounts and private-account approval.

## Reaction

Structured feedback on a Fit.

Key fields:
- id
- fitId
- userId
- type
- createdAt

Initial reaction types:
- GREAT_FIT
- GREAT_COLORS
- LOVE_THE_SHOES
- CREATIVE
- GREAT_REUSE

A user should generally have at most one reaction of each type per Fit.

## Critique

Optional constructive written feedback. This can be deferred until moderation systems are ready.

Key fields:
- id
- fitId
- userId
- body
- moderationStatus
- createdAt
- updatedAt

## Block

Key fields:
- blockerUserId
- blockedUserId
- createdAt

## Report

Key fields:
- id
- reporterUserId
- targetType
- targetId
- reason
- details (optional)
- status
- createdAt

## MediaAsset

Separating uploaded media metadata from Fit keeps storage concerns extensible.

Key fields:
- id
- ownerUserId
- storageKey
- mediaType
- width
- height
- status
- createdAt

A Fit references a MediaAsset rather than depending directly on a storage provider URL.

## Trend intelligence (future)

Commercial analytics should be derived from aggregated/de-identified signals rather than exposing identifiable user data.

Potential aggregate dimensions:
- garment category
- brand
- color
- material
- style
- source
- season
- broad geography where appropriate and privacy-safe
- time period

Potential signals:
- views
- saves
- reactions
- outfit frequency
- rewear frequency
- portfolio retention

Trend intelligence is intentionally downstream of the consumer product and should not complicate the v1 posting experience.
