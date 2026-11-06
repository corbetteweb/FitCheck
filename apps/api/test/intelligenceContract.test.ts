import assert from 'node:assert/strict';
import test from 'node:test';
import { ALLOWED_EVENT_PROPERTIES, createWearenceEvent } from '../src/intelligence/service.ts';

const base = {
  occurredAt: '2026-11-06T12:00:00.000Z',
  actorId: 'acct_abcdefghijklmnop',
  properties: { step: 'upload', stepCount: 3, durationMs: 1200, photoCount: 2, reason: 'retry', feedback: 'helpful', offline: true, unknown: 'no' },
};

test('every Wearence event emits only Atinuda-approved properties', () => {
  for (const eventName of Object.keys(ALLOWED_EVENT_PROPERTIES) as Array<keyof typeof ALLOWED_EVENT_PROPERTIES>) {
    const event = createWearenceEvent({ ...base, eventName, eventId: 'evt:contract:' + eventName });
    assert.deepEqual(Object.keys(event.properties).sort(), ALLOWED_EVENT_PROPERTIES[eventName].filter(key => key in base.properties).sort());
    assert.deepEqual(event.consentContext, { analytics: 'opted-in' });
  }
});

test('nested, null and nonfinite analytics properties are omitted', () => {
  const event = createWearenceEvent({ ...base, eventName: 'flow.completed', eventId: 'evt:contract:invalid', properties: { durationMs: Number.POSITIVE_INFINITY, stepCount: null, other: { email: 'private' } } });
  assert.deepEqual(event.properties, {});
});
