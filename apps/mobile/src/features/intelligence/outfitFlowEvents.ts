export type OutfitFlowDraft = {
  images: Array<{ id: string; uri: string }>;
  garments: Array<{ id: string; category: string }>;
  flowStartedAt?: string;
};

export type PublishedOutfitFlow = OutfitFlowDraft & {
  id: string;
  publishedAt: string;
  visibility: string;
};

export type OutfitFlowEvent = {
  eventId: string;
  eventName: 'flow.created' | 'flow.step.completed' | 'flow.resumed' | 'flow.completed' | 'flow.abandoned';
  occurredAt: string;
  flowId: string;
  entityRef?: string;
  correlationId: string;
  properties: Record<string, string | number | boolean | null>;
};

export function outfitFlowId(draft: Pick<OutfitFlowDraft, 'images'>) {
  const imageId = draft.images[0]?.id;
  return imageId ? `flow:wearence:outfit:${imageId}` : undefined;
}

export function outfitEventId(flowId: string, suffix: string) {
  return `evt:${flowId.replace(/^flow:/, '')}:${suffix.replace(/[^A-Za-z0-9._:-]/g, '-')}`;
}

export function outfitLifecycleEvent(
  draft: OutfitFlowDraft,
  eventName: 'flow.resumed' | 'flow.abandoned',
  { at = new Date(), reason }: { at?: Date; reason?: string } = {},
): OutfitFlowEvent | undefined {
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

export function completedOutfitEvents(draft: OutfitFlowDraft, fit: PublishedOutfitFlow, now = new Date()): OutfitFlowEvent[] {
  const flowId = outfitFlowId(draft);
  if (!flowId) return [];
  const startedAt = draft.flowStartedAt ?? fit.publishedAt;
  const end = now.toISOString();
  const durationMs = Math.max(0, now.getTime() - new Date(startedAt).getTime());
  const common = { flowId, correlationId: flowId };
  return [
    { eventId: outfitEventId(flowId, 'created'), eventName: 'flow.created', occurredAt: startedAt, ...common, properties: { entryPoint: 'capture' } },
    { eventId: outfitEventId(flowId, 'capture-completed'), eventName: 'flow.step.completed', occurredAt: startedAt, ...common, properties: { step: 'capture' } },
    { eventId: outfitEventId(flowId, 'categorize-completed'), eventName: 'flow.step.completed', occurredAt: end, ...common, properties: { step: 'categorize', garmentCount: fit.garments.length, photoCount: fit.images.length } },
    { eventId: outfitEventId(flowId, 'visibility-completed'), eventName: 'flow.step.completed', occurredAt: end, ...common, properties: { step: 'visibility', visibility: fit.visibility } },
    { eventId: outfitEventId(flowId, 'completed'), eventName: 'flow.completed', occurredAt: end, ...common, entityRef: `outfit:${fit.id}`, properties: { stepCount: 4, durationMs, visibility: fit.visibility, editing: false } },
  ];
}
