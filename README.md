# Wearence

> **The product is Wearence** (formerly FitCheck). Everything people see says Wearence: the
> app, emails, the parent approval page and the atinuda.io staff pages. The old name stays
> only in internal identifiers: this repository, the `@fitcheck/*` packages, the
> `fitcheck-api` Cloud Run service and its URL, Firestore collections and code names. Changing
> those would move the API's address and stored data without changing anything users see.

This is a cross-platform fashion platform by **Atinuda LLC** for documenting real wardrobes, understanding personal style, discovering fashion, preserving fashion knowledge, and extending the useful life and story of clothing.

## Product mission

### Fashion has a life.

What we wear has origins, materials, makers, meaning and memories. Good clothing can be maintained, repaired, reimagined, shared and eventually passed on. Our mission is to help people understand, celebrate and extend the entire life of what they wear—connecting personal style with **culture, craft, knowledge, reuse, longevity, provenance and community**.

### Mission pillars

**Culture · Craft · Identity · Knowledge · Reuse · Longevity · Provenance · Community**

Product decisions should be evaluated against a central question:

> Does this help people understand fashion, express themselves, care for what they own, preserve knowledge, connect with others, or extend the life and story of clothing?

The platform should take fashion seriously as culture, expression, craft and memory. It should encourage responsible ownership and reuse rather than treating fashion primarily as disposable consumption or engagement-driven appearance rating.

## Product direction

The long-term product is a **living fashion knowledge graph connected to people's real wardrobes**.

A garment can connect to:

- the people who own, wear, care for, and eventually inherit it
- outfits and personal style history
- a user's evolving **Styleprint** (working name for the personal-style intelligence layer)
- designers, makers, brands, retailers, and store locations
- fibers, fabrics, materials, construction, finishes, and craft
- cultural and historical context
- care instructions and how-to knowledge
- cleaning, alterations, repairs, restoration, and garment service history
- tailors, cobblers, dry cleaners, leather specialists, and other care providers
- community recommendations for trusted care providers
- wear count, cost per wear, repairability, longevity, and heirloom potential
- provenance, memories, and eventual transfer to another generation

Longer-term knowledge features can teach practical skills such as tying a tie, wrapping hair, polishing shoes, treating stains, patching tears, and understanding when specialist care is preferable to DIY work. Materials and fabrics should support deeper educational drill-downs rather than being treated as simple text tags.

The desired lifecycle is broader than conventional fashion consumption:

**Discover → Acquire → Wear → Style → Care → Learn → Repair → Rewear → Preserve → Pass On**

## Core application experience

The initial experience centers on a simpler loop while the larger knowledge graph develops:

**Get dressed → Capture → Review → Tag → Share → Get constructive feedback → Build your style history.**

### Planned v1 experience

- Authentication
- Home / personalized social feed
- Capture or upload an outfit photo
- Review and edit the photo
- Categorize garments and tag brands, stores, makers, products, and materials
- Post and share an outfit
- Personal style portfolio
- Followers / following
- Fit and garment detail views
- User profile and style interests
- Constructive reactions and feedback
- Safety, reporting, and blocking foundations

## Future ecosystem

Planned product areas include:

- professional personas for stylists, makers, brands, retailers, and clothing-care providers
- community-added and community-recommended care providers
- garment care, repair, alteration, restoration, and service records
- longevity, repairability, cost-per-wear, and heirloom concepts
- fashion how-to and knowledge content
- structured fiber, fabric, material, construction, and provenance information
- culturally informed fashion education
- personalized recommendations informed by Styleprint
- aggregate and de-identified fashion insights where appropriate

## Technical foundation

- React Native + Expo
- TypeScript
- Expo Router
- React Native Web
- NativeWind / Tailwind-based design system
- Node.js / TypeScript backend
- PostgreSQL
- Cloud media storage
- Automated testing and CI/CD
- Accessibility-first component design

## Product ownership and namespace

- Company: Atinuda LLC
- Product name: **Under research / rename in progress**
- Working repository name: FitCheck
- Company domain: atinuda.io
- Current development iOS bundle identifier: `io.atinuda.fitcheck`
- Current development Android application ID: `io.atinuda.fitcheck`
- Personal-style intelligence layer: **Styleprint** (working name; trademark clearance required)

The final product name, bundle/application identifiers, deep-link scheme, and related branding should be updated before production release after trademark/domain clearance.

Third-party frameworks, libraries, components, fonts, images, and other assets remain subject to their respective licenses. Tailwind Plus licensed materials must not be redistributed as a standalone component library.

## Status

Application foundation and product development are in progress. The current product name is temporary while a more distinctive, defensible brand is researched.
