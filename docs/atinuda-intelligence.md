# Atinuda Intelligence integration

Wearence remains the system of record for accounts, outfits, safety and social state. Atinuda receives only privacy-safe product events that help measure flows, friction and outcomes.

## Data path

```
Wearence mobile/web
  -> authenticated Wearence API
  -> persistent Wearence Intelligence outbox
  -> Atinuda product-events endpoint
```

The mobile app never receives the Atinuda integration credential.

## Consent and age boundary

- Product analytics is off by default.
- Only signed-in adult accounts can enable it.
- Teen accounts cannot enable or submit cross-product analytics.
- Child closets never create independent accounts and are not included in the event payload.
- The account settings surface explains what is shared and can turn consent off again.
- Events contain pseudonymous account/outfit references and a narrow property allowlist.
- Photos, names, email, phone, messages, birth dates, credentials and precise location are not sent.

## Wearence server configuration

Configure these only in the Wearence API environment:

- `ATINUDA_INTELLIGENCE_URL` — the HTTPS URL of Atinuda's `/api/intelligence/product-events.php` endpoint.
- `ATINUDA_INTELLIGENCE_TOKEN` — the server-to-server product token configured in Atinuda's private `product_events.wearence` entry.
- `DATA_STORE=firestore` — required in production so the outbox survives restarts.

If durable storage is unavailable in production, the Intelligence route is not enabled. If Atinuda is temporarily unavailable, events remain in the outbox and retry with bounded exponential backoff. An Atinuda outage never blocks an outfit save.

## Outfit Flow v1

A new outfit receives a stable Flow identity when its first photo enters the persisted draft. On successful publish Wearence emits an idempotent lifecycle trace:

- `flow.created`
- capture step completed
- categorize step completed
- visibility step completed
- `flow.completed`

The completion event includes only bounded operational facts such as step count, duration, visibility, photo count and garment count.

## Release gate

Before enabling in production:
1. configure the same source token on both server sides without committing it;
2. verify Firestore-backed outbox persistence;
3. opt in with a synthetic adult test account;
4. publish a synthetic outfit;
5. confirm one correlated Flow is visible in Atinuda;
6. simulate Atinuda unavailable, confirm Wearence still publishes, then confirm retry delivers once;
7. verify consent off and teen accounts produce no cross-product event.
