import { Collection } from '../storage/collection.ts';

export const INTELLIGENCE_OUTBOX_COLLECTION = 'intelligence_event_outbox';

export type WearenceIntelligenceEvent = {
  eventId: string;
  eventName: 'flow.created' | 'flow.step.started' | 'flow.step.completed' | 'flow.step.blocked' | 'flow.resumed' | 'flow.completed' | 'flow.abandoned' | 'outcome.observed' | 'recommendation.accepted' | 'recommendation.rejected' | 'friction.observed' | 'feature.used';
  eventVersion: 1;
  contractVersion: '1.0.0';
  organizationId: 'org:wearence';
  occurredAt: string;
  sourceProduct: 'wearence';
  sourceRef: string;
  flowId?: string;
  actorRef: string;
  entityRef?: string;
  correlationId?: string;
  causationId?: string;
  consentContext: { analytics: 'opted-in' };
  properties: Record<string, string | number | boolean | null>;
};

type Delivery = {
  id: string;
  event: WearenceIntelligenceEvent;
  attempts: number;
  nextAttemptAt: string;
  lastError?: string;
  createdAt: string;
};

const ALLOWED_PROPERTY_KEYS = new Set([
  'step', 'stepCount', 'durationMs', 'visibility', 'photoCount', 'garmentCount',
  'entryPoint', 'reason', 'feedback', 'offline', 'editing',
]);

function cleanProperties(value: unknown): WearenceIntelligenceEvent['properties'] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const clean: WearenceIntelligenceEvent['properties'] = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (!ALLOWED_PROPERTY_KEYS.has(key)) continue;
    if (item === null || ['string', 'number', 'boolean'].includes(typeof item)) clean[key] = item as string | number | boolean | null;
  }
  return clean;
}

export function createWearenceEvent(input: {
  eventId: string;
  eventName: WearenceIntelligenceEvent['eventName'];
  occurredAt: string;
  actorId: string;
  flowId?: string;
  entityRef?: string;
  correlationId?: string;
  causationId?: string;
  sourceRef?: string;
  properties?: unknown;
}): WearenceIntelligenceEvent {
  if (!/^evt:[A-Za-z0-9._:-]{1,180}$/.test(input.eventId)) throw new Error('invalid_event_id');
  if (!Number.isFinite(Date.parse(input.occurredAt))) throw new Error('invalid_occurred_at');
  if (!/^acct_[A-Za-z0-9_-]{16}$/.test(input.actorId)) throw new Error('invalid_actor');
  if (input.flowId && !/^flow:[A-Za-z0-9._:-]{1,180}$/.test(input.flowId)) throw new Error('invalid_flow_id');
  return {
    eventId: input.eventId,
    eventName: input.eventName,
    eventVersion: 1,
    contractVersion: '1.0.0',
    organizationId: 'org:wearence',
    occurredAt: new Date(input.occurredAt).toISOString(),
    sourceProduct: 'wearence',
    sourceRef: input.sourceRef || 'wearence:mobile',
    ...(input.flowId ? { flowId: input.flowId } : {}),
    actorRef: `member:${input.actorId}`,
    ...(input.entityRef ? { entityRef: input.entityRef.slice(0, 191) } : {}),
    ...(input.correlationId ? { correlationId: input.correlationId.slice(0, 191) } : {}),
    ...(input.causationId ? { causationId: input.causationId.slice(0, 191) } : {}),
    consentContext: { analytics: 'opted-in' },
    properties: cleanProperties(input.properties),
  };
}

export class IntelligenceOutbox {
  private readonly records: Collection<Delivery>;
  private readonly config: { endpoint?: string; token?: string; fetcher?: typeof fetch; now?: () => Date; canDeliver?: (event: WearenceIntelligenceEvent) => boolean };

  constructor(
    records: Collection<Delivery> = new Collection<Delivery>(INTELLIGENCE_OUTBOX_COLLECTION),
    config: { endpoint?: string; token?: string; fetcher?: typeof fetch; now?: () => Date; canDeliver?: (event: WearenceIntelligenceEvent) => boolean } = {},
  ) {
    this.records = records;
    this.config = config;
  }

  load() { return this.records.load(); }
  flush() { return this.records.flush(); }
  get pending() { return [...this.records.values()].length; }

  enqueue(event: WearenceIntelligenceEvent) {
    if (this.records.get(event.eventId)) return false;
    const now = (this.config.now ?? (() => new Date()))();
    this.records.set({ id: event.eventId, event, attempts: 0, nextAttemptAt: now.toISOString(), createdAt: now.toISOString() });
    return true;
  }

  async deliverDue() {
    // Remove ineligible records even when upstream delivery is disabled.
    for (const item of [...this.records.values()]) {
      if (!this.config.canDeliver?.(item.event)) this.records.delete(item.id);
    }
    if (!this.config.endpoint || !this.config.token) return { delivered: 0, failed: 0, disabled: true };
    const url = new URL(this.config.endpoint);
    if (url.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(url.hostname)) throw new Error('ATINUDA_INTELLIGENCE_URL must use HTTPS');
    const now = (this.config.now ?? (() => new Date()))();
    const due = [...this.records.values()].filter((item) => new Date(item.nextAttemptAt) <= now);
    let delivered = 0;
    let failed = 0;
    for (const item of due) {
      if (!this.config.canDeliver?.(item.event)) { this.records.delete(item.id); continue; }
      try {
        const response = await (this.config.fetcher ?? fetch)(url, {
          method: 'POST',
          redirect: 'error',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.config.token}` },
          body: JSON.stringify(item.event),
          signal: AbortSignal.timeout(8000),
        });
        if (!response.ok) throw new Error(`Atinuda returned ${response.status}`);
        this.records.delete(item.id);
        delivered += 1;
      } catch (error) {
        item.attempts += 1;
        const backoffSeconds = Math.min(3600, 15 * (2 ** Math.min(item.attempts - 1, 8)));
        item.nextAttemptAt = new Date(now.getTime() + backoffSeconds * 1000).toISOString();
        item.lastError = error instanceof Error ? error.message.slice(0, 180) : 'delivery failed';
        this.records.touch(item.id);
        failed += 1;
      }
    }
    return { delivered, failed, disabled: false };
  }
}
