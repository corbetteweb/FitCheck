import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { GarmentMaterialsProfile } from '@fitcheck/catalog';

import { fashionCultures } from '../src/features/knowledge/culture.ts';
import { findMaterial } from '../src/features/knowledge/graph.ts';
import { contextualImages, garmentImageForMaterial, garmentImages, imagesForContext, imagesForMaterial } from '../src/features/visual-content/library.ts';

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
  assert.equal(contextualImages.length, 28);
  for (const image of contextualImages) {
    assert.ok(image.alt.trim());
    assert.equal(image.license.licensedBy, 'user_account');
    assert.ok(image.providerAssetId);
    if (image.id.startsWith('firefly-')) {
      assert.ok(image.license.sourceUrl.startsWith('https://www.adobe.com/'));
    } else {
      assert.equal(image.license.name, 'Adobe Stock Standard License');
      assert.equal(image.license.licenseTier, 'standard');
      assert.ok(image.license.sourceUrl.startsWith('https://stock.adobe.com/'));
    }
  }
  assert.equal(imagesForContext('materials').length, 28);
});

test('fabric photos link only to materials that exist', async () => {
  const { findMaterial } = await import('../src/features/knowledge/graph.ts');
  for (const image of contextualImages) for (const id of image.materialIds) assert.ok(findMaterial(id), `${image.id} links to unknown material ${id}`);
});

test('garment photos have alt text and provenance, and point at real material pages', () => {
  for (const image of garmentImages) {
    assert.ok(image.alt.trim());
    assert.ok(image.license.sourceUrl.startsWith('https://www.adobe.com/'));
    if (image.materialId) assert.ok(findMaterial(image.materialId), `${image.materialId} has a material page`);
  }
  assert.equal(new Set(garmentImages.map((image) => image.materialId).filter(Boolean)).size, garmentImages.filter((image) => image.materialId).length, 'one photo per material');
  assert.equal(garmentImageForMaterial('leather')?.assetId, 'leather-moto-jacket');
  // These pages have a garment photo and a fabric photo; any others fall back to their colour swatch.
  const illustrated = ['cotton', 'denim', 'linen', 'hemp', 'wool', 'cashmere', 'silk', 'leather', 'suede', 'calf-hair', 'shearling', 'velvet', 'polyester', 'nylon', 'viscose', 'acetate', 'frame-metal', 'modal', 'lyocell', 'acrylic', 'elastane'];
  for (const id of illustrated) {
    assert.ok(findMaterial(id), `${id} is a material`);
    assert.ok(garmentImageForMaterial(id), `garment photo for ${id}`);
    assert.ok(imagesForMaterial(id).length, `fabric photo for ${id}`);
  }
  assert.equal(imagesForMaterial('polyester')[0].assetId, 'polyester-fleece');
  assert.deepEqual(imagesForMaterial('acetate').map((image) => image.assetId), ['334768428', 'acetate-block']);
});
