# FitCheck v1 Blueprint

## Product thesis

FitCheck helps people document, discover, and improve personal style while turning real-world outfit choices into useful fashion signals.

## Core loop

1. Get dressed
2. Capture a FitCheck
3. Review the photo
4. Tag garments, brands, stores, or makers
5. Share the fit
6. Receive constructive reactions and critique
7. Build a personal style history

## Primary mobile navigation

- Home
- Discover
- + FitCheck
- Portfolio
- Profile

## v1 screen flow

### 1. Authentication

Capabilities:
- Create account
- Sign in
- Password recovery
- Username selection
- Basic profile setup
- Later: Apple and Google sign-in

### 2. Home

Purpose: the primary social feed.

Capabilities:
- Fits from followed users
- Trending / recommended fits
- Reaction counts
- Quick access to create a FitCheck
- Entry point to creator profiles and fit detail

### 3. Discover

Purpose: find people, fits, brands, styles, and trends outside the following feed.

Capabilities:
- Search users
- Browse trending fits
- Filter by garment category, style, occasion, brand, color, and season

### 4. Capture FitCheck

Capabilities:
- Camera capture
- Front / rear camera
- Timer
- Upload existing image
- Permission-denied state
- Retake

### 5. Review

Capabilities:
- Preview image
- Crop
- Rotate
- Retake
- Continue to categorization

### 6. Categorize & Modify

The garment is a first-class entity rather than only free text attached to a photo.

Potential fields per garment:
- Category
- Subcategory
- Brand / maker
- Store / source
- Product name
- Color
- Material
- Style tags
- Price (optional)
- Owned / thrifted / borrowed / new
- Previously worn

Most metadata should remain optional in v1. Future computer vision can suggest tags.

### 7. Post / Share

Capabilities:
- Caption
- Visibility: public / followers / private
- Final preview
- Publish
- External sharing later

### 8. Fit Detail

Capabilities:
- Full image
- Creator summary
- Garment tags
- Reaction totals
- Structured constructive feedback
- Share action

### 9. Portfolio

Purpose: the user's personal style history.

Capabilities:
- Grid view
- Calendar / chronological view
- Outfit history
- Garment rewear history
- Favorites
- Basic style statistics

### 10. Profile

Purpose: identity and social presence, distinct from the Portfolio.

Capabilities:
- Profile image
- Username
- Bio
- Style interests
- Follower/following counts
- Account privacy
- Settings

### 11. Followers / Following

FitCheck should primarily use an asymmetric follower model rather than mutual friendship.

Capabilities:
- Follow / unfollow
- Private-account approval
- Followers list
- Following list
- Suggested users

## Constructive feedback model

FitCheck should favor structured positive or useful feedback over unrestricted negativity.

Examples:
- Great Fit
- Great Color Combination
- Love the Shoes
- Creative
- Great Reuse

A future critique prompt can ask: **What would make this fit better?**

Moderation, reporting, blocking, and abuse-prevention flows are required before public launch.

## Important empty and error states

- New user with no follows
- Empty portfolio
- No search results
- No followers
- Private profile
- Camera permission denied
- Upload failure
- Post failure
- Deleted FitCheck
- Blocked user
- Reported content
- Offline / degraded network state

## Sustainability opportunities

Potential measurable features:
- Rewear count
- Wardrobe utilization
- Cost per wear
- Thrift / vintage indicators
- Reuse challenges
- Long-lived favorite garments

## v1 success criteria

A user can:
1. Create an account
2. Capture or upload an outfit
3. Categorize at least the major garments
4. Publish it with chosen visibility
5. See the published fit in their portfolio
6. Follow another user
7. React constructively to another fit
8. View garment information on a fit
