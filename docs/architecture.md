# FitCheck Application Architecture

## Goals

- One product experience across Android, iOS, and modern browsers
- Type safety across client and server
- Feature-oriented organization
- Accessible UI primitives and consistent design tokens
- Clear separation between product/domain logic and infrastructure
- Architecture that can start small without blocking later scale

## Proposed stack

### Client
- React Native
- Expo
- TypeScript
- Expo Router
- React Native Web
- NativeWind for Tailwind-style utility classes across native and web
- Tailwind Plus / Tailwind UI as a visual and component-reference source for the web experience, adapted into shared FitCheck primitives where appropriate

### API
- Node.js + TypeScript
- REST-first API with an explicit contract
- Framework selection: NestJS is the leading option, but should be validated against deployment simplicity before implementation

### Data
- PostgreSQL
- ORM selection to be made during backend scaffold

### Media
- Object storage for original and processed images
- MediaAsset records in PostgreSQL
- Signed upload/download URLs where appropriate

### Authentication
- Email/password for initial development
- Provider abstraction for Apple/Google later
- Server-authoritative authorization

## Theming and design system

FitCheck will use a Tailwind-inspired design system shared across Android, iOS, and web.

### Strategy

- Use **NativeWind** in the Expo/React Native application so Tailwind utility conventions work across native and web targets.
- Treat **Tailwind Plus / Tailwind UI** as a source of high-quality patterns and visual references, especially for web layouts and interaction patterns.
- Do not assume Tailwind Plus React/HTML components can be copied directly into React Native. Rebuild or adapt those patterns using FitCheck's shared React Native primitives.
- Keep product-specific styling in FitCheck-owned design tokens so the product can evolve without becoming coupled to any third-party component library.

### Core theme tokens

The initial theme package should define semantic tokens rather than scattering raw values through screens:

```text
colors
├── background
├── surface
├── surface-muted
├── text
├── text-muted
├── border
├── primary
├── primary-foreground
├── accent
├── success
├── warning
└── danger

spacing
radius
typography
shadow
motion
breakpoints
```

Use semantic names such as `bg-surface`, `text-muted`, and `border-default` instead of tying application code directly to a specific palette shade.

### Theme modes

FitCheck should support:
- Light mode
- Dark mode
- System preference

The theme system should be token-driven so future branded themes or professional accounts can be introduced without rewriting components.

### UI primitives

The `packages/ui` package should start with accessible primitives such as:
- Button
- IconButton
- Text
- Heading
- Input
- TextArea
- Avatar
- Badge
- Card
- Chip / Tag
- Divider
- Modal / Sheet
- Menu
- Tabs
- Toast
- EmptyState
- LoadingState
- ErrorState

Feature screens should compose these primitives rather than define independent visual systems.

### Tailwind Plus licensing boundary

Tailwind Plus assets/components should only be used in accordance with the license held for the project. FitCheck's repository should not become a redistributable Tailwind Plus component library. Product-specific implementations belong in the application/design-system layer and should be treated as part of the FitCheck end product.

## Proposed repository shape

```text
FitCheck/
├── apps/
│   ├── mobile/            # Expo app + React Native Web
│   └── api/               # Node/TypeScript API
├── packages/
│   ├── ui/                # shared design-system primitives + NativeWind styles
│   ├── theme/             # FitCheck semantic design tokens and theme modes
│   ├── domain/            # shared domain types and validation
│   ├── config/            # shared tooling/configuration
│   └── api-client/        # typed API client
├── docs/
│   ├── v1-blueprint.md
│   ├── data-model.md
│   └── architecture.md
└── README.md
```

A workspace/monorepo keeps shared types and UI close while allowing the API and app to deploy independently.

## Client feature organization

Inside the application, organize by product capability rather than file type:

```text
features/
├── auth/
├── feed/
├── discover/
├── capture/
├── fits/
├── wardrobe/
├── portfolio/
├── profile/
├── social/
├── reactions/
└── moderation/
```

Each feature can own its screens, components, hooks, queries, mutations, tests, and domain adapters.

## API boundaries

Initial resource families:
- /auth
- /users
- /profiles
- /follows
- /fits
- /garments
- /wardrobes
- /brands
- /media
- /reactions
- /reports
- /blocks

## Accessibility baseline

Accessibility is a release requirement, not a later retrofit.

Initial expectations:
- semantic roles and labels
- sufficient target sizes
- keyboard support on web
- visible focus treatment
- screen-reader testing
- color contrast requirements
- no information conveyed by color alone
- reduced-motion consideration
- accessible camera/upload error states

## Privacy and safety baseline

Before public launch:
- account visibility controls
- blocking
- reporting
- content moderation path
- image deletion lifecycle
- clear data deletion path
- rate limiting / abuse controls
- minimal collection of personal information
- no sale of identifiable user activity as trend data

## Delivery strategy

### Phase 1 — Product shell
- Workspace setup
- Expo application
- navigation
- NativeWind setup
- semantic theme tokens
- light/dark/system theme switching
- accessible design-system primitives
- static screen shells

### Phase 2 — Core FitCheck loop
- authentication
- media capture/upload
- review
- garment categorization
- publishing
- portfolio

### Phase 3 — Social
- feed
- profiles
- follow graph
- reactions
- discovery

### Phase 4 — Safety and launch readiness
- moderation
- reporting/blocking
- privacy controls
- analytics
- observability
- CI/CD
- store builds

## Architecture decision rule

Prefer the simplest implementation that preserves clean domain boundaries. Avoid introducing distributed infrastructure, microservices, event buses, or specialized data stores until measured product requirements justify them.
