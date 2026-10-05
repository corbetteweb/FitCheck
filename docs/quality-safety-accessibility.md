# Wearence Quality, Safety & Accessibility Baseline

Status: implementation baseline for pre-production development. This document is product/engineering guidance, not legal advice. Jurisdiction-specific counsel is required before production launch where noted.

## 1. Accessibility baseline

Wearence targets WCAG-aligned, cross-platform accessible interaction.

Required implementation rules:
- Every interactive control has an accessible name and semantic role.
- Focus order follows visual/task order.
- Status, validation, error, and completion changes are announced accessibly.
- Color is never the sole carrier of meaning.
- Touch targets and spacing must remain usable on supported phone and tablet form factors.
- Foreground/background contrast must meet the product accessibility standard.
- Images that communicate meaning require alternative text; decorative images do not.
- Dynamic type/text scaling must not make required actions unreachable.
- Keyboard interaction on web must expose all primary actions.
- The on-screen keyboard never covers the field being typed in. Screens are built on
  `ScreenShell`, which handles this on iOS (scroll insets) and Android (edge-to-edge, so the
  scroll area shrinks by the keyboard's height). Screens with forms must use `ScreenShell`,
  or handle the keyboard themselves, and keep forms inside its scroll view.
- Reduced-motion preferences should be respected for non-essential animation.
- Buttons and links use the shared `Pressable` (`apps/mobile/src/components/Pressable.tsx`), not
  React Native's directly. It dims on press (and shrinks slightly unless reduced motion is on),
  dims a little on hover, and shows a copper focus ring (accent, about 5.6:1 on the background)
  for keyboard focus only. Opacity and the ring never change a control's own colours.
- Accessibility smoke tests are part of release verification.

## 2. Neutral age gate and minor protections

Wearence uses a neutral age screen rather than asking a leading question such as "Are you over 18?"

Product defaults:
- Under 13: no independent account. A verified parent/legal guardian must create and manage a child profile.
- Ages 13-17: independent teen account may be allowed subject to jurisdiction/app-store requirements, with stricter privacy and social defaults.
- 18+: adult defaults.

Child defaults:
- profile not publicly discoverable
- direct messaging disabled
- adult-to-child contact disabled
- precise location sharing disabled
- commercial personalization disabled
- parent controls deletion and child-data review

Teen protections:
- private/restricted defaults
- restricted unsolicited adult contact
- precise location sharing off by default
- safety/report/block controls prominent
- age-inappropriate content unavailable

Higher-risk capabilities must not rely solely on a self-declared age where stronger assurance is warranted.

Implementation: `packages/safety` (`@fitcheck/safety`, shared by the app and API) defines age-band decisions, child-account creation guards, and child defaults.

## 3. Parent-created child accounts and parental authority

A child account can only be created from an authenticated adult account after parental/legal-guardian authority is verified and required consent is recorded.

Technical contract:
1. guardian account authenticated
2. authority status = verified
3. required parental consent timestamp recorded
4. child profile created with strict defaults
5. only authorized guardian(s) can manage account/privacy/deletion
6. raw identity documents are not retained by Wearence unless legally necessary
7. retain only the minimum verification outcome and audit metadata needed

Potential verification methods must be selected after legal/privacy review and may include a compliant third-party identity/consent provider. The verification must establish parental/legal-guardian authority, not merely adulthood.

FTC resources:
- https://www.ftc.gov/business-guidance/privacy-security/verifiable-parental-consent-childrens-online-privacy-rule
- https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions
- https://www.ftc.gov/business-guidance/resources/childrens-online-privacy-protection-rule-six-step-compliance-plan-your-business

Production gate: counsel must review COPPA, state requirements, and applicable international child-privacy requirements before child accounts launch.

## 4. Sexual-content and nudity policy

Wearence is a fashion platform with no sexual-content product category.

Prohibited:
- pornography and sexual acts
- sexually explicit imagery
- sexual solicitation
- fetish content
- sexualized nudity
- sexual exploitation
- grooming and sextortion
- CSAM/CSAE
- any sexualized depiction of a minor

Context matters. Ordinary non-sexual fashion presentation, standard swimwear, athletic wear, editorial/artistic fashion, and lingerie are not automatically sexual content. Moderation uses the presentation, pose, framing, caption, audience, and other contextual signals. Borderline content may be held for review.

Implementation: photos are screened before sharing with Google Cloud Vision SafeSearch (`screeningDecision` in `packages/safety/src/screening.ts`, `POST /content/screen`; see `docs/safety.md`). `contentPolicyDecision` in `packages/safety` (`@fitcheck/safety`, shared by the app and API) separates ordinary fashion contexts from prohibited sexual content and automatically escalates sexualized/exploitative minor content.

Platform references:
- Apple App Review Guidelines, User-Generated Content: https://developer.apple.com/app-store/review/guidelines/
- Google Play User Generated Content policy: https://support.google.com/googleplay/android-developer/answer/9876937
- Google Play Child Endangerment / Child Safety Standards: https://support.google.com/googleplay/android-developer/answer/9878809

## 5. Zero-tolerance enforcement

Pre-publication:
- automated safety screening may hold clearly prohibited or high-risk content
- high-risk child-safety content must not be published while review is pending
- ordinary fashion content should not be rejected solely because it contains exposed skin

Post-publication:
- every FitCheck/profile/comment/reaction/future message surface exposes reporting
- users can block abusive users
- automated flags and user reports create moderation cases
- serious violations may trigger immediate temporary restriction pending review

Child-safety escalation:
- suspected CSAM/CSAE gets critical priority
- preserve only evidence needed for investigation/reporting under approved retention controls
- restrict access to authorized safety personnel
- follow legally required reporting and preservation procedures
- maintain a designated child-safety point of contact before social production launch

## 6. Moderation review workflow

Case states:
`received -> triaged -> under_review -> actioned -> closed`

Escalation may occur from received, triaged, or under-review states. Closed cases can be reopened for appeal/correction.

Priority:
- urgent: child safety, threats or someone in danger
- high: sexual content, harassment, hate, privacy violations
- normal: impersonation, spam/scams, other

Reviewer evidence:
- reported object
- reporter category/context
- relevant user/content history
- prior enforcement
- automated-safety signals
- evidence snapshot subject to privacy/retention rules

Enforcement:
- no action
- content removal
- warning
- feature restriction
- temporary suspension
- permanent ban
- child-safety escalation

Every action records:
- actor
- timestamp
- reason/policy
- evidence references
- old/new state
- enforcement action
- appeal/correction history

Implementation: `packages/safety` (`@fitcheck/safety`, shared by the app and API) defines states, valid transitions, enforcement vocabulary, and severity prioritization. The API's `/reports` and `/moderation/cases` routes (`apps/api/src/moderation`) run the queue, actions, appeals and retention; see `apps/api/README.md`.

## 7. Privacy-preserving trend analytics

Operational user data and commercial/aggregate insight outputs are separate domains.

A commercial insight is releasable only if:
- it is aggregated
- it is de-identified
- it contains no direct identifiers
- configured minimum cohort/privacy thresholds are satisfied
- deletion/suppression requirements have been applied

Never sell or expose a user's identifiable wardrobe/activity stream as a trend product.

Deletion architecture:
- account/content deletion propagates to operational stores
- derived analytics must support suppression/recomputation where reasonably required
- de-identified aggregate outputs need documented retention and deletion treatment
- raw precise location is not required for fashion trend reporting unless separately justified and consented

Implementation: `canReleaseCommercialInsight` provides a release guard for commercial insight outputs.

## 8. Sex-offender-registry screening evaluation

Decision for the current product phase: do not implement broad automated account exclusion based on public registry name matching.

Reasons:
- identity matching can create false positives
- names alone are insufficient to establish identity
- lawful use, notice, appeal, retention, and jurisdiction rules require specialist review
- collecting and retaining background-screening data adds privacy/security risk
- a general social-fashion account does not currently justify universal registry screening

If a future higher-trust/high-risk role creates a validated need, evaluate a compliant identity/background-screening provider with:
- lawful-purpose review by jurisdiction
- strong identity matching
- user notice where required
- human review
- correction/appeal process
- data minimization and retention controls
- vendor/security diligence

Public-registry name matching alone must never automatically ban a user.

## 9. Materials literacy and care safety

Garment care knowledge has three levels:
1. fiber/material knowledge
2. fabric/construction knowledge
3. garment-specific manufacturer care label

The manufacturer label overrides generic Wearence care guidance for a specific item.

The catalog models:
- fiber family/source
- material subtype and aliases
- garment composition percentages
- fabric construction
- manufacturer care label
- generic care, storage, stain, repair, longevity, and environmental guidance
- provenance and source citations

Implementation:
- `packages/catalog/src/types.ts`
- `packages/catalog/src/materials.ts`

Primary source hierarchy:
1. regulators/standards
2. established fiber authorities
3. university textile-extension resources
4. established laundering authorities
5. manufacturer technical references for manufacturer-specific fibers/trademarks

Core sources:
- FTC Care Labeling Rule: https://www.ftc.gov/legal-library/browse/rules/care-labeling-textile-wearing-apparel-certain-piece-goods-text
- University of Georgia Fiber Types: https://site.extension.uga.edu/textiles/textile-basics/fiber-types/
- University of Georgia Understand Your Fibers: https://site.extension.uga.edu/textiles/textile-basics/understand-your-fibers/
- Woolmark care guidance: https://www.woolmark.com/care/how-to-wash-wool/
- Woolmark garment care: https://www.woolmark.com/care/care-for-wool/
- Lenzing glossary: https://reports.lenzing.com/annual-and-sustainability-report/2025/company/glossary.html
- American Cleaning Institute microfiber guidance: https://www.cleaninginstitute.org/cleaning-tips/clean-home/ask-aci/ask-aci-microplastics-laundry

## 10. Release gates

Before production social launch:
- privacy policy and community guidelines published
- terms prohibit sexual exploitation and other prohibited UGC
- report + block verified end to end
- moderation queue connected to persistent storage and staff access controls
- child-safety escalation process and contact assigned
- age gate verified on all signup paths
- deletion flow tested
- accessibility smoke test completed on Android, iPhone/iPad, and web
- App Store / Play policy review completed against then-current requirements

Before child accounts launch:
- legal/privacy review complete
- verifiable parental-consent/authority provider selected where required
- parent review/delete controls complete
- child defaults verified
- data retention schedule approved

Before commercial trend analytics launch:
- privacy review complete
- de-identification and aggregation thresholds approved
- suppression/deletion path tested
- no direct identifiers or raw identifiable activity in commercial outputs
