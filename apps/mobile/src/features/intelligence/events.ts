import { useCallback } from 'react';

import { apiCall } from '@/features/api/client';
import type { FitCheckDraft, PublishedFitCheck } from '@/features/fitcheck/outfits';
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

export function outfitFlowId(draft: Pick<FitCheckDraft, 'images'>) {
  const imageId = draft.images[0]?.id;
  return imageId ? `flow:wearence:outfit:${imageId}` : undefined;
}

export function outfitEventId(flowId: string, suffix: string) {
  return `evt:${flowId.replace(/^flow:/, '')}:${suffix.replace(/[^A-Za-z0-9._:-]/g, '-')}`;
}

export function outfitLifecycleEvent(
  draft: FitCheckDraft,
  eventName: 'flow.resumed' | 'flow.abandoned',
  { at = new Date(), reason }: { at?: Date; reason?: string } = {},
): IntelligenceEventInput | undefined {
  const flowId = outfitFlowId(draft);
  if (!flowId) return undefined;
  const suffix = eventName === 'flow.resumed' ? `resumed-${at.getTime()}` : `abandoned-${at.getTime()}`;
  return {
    eventId: outfitEventId(flowId, suffix),
    eventName,
    occurredAt: at.toISOString(),
    flowId,
    correlationId: flowId,
    properties: {
      ...(reason ? { reason } : {}),
      photoCount: draft.images.length,
      garmentCount: draft.garments.length,
    },
  };
}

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

export function completedOutfitEvents(draft: FitCheckDraft, fit: PublishedFitCheck, now = new Date()): IntelligenceEventInput[] {
  const flowId = outfitFlowId(draft);
  if (!flowId) return [];
  const startedAt = draft.flowStartedAt ?? fit.publishedAt;
  const end = now.toISOString();
  const durationMs = Math.max(0, now.getTime() - new Date(startedAt).getTime());
  const common = { flowId, correlationId: flowId };
  return [
    {
      eventId: outfitEventId(flowId, 'created'),
      eventName: 'flow.created' as const,
      occurredAt: startedAt,
      ...common,
      properties: { entryPoint: 'capture' },
    },
    {
      eventId: outfitEventId(flowId, 'capture-completed'),
      eventName: 'flow.step.completed' as const,
      occurredAt: startedAt,
      ...common,
      properties: { step: 'capture' },
    },
    {
      eventId: outfitEventId(flowId, 'categorize-completed'),
      eventName: 'flow.step.completed' as const,
      occurredAt: end,
      ...common,
      properties: { step: 'categorize', garmentCount: fit.garments.length, photoCount: fit.images.length },
    },
    {
      eventId: outfitEventId(flowId, 'visibility-completed'),
      eventName: 'flow.step.completed' as const,
      occurredAt: end,
      ...common,
      properties: { step: 'visibility', visibility: fit.visibility },
    },
    {
      eventId: outfitEventId(flowId, 'completed'),
      eventName: 'flow.completed' as const,
      occurredAt: end,
      ...common,
      entityRef: `outfit:${fit.id}`,
      properties: { stepCount: 4, durationMs, visibility: fit.visibility, editing: false },
    },
  ];
}
