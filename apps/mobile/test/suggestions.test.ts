import assert from 'node:assert/strict';
import { test } from 'node:test';

import { creators, type CreatorProfile } from '../src/features/social/creators.ts';
import { rankSuggestions, suggestionReason, suggestionSamples } from '../src/features/social/suggestions.ts';

const byId = (id: string) => creators.find((creator) => creator.id === id) as CreatorProfile;

test('suggestion reasons name shared styles, the Wearence team, or what a creator posts', () => {
  assert.equal(suggestionReason(byId('creator-wearence'), ['workwear']), 'From the Wearence team');
  assert.equal(suggestionReason(byId('creator-andre'), ['denim', 'workwear']), 'You both like Workwear and Denim');
  assert.equal(suggestionReason(byId('creator-andre'), []), 'Posts about Workwear and Denim');
  assert.equal(suggestionReason(byId('creator-noor'), ['tailored']), 'You both like Tailored');
});

test('creators sharing more of the member’s interests come first, otherwise order is kept', () => {
  const order = (interests: Parameters<typeof rankSuggestions>[1]) => rankSuggestions(creators, interests).map((creator) => creator.id);
  assert.deepEqual(order([]), creators.map((creator) => creator.id));
  assert.equal(order(['workwear', 'denim'])[0], 'creator-andre');
  assert.equal(order(['tailored', 'modest'])[0], 'creator-noor');
});

test('samples come only from public profiles and never from removed posts', () => {
  assert.deepEqual(suggestionSamples(byId('creator-andre')), ['hemp-chore-jacket', 'denim-jeans']);
  assert.deepEqual(suggestionSamples(byId('creator-andre'), ['look-andre-1']), []);
  assert.deepEqual(suggestionSamples(byId('creator-noor')), [], 'private profile');
  assert.deepEqual(suggestionSamples({ ...byId('creator-maya'), visibility: 'private' }), []);
  assert.ok(suggestionSamples(byId('creator-maya')).length <= 3);
});
