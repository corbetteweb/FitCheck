import assert from 'node:assert/strict';
import test from 'node:test';

import { completedOutfitEvents, outfitLifecycleEvent } from '../src/features/intelligence/events.ts';
import type { FitCheckDraft, PublishedFitCheck } from '../src/features/fitcheck/outfits.ts';

const draft: FitCheckDraft = {
  images: [{ id: 'image-1', uri: 'file://synthetic.jpg' }],
  garments: [{ id: 'garment-1', category: 'Top' }],
  flowStartedAt: '2026-10-31T12:00:00.000Z',
};

test('resume and replacement abandonment preserve the same Flow correlation', () => {
  const resumed = outfitLifecycleEvent(draft, 'flow.resumed', {
    at: new Date('2026-10-31T12:05:00.000Z'),
    reason: 'resume-from-capture',
  });
  const abandoned = outfitLifecycleEvent(draft, 'flow.abandoned', {
    at: new Date('2026-10-31T12:06:00.000Z'),
    reason: 'replaced-by-new-outfit',
  });
  assert.equal(resumed?.flowId, 'flow:wearence:outfit:image-1');
  assert.equal(abandoned?.flowId, resumed?.flowId);
  assert.equal(resumed?.correlationId, resumed?.flowId);
  assert.deepEqual(resumed?.properties, { reason: 'resume-from-capture', photoCount: 1, garmentCount: 1 });
  assert.deepEqual(abandoned?.properties, { reason: 'replaced-by-new-outfit', photoCount: 1, garmentCount: 1 });
});

test('completed outfit trace carries created, step and outcome events under one Flow', () => {
  const fit: PublishedFitCheck = {
    id: 'fit-synthetic',
    closetId: 'own',
    visibility: 'private',
    images: draft.images,
    garments: draft.garments,
    publishedAt: '2026-10-31T12:10:00.000Z',
  };
  const events = completedOutfitEvents(draft, fit, new Date('2026-10-31T12:10:00.000Z'));
  assert.deepEqual(events.map((event) => event.eventName), [
    'flow.created',
    'flow.step.completed',
    'flow.step.completed',
    'flow.step.completed',
    'flow.completed',
  ]);
  assert.equal(new Set(events.map((event) => event.flowId)).size, 1);
  assert.equal(events.at(-1)?.entityRef, 'outfit:fit-synthetic');
  assert.equal(events.at(-1)?.properties?.durationMs, 600000);
});

test('drafts without a photo do not emit lifecycle events', () => {
  assert.equal(outfitLifecycleEvent({ images: [], garments: [] }, 'flow.abandoned'), undefined);
});
