import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AppError, appErrorFromResponse, describeAppError, toAppError } from '../src/features/errors/appError.ts';

test('maps HTTP statuses to error kinds', () => {
  const validation = appErrorFromResponse(422, { error: { code: 'invalid_garment', message: 'Add a category.', fields: { category: 'Required', bad: 1 } } });
  assert.equal(validation.kind, 'validation');
  assert.equal(validation.retryable, false);
  assert.equal(validation.code, 'invalid_garment');
  assert.deepEqual(validation.fields, { category: 'Required' });

  assert.equal(appErrorFromResponse(401).kind, 'permission');
  assert.equal(appErrorFromResponse(429).kind, 'network');
  assert.equal(appErrorFromResponse(503).retryable, true);
  assert.equal(appErrorFromResponse(500).kind, 'server');
  assert.equal(appErrorFromResponse(404).retryable, false);
  assert.equal(appErrorFromResponse(500, 'not json').message, 'Something went wrong on our side.');
});

test('distinguishes offline from other connection failures', () => {
  const fetchFailure = new TypeError('Network request failed');
  assert.equal(toAppError(fetchFailure, { isOffline: true }).kind, 'offline');
  assert.equal(toAppError(fetchFailure).kind, 'network');
  const timeout = Object.assign(new Error('aborted'), { name: 'AbortError' });
  assert.equal(toAppError(timeout).kind, 'network');
});

test('keeps existing AppErrors and applies fallbacks', () => {
  const original = new AppError('validation', 'Add a photo.');
  assert.equal(toAppError(original, { isOffline: true }), original);
  assert.equal(toAppError(new Error('disk full'), { fallback: 'storage' }).kind, 'storage');
  assert.equal(toAppError('weird').kind, 'unknown');
});

test('describes errors with a text label, reassurance and retry only when useful', () => {
  const offline = describeAppError(new AppError('offline', 'x'), { action: 'publish your outfit', reassurance: 'Your draft is saved.' });
  assert.equal(offline.label, 'Offline');
  assert.match(offline.message, /publish your outfit/);
  assert.match(offline.message, /Your draft is saved\./);
  assert.equal(offline.retryLabel, 'Try again');

  const validation = describeAppError(new AppError('validation', 'Add a photo first.'));
  assert.equal(validation.retryLabel, undefined);
  assert.notEqual(validation.label, offline.label);
});
