# Wearence Editorial POC — UX and implementation specification

Status: Proposed, not production-ready. Project: https://app.asana.com/1/511428060108268/project/1220326833164102

## Vision and design system
An editorial fashion experience featuring the member's *own wardrobe*, consented real community looks, garment knowledge and a local-services marketplace. Nine user-supplied magazine layouts inspire (not license copying) oversized headings, expressive portrait photography, art-directed spreads, monochrome/cream blocks, asymmetry, restrained plum/navy/wine accents and substantial white space. Keep official Wearence logo and familiar navigation. Mobile must be easy for novices; tablet and desktop need intentionally composed spreads rather than stretched mobile cards.

Experience rules: one prominent action per view, clear optional contextual instructions, legible progress, inviting but never automatic sharing, 44px+ touch targets, keyboard/screen-reader support, reduced motion, WCAG 2.2 AA target, clearly explained privacy and no child-account assumptions.

## Sitemap and connected user journeys
- Launch: light/dark logo + “Your style lives longer”; accessible entry.
- Intro: magazine-style explanation of archive, discovery, care, community and vendors.
- Sign-up: personal / community / vendor paths with valid accessible inputs; no pretend live social sign-in.
- Profile: responsive side portrait plus username on wide screens, bio/style, featured looks and collection links.
- Wardrobe: editorial cover, collection spreads, full inventory filters and search, capture/import.
- Individual item: flat lay, worn, label, detail photography; tags, material/care, pairings, wear counts and local care links.
- Outfit detail: real magazine feature, clickable garment associations, save/share/remix.
- Materials: photographic taxonomy with qualified material, care, durability and sustainability information.
- Dashboards: wardrobe composition, usage, cost-per-wear (only where known), care opportunities and demo metrics labeled accurately.
- Marketplace: editorial vendor/product/service collections with commercial disclosure and demo-only transactions.
- Local vendors: filters, vendor detail, contact/save; show real availability/distance only with genuine data and consent.
- Social: people-centered editorial feed with saves, comments, follows, sharing, report/block and constructive feedback.
- Bulk import: select photos → organize → review suggestions → save private → optionally publish.

Crosslinks: profile → wardrobe → garment → linked outfits/materials/vendors; social → outfit → garments; dashboard → action; bulk import → private wardrobe.

## Bulk upload and organization
Accept multiple photos from desktop dropzone and mobile picker (HEIC support only where verified). Validate type/size/count, display previews and item-level progress, cancel/retry errors, preserve successful items and prevent duplicate import. Photo grouping must distinguish same garment's worn, flat-lay, label and detail images; show duplicate suggestions with merge/split controls. Suggested garment types, colors, brands, materials and occasions require confidence/uncertainty indicators and manual overrides; mark any simulated AI as simulated. Batch add/remove tags, categories, season, occasion, location, brand, capsule and visibility. Support select-all-visible, per-item exceptions and undo. Everything remains private by default.

Acceptance test: stage 35 photos, group into 20 garments, flag a duplicate, manually split a group, batch-tag at least 12, correct at least one suggestion, save privately, cross-link five items into two outfits; verify retry, keyboard and no accidental publication.

## Non-destructive photo treatments
Offer original / enhancement previews for orientation, crop, lighting, focal framing and background simplification. Do not falsify skin tone or garment color. Always keep original; allow override. The POC must distinguish working enhancement from visual simulation.

## Demo data and components
One labeled fictional adult with 40–60 fully inventoried garments/accessories, 10–15 linked outfits, 5+ editorial collections, appropriate licensed or synthetic imagery, material/care labels, and realistic but clearly simulated social/vendor activity.

Entities: Person, WardrobeItem, ItemPhoto(type: flatlay|worn|label|detail), Outfit, OutfitItem, Material, Tag, Collection, UploadBatch, PhotoSuggestion, SocialPost, Vendor, ServiceListing, ConsentRecord. Each owned item has privacy/visibility, timestamps and crosslinks.

Reusable UI: MagazineMasthead, EditorialCover, FeatureSpread, ResponsiveEditorialGrid, ArtDirectedImage, ProfileHero, GarmentCard, OutfitCard, PhotoGallery, FilterDrawer, FloatingPrimaryNav, ContextualHint, EmptyState, UploadQueue, BatchToolbar, GroupReview, SuggestionConfidence, PrivacySelector, MaterialPanel, VendorCard, SocialCard, InsightsCard. Preserve Home, Discover, centered Capture, Portfolio/Wardrobe, Profile nav destinations; Marketplace reachable as a dedicated destination until nav research settles.

## Release gates and hosting
1. Original moodboard, IA/flows, responsive high-fidelity treatments, token and component specification.
2. Functional isolated prototype with 12+ interconnected screen routes, complete demo data and bulk import draft experience.
3. Deploy only to isolated Hostinger preview; do not touch wearence.atinuda.io or real member data. Already observed: rosybrown-swallow-861709.hostingersite.com has index.html, app.js, CSS, wardrobe scripts and image assets. Back up and verify existing content, HTTPS, deployment, screenshots and rollback before updating.
4. Mobile/tablet/large-desktop visual testing, user journeys, screen-reader/keyboard tests, empty/error flows, image quality/performance, 35-photo import scenario and pilot usability report.

Integration boundaries: Atinuda Intelligence and User Flows should later consume versioned consent-aware domain events and journey states. No production integration, authentication, child-safety or native EAS acceptance is implied by the editorial POC.
