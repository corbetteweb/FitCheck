# Persona onboarding: scope

This is the scope for the Asana story **Choose my FitCheck persona during onboarding**. It also
fixes the shared foundation that three later stories build on:

- **Manage a verified brand or company profile**
- **Manage a retailer or store-owner profile**
- **Build a professional stylist profile**

It also pulls in the neutral age screen from **Define age-gating and minor protections**.

## Decisions (made 2026-10-03)

| Question | Decision |
| --- | --- |
| Roles at launch | All five: style enthusiast, stylist, independent maker, brand / company, retailer / store. Anyone can choose a role, but professional and business tools unlock only after verification. |
| Verification | An email-domain check first, with manual review as the fallback. |
| Age | A neutral date-of-birth step during onboarding. |

## Goals

1. **Easy start:** a new member becomes a style enthusiast with as few steps as possible.
   Everything else is optional or can be skipped.
2. **Roles:** members can pick, or later add, the roles that describe how they take part. One
   account can hold several compatible roles.
3. **Role-specific setup:** each role changes which setup questions and tools appear. Browsing,
   following and posting never depend on a role.
4. **Verification:** business and professional capabilities require it. A role that is still
   unverified gets no badge and no professional tools.
5. **Age:** age is collected neutrally, and it drives safe defaults for minors.
6. **Accessibility:** every step is accessible, and each choice is explained in plain language.

## Onboarding flow

| Step | Skippable | What happens |
| --- | --- | --- |
| 1. Welcome | — | The mission line, and what the next steps will ask for. |
| 2. Date of birth | No | A neutral date picker (see [Age](#age)). It never mentions a cutoff and never reacts to the age entered while the member is typing. |
| 3. How do you take part? | Yes, defaults to enthusiast | A multi-select of roles. Enthusiast is always on. Each other role shows one plain line on what it unlocks, and that it needs verification. |
| 4. Role setup | Yes, per role | Short forms for each chosen role (see [Role setup](#role-setup)). Any role can be finished later from Profile. |
| 5. Style interests | Yes | The existing interests screen, embedded as a step. |
| 6. People to follow | Yes | Creators to follow. Wearence Editorial is already followed by default. |
| Done | — | Lands on Home. Roles waiting for verification show as **Pending** in Profile. |

- **Existing members:** they see the flow once, with their saved interests filled in. If they
  don't finish the date-of-birth step, nothing they can already do is lost, but the minor-safe
  defaults below apply until they do.
- **Accessibility:** the flow shows "Step N of 6" and keeps a logical focus order. Roles and
  interests are checkboxes; date of birth uses native pickers. The Back button never loses
  answers.

## Roles

| Role | Unlocks without verification | Unlocks after verification |
| --- | --- | --- |
| Style enthusiast | Everything a member can do today | — |
| Stylist | Specialties, services and portfolio fields on their profile, marked **Unverified**. These are hidden from discovery. | A verified badge, appearing in stylist discovery, and booking or contact preferences |
| Independent maker | Maker fields on their profile, marked **Unverified** | A verified badge, and becoming taggable as a maker in the catalog |
| Brand / company | Starting a brand claim | An official organization profile linked to the catalog brand, team members, and labelled promoted content |
| Retailer / store | Starting a store claim | A business profile linked to catalog retailers and locations, plus staff |

- **Role state:** each role a member holds has a state: `active` (enthusiast only),
  `pending_verification`, `verified`, `rejected` or `revoked`. Rejected and revoked roles can
  apply again with new evidence.
- **Combining roles:** any combination is allowed (for example enthusiast + stylist + maker).
- **Brand and retailer roles act on an organization, not the person.** The member applies to
  manage a specific catalog brand or retailer. Several members can manage one organization
  (team access is part of the business-profile stories).

## Role setup

| Role | Questions |
| --- | --- |
| Stylist | Specialties (from the style vocabulary), service area or remote, website and portfolio links, how clients should contact you |
| Independent maker | What you make (catalog categories), materials you work with (from the knowledge graph), website or shop link |
| Brand / company | Find your brand in the catalog, or propose a new one; official website; your role at the company; a work email |
| Retailer / store | Find your store or retailer, or propose a new one; locations; website; your role; a work email |

- Catalog search reuses the `/catalog/search` autocomplete.
- A proposed new brand or retailer becomes an `unverified` catalog record, with a link to the
  application.

## Verification

### 1. Email-domain check (first)

1. The applicant enters the organization's website and a work email.
2. The address must be at the same registrable domain as the website (`jane@koio.com` for
   `koio.com`), and not at a free email provider (Gmail, Outlook, iCloud, Yahoo, Proton and
   similar).
3. A one-time code is sent to that address. Entering it **verifies the role automatically**.
4. For stylists and makers, the domain is the one on their own website. Many won't have one;
   they go straight to manual review.

### 2. Manual review (fallback)

- **When it's used:** when the domains don't match, the address is at a free provider, or the
  applicant asks for review.
- **What the applicant can submit:** links (portfolio, social, store listing), a business
  registration number, and a short note.
- **Review queue:** the Atinuda team works through it on atinuda.io (dashboard → FitCheck reviews), alerted by email at verify@atinuda.io, within 2 business days. Each decision records who made it, when,
  and why. Applicants see "Pending review" and get the outcome in the app.
- **Feedback on rejection:** the applicant gets a reason they can act on, and may reapply.

### Rules for both paths

- **Re-check:** a verified business role is re-checked if the website's domain changes, or if
  the role gets an upheld **impersonation** report (from the report reasons added in #27).
- **Limit:** one pending application per role per account at a time.

## Age

- **How it's asked:** date of birth, collected neutrally. There's no default year, no hint about
  any threshold, and the answer isn't read back.
- **Where the member lives:** the same step asks "Where do you live?". The answer is suggested
  from the device's region and the member can change it. The country sets the minimum age
  (`minimumAgeFor` in `packages/safety/src/regions.ts`, decided 2026-10-04):
  - EU/EEA countries and the UK use their GDPR digital age of consent, from 13 to 16. For
    example Germany, Ireland and the Netherlands use 16, France 15, Italy and Spain 14, and
    the UK and Sweden 13.
  - Everywhere else, including the US, uses 13.
  - The table must be confirmed by legal review before launch. Some rows come from a 2019
    list.
  - Members who joined before the question existed have no country, so 13 applies to them.
- **Under the minimum age** (13, or the country's age where that's higher):
  - Account creation stops with a neutral message.
  - Nothing is stored except a short-lived flag that stops an immediate retry on the same
    device.
  - The parent-created child accounts story is the separate route for children.
- **13–17:** minor-safe defaults.
  - A private profile by default.
  - Stylist and maker roles only, with a parent or guardian's approval (decided 2026-10-04).
    Brand and store roles are 18+. See [Parental approval](#parental-approval-for-teen-roles).
  - Not suggested to adult accounts.
  - Contact limited to people they follow back. This covers messaging once it exists, and goes
    through the `canInteract` gate.
  - No promoted or commercial content.
- **18 and over:** the standard experience.
- **Self-declared age isn't proof.** As the age-gating task says, self-declared age alone is not
  enough for higher-risk capabilities. Business roles are already gated by verification. Any
  future high-risk feature must add its own age assurance step.
- **Storage:** date of birth is stored privately, never shown, and used only to work out an age
  band. The API should store it encrypted.

## Data model additions

```text
Account
  birthDate            (private; drives ageBand)
  ageBand              under_minimum | teen | adult (derived; not stored client-side long-term)

RoleMembership
  userId, role         enthusiast | stylist | maker | brand | retailer
  organizationId?      catalog brand or retailer id (brand / retailer roles)
  status               active | pending_verification | verified | rejected | revoked
  setup                role-specific answers
  requestedAt, decidedAt?

VerificationRequest
  id, membershipId, method   email_domain | manual
  website, workEmail?, evidenceLinks[], note?
  status               awaiting_code | pending_review | approved | rejected
  reviewerId?, decisionReason?, createdAt, decidedAt?
```

## Parental approval for teen roles

13–17-year-olds may request stylist or maker roles if a parent or guardian approves.

1. **Request:** in role setup, the teen gives a parent or guardian's email. The application
   starts as "Waiting for a parent or guardian". The API re-checks the age band, the role
   (stylist or maker only) and the email.
2. **Email to the parent:** the email explains the role and the under-18 protections, and
   links to an approve/decline page served by the API. The link:
   - works for 7 days and is single-use
   - can be re-sent from Profile (rate-limited), which replaces the old link
   - is stored only as a hash
3. **Approve:** the application goes to the normal review queue (verify@atinuda.io, 2 business
   days).
4. **Decline:** the application is closed, and the teen sees "Your parent or guardian did not
   approve this role."
5. **What doesn't change:** the teen's minor-safe defaults stay in place, even after
   verification.

This is email-based approval, chosen by the product owner. It does not prove the person is the
parent. Stronger checks belong with the parent-created child accounts story.

## Professional profiles

Profile → Roles → **View profile** opens the member's stylist, brand or store profile
(`app/pro-profile/[role].tsx`), built from their setup answers by
`features/account/profiles.ts`.

- **Visibility:** until the role is verified, only the member can see the profile, and it
  says so along with the review reason and an **Edit setup** button. Once verified it shows a
  verified badge.
- **Stylists:** specialties, where they work (area and remote), how clients contact them,
  links, and their published outfits as the portfolio.
- **Brands:** website, products from the catalog, the retailers that stock them, the team
  (the applicant as owner), and the rule that promoted posts are always labelled and never
  shown to under-18s.
- **Stores:** website, locations and brands carried from the catalog, and the team.
- **Proposed organizations:** a brand or store that isn't in the catalog yet says it joins
  once the application is reviewed.

**Still to come:** public profiles served by the API, and stylist discovery. Team
invitations, analytics and promoted content are business tools, listed below.

## Out of scope here

These belong to other stories or later work:

- **The full profile pages:** the brand, retailer and stylist profile stories, which build on
  `RoleMembership`.
- **Business tools:** team invitations and delegated access, analytics, promoted content.
- **Payments and paid memberships.**
- **Third-party business verification (KYB):** can be added later behind the same
  `VerificationRequest` model.
- **The full age-assurance policy, and the parent-created child accounts story.**

## Build plan

| PR | Contents | Depends on |
| --- | --- | --- |
| 1 | The onboarding flow (steps 1–6) on the device. Age screen and age bands with minor-safe defaults. The role picker and the `RoleMembership` model with pending states. Profile shows roles and their status, and lets members add a role later. | Nothing; can start now |
| 2 | Role setup forms. Evidence capture for applications. The domain-match and free-mail rules as tested pure functions. "Pending review" and "Unverified" UI states. | PR 1 |
| 3 | API endpoints for role applications. Sending and checking one-time codes. A review queue for the Atinuda team, with an audit trail. | Email via Hostinger SMTP; reviewer tokens instead of an admin UI |

## Open questions

1. ~~Who reviews applications, and how fast?~~ **Decided 2026-10-04:** the Atinuda team
   reviews on atinuda.io (dashboard → FitCheck reviews), within 2 business days. New
   applications that need a person are emailed to verify@atinuda.io.
2. ~~Which email provider sends the codes?~~ **Decided: Hostinger Email (SMTP).**
3. ~~Age of digital consent by region?~~ **Decided 2026-10-04: apply each country's age.**
   Countries that set a higher age, up to 16 in parts of the EU, use it.
4. ~~Teen stylists and makers?~~ **Decided 2026-10-04: yes, with parental approval.**
   Brand and retailer roles stay 18+.
