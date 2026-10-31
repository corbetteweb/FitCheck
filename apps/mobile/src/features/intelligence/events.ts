import { useCallback } from 'react';

import { apiCall } from '@/features/api/client';
import { useSession } from '@/features/session/SessionContext';

export type IntelligenceEventName =
  | 'flow.created'
  | 'flow.step.started'
  | 'flow.step.completed'
  | 'flow.step.blocked'
  | 'flow.resumed'
  | 'flow.completed'
  | 'flow.abandoned'
  | 'outcome.observed'
  | 'recommendation.accepted'
  | 'recommendation.rejected'
  | 'friction.observed'
  | 'feature.used';

export type IntelligenceEventInput = {
  eventId: string;
  eventName: IntelligenceEventName;
  occurredAt: string;
  flowId?: string;
  entityRef?: string;
  correlationId?: string;
  causationId?: string;
  properties?: Record<string, string | number | boolean | null>;
};

export { completedOutfitEvents, outfitEventId, outfitFlowId, outfitLifecycleEvent } from './outfitFlowEvents';

export async function submitIntelligenceEvent(token: string, event: IntelligenceEventInput) {
  return apiCall('/intelligence/events', { method: 'POST', token, body: event, unavailable: 'Product analytics is unavailable.' });
}

/** Privacy-safe, non-blocking product telemetry. */
export function useIntelligenceTelemetry() {
  const session = useSession();
  const enabled = session.status === 'signed_in' && session.member?.ageBand === 'adult' && session.member.analyticsOptIn === true;

  const emit = useCallback(async (event: IntelligenceEventInput) => {
    if (!enabled) return false;
    await session.authorized((token) => submitIntelligenceEvent(token, event));
    return true;
  }, [enabled, session]);

  const emitBestEffort = useCallback((event: IntelligenceEventInput) => {
    void emit(event).catch(() => undefined);
  }, [emit]);

  return { enabled, emit, emitBestEffort };
}
