import type { IncomingMessage } from 'node:http';

import { ageBand, minimumAgeFor } from '@fitcheck/safety';

import { ApiError, bearer, readJson, type Reply } from '../http.ts';
import type { AccountService } from '../accounts/service.ts';
import { createWearenceEvent, type IntelligenceOutbox, type WearenceIntelligenceEvent } from './service.ts';

const EVENT_NAMES = new Set<WearenceIntelligenceEvent['eventName']>([
  'flow.created', 'flow.step.started', 'flow.step.completed', 'flow.step.blocked',
  'flow.resumed', 'flow.completed', 'flow.abandoned', 'outcome.observed',
  'recommendation.accepted', 'recommendation.rejected', 'friction.observed', 'feature.used',
]);

export async function handleIntelligenceRoute(
  request: IncomingMessage,
  url: URL,
  accounts: AccountService,
  outbox: IntelligenceOutbox,
  now: () => Date = () => new Date(),
): Promise<Reply | undefined> {
  if (url.pathname !== '/intelligence/events') return undefined;
  if (request.method !== 'POST') throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');

  const { account } = accounts.authenticate(bearer(request));
  if (ageBand(account.birthDate, now(), minimumAgeFor(account.countryCode)) !== 'adult') {
    throw new ApiError(403, 'analytics_not_available', 'Cross-product analytics is not available for this account.');
  }
  if (!account.analyticsOptIn) throw new ApiError(403, 'analytics_consent_required', 'Turn on product analytics before sharing this event.');

  const raw = await readJson(request);
  const input = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {};
  const eventName = String(input.eventName ?? '') as WearenceIntelligenceEvent['eventName'];
  if (!EVENT_NAMES.has(eventName)) throw new ApiError(422, 'unsupported_event', 'That event type is not supported.');
  try {
    const event = createWearenceEvent({
      eventId: String(input.eventId ?? ''),
      eventName,
      occurredAt: String(input.occurredAt ?? ''),
      actorId: account.id,
      flowId: typeof input.flowId === 'string' ? input.flowId : undefined,
      entityRef: typeof input.entityRef === 'string' ? input.entityRef : undefined,
      correlationId: typeof input.correlationId === 'string' ? input.correlationId : undefined,
      causationId: typeof input.causationId === 'string' ? input.causationId : undefined,
      properties: input.properties,
    });
    const queued = outbox.enqueue(event);
    return { status: queued ? 202 : 200, body: { accepted: true, duplicate: !queued, eventId: event.eventId } };
  } catch (error) {
    if (error instanceof Error && /^invalid_/.test(error.message)) throw new ApiError(422, 'invalid_event', 'The event is not valid.');
    throw error;
  }
}
