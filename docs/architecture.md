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

## Proposed repository shape

```text
FitCheck/
├── apps/
│   ├── mobile/            # Expo app + React Native Web
│   └── api/               # Node/TypeScript API
├── packages/
│   ├── ui/                # shared design-system primitives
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
- design tokens and primitives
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
