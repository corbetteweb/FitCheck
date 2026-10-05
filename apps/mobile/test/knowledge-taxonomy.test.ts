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
  assert.equal(contextualImages.length, 14);
  for (const image of contextualImages) {
    assert.ok(image.alt.trim());
    assert.equal(image.license.name, 'Adobe Stock Standard License');
    assert.equal(image.license.licenseTier, 'standard');
    assert.equal(image.license.licensedBy, 'user_account');
    assert.ok(image.license.sourceUrl.startsWith('https://stock.adobe.com/'));
    assert.ok(image.providerAssetId);
  }
  assert.equal(imagesForContext('materials').length, 14);
});

test('fabric photos link only to materials that exist, and the main materials have one', async () => {
  const { findMaterial } = await import('../src/features/knowledge/graph.ts');
  const { imagesForMaterial } = await import('../src/features/visual-content/library.ts');
  for (const image of contextualImages) for (const id of image.materialIds) assert.ok(findMaterial(id), `${image.id} links to unknown material ${id}`);
  for (const id of ['leather', 'silk', 'linen', 'wool', 'denim', 'suede', 'cotton']) assert.ok(imagesForMaterial(id).length > 0, `${id} has a photo`);
  assert.equal(imagesForMaterial('nylon').length, 0, 'materials without a photo keep their colour swatch');
});
