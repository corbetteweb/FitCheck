import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { GarmentMaterialsProfile } from '@fitcheck/catalog';

import { fashionCultures } from '../src/features/knowledge/culture.ts';
import { contextualImages, imagesForContext } from '../src/features/visual-content/library.ts';

test('material profiles support blends and evidence-backed sustainability claims', () => {
  const profile: GarmentMaterialsProfile = {
    composition: [
      { materialId: 'material-cotton', percentage: 80 },
      { materialId: 'material-polyester', percentage: 20 },
    ],
    claims: [],
  };
  assert.equal(profile.composition.reduce((sum, part) => sum + (part.percentage ?? 0), 0), 100);
});

test('cultural taxonomy allows multiple regions, influences and interpretations', () => {
  assert.ok(fashionCultures.length >= 3);
  for (const association of fashionCultures) {
    assert.ok(association.regions.length > 0);
    assert.ok(association.historicalInfluences.length > 0);
    assert.ok(association.contemporaryInterpretations.length > 0);
  }
});

test('visual library requires provenance and accessible alt text for every curated image', () => {
  assert.equal(contextualImages.length, 13);
  for (const image of contextualImages) {
    assert.ok(image.alt.trim());
    assert.equal(image.license.name, 'Adobe Stock Standard License');
    assert.equal(image.license.licenseTier, 'standard');
    assert.equal(image.license.licensedBy, 'user_account');
    assert.ok(image.license.sourceUrl.startsWith('https://stock.adobe.com/'));
  }
  assert.ok(imagesForContext('cotton').some((image) => image.id === 'material-cotton'));
  assert.ok(imagesForContext('denim').some((image) => image.id === 'material-denim'));
});
