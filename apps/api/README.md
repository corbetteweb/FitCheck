# @fitcheck/api

Node/TypeScript API for FitCheck. It currently serves the fashion catalog that powers
brand, retailer, store-location and product autocomplete in the creation flow.

It has no runtime dependencies and runs TypeScript directly with Node's built-in type
stripping (Node 22.18+). The framework decision in `docs/architecture.md` is still open;
the handlers are kept small so they can move into NestJS or another framework unchanged.

## Run

```sh
npm run api                       # from the repo root, watches for changes
PORT=4000 CORS_ORIGINS=http://localhost:8081 npm start --workspace @fitcheck/api
```

Point the app at it with `EXPO_PUBLIC_CATALOG_API_URL` (see `apps/mobile/.env.example`).
Without that variable, or when the API is unreachable, the app searches the same seed
catalog on-device.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | Listen port |
| `HOST` | `0.0.0.0` | Listen address |
| `CORS_ORIGINS` | none | Comma-separated browser origins allowed to call the API, or `*` |

## Endpoints

### `GET /catalog/search`

| Param | Required | Notes |
| --- | --- | --- |
| `kind` | yes | `brand`, `retailer`, `location` or `product` |
| `q` | yes | Matched against names and aliases, ignoring case, accents and punctuation, with small-typo tolerance |
| `limit` | no | 1–20, default 5 |
| `category` | no | Garment category. Ranks brands known for it higher; filters products |
| `retailerId` | no | Filters locations to that retailer; ranks brands the retailer carries higher |
| `brandId` | no | Filters products to that brand; ranks retailers that carry it higher |

Response: `{ "kind": "brand", "results": [ ... ] }`. Errors: `{ "error": { "code", "message" } }`.

### `GET /catalog/:kind/:id`

Resolves a stored catalog id to its record: `{ "kind", "result" }`, or 404.

### `GET /health`

`{ "status": "ok" }`

## Catalog data

Seed data and search logic live in `packages/catalog` and are shared with the app's
offline fallback. Add brands there with their common spellings as `aliases`.
