import assert from 'node:assert/strict';
import { test } from 'node:test';

import { materialFibers } from '@fitcheck/catalog';

import { careGuideFor, fibersForMaterial, findMaterial, guides, guidesForGarment, guidesForMaterial, materials, materialsInText, TOPIC_LABELS, type GuideTopic } from '../src/features/knowledge/graph.ts';

test('graph links are valid and every material has guidance', () => {
  const ids = new Set(materials.map((material) => material.id));
  for (const guide of guides) for (const id of guide.materialIds) assert.ok(ids.has(id), `${guide.id} -> ${id}`);
  for (const material of materials) {
    for (const id of material.relatedMaterialIds) assert.ok(ids.has(id), `${material.id} -> ${id}`);
    assert.ok(guides.some((guide) => guide.materialIds.includes(material.id)), `no guide for ${material.id}`);
  }
  assert.equal(new Set(guides.map((guide) => guide.id)).size, guides.length);
});

test('covers every topic the task asks for', () => {
  const topics = new Set(guides.map((guide) => guide.topic));
  for (const topic of Object.keys(TOPIC_LABELS) as GuideTopic[]) assert.ok(topics.has(topic), `missing ${topic}`);
});

test('matches materials in free text and labels', () => {
  assert.deepEqual(materialsInText('80% wool, 20% nylon').map((m) => m.id), ['wool', 'nylon']);
  assert.deepEqual(materialsInText('Selvedge denim').map((m) => m.id), ['denim']);
  assert.deepEqual(materialsInText('100% Merino').map((m) => m.id), ['wool']);
  assert.deepEqual(materialsInText('Suede').map((m) => m.id), ['suede']);
  assert.deepEqual(materialsInText('Lyocell blend').map((m) => m.id), ['lyocell']);
  assert.deepEqual(materialsInText('Polyamide'), [findMaterial('nylon')]);
  assert.deepEqual(materialsInText(''), []);
  assert.deepEqual(materialsInText('Woollen jumper').map((m) => m.id), ['wool']);
  assert.deepEqual(materialsInText('Woollywoo'), [], 'whole words only');
  assert.deepEqual(materialsInText('Black jeans').map((m) => m.id), ['denim']);
  assert.deepEqual(materialsInText('Silk velvet').map((m) => m.id), ['silk', 'velvet']);
  assert.deepEqual(materialsInText('Calf hair loafers').map((m) => m.id), ['calf-hair']);
  assert.deepEqual(materialsInText('Sheepskin coat').map((m) => m.id), ['shearling']);
});

test('a garment leads to material, specialty and category guidance, most specific first', () => {
  const shoes = guidesForGarment({ category: 'Shoes', material: 'Leather' }).map((guide) => guide.id);
  assert.equal(shoes[0], 'leather-shoe-care');
  assert.ok(shoes.includes('resole-shoes') && shoes.includes('resell-or-pass-on'));
  const glasses = guidesForGarment({ category: 'Accessory', brandSpecialties: ['eyewear'] }).map((guide) => guide.id);
  assert.ok(glasses.includes('clean-eyewear') && glasses.includes('adjust-eyewear'));
  const sweater = guidesForGarment({ category: 'Top', material: 'cashmere' }).map((guide) => guide.id);
  assert.deepEqual(sweater.slice(0, 2), ['wash-wool-by-hand', 'remove-pills']);
  assert.equal(new Set(sweater).size, sweater.length, 'no duplicates');
});

test('materials link to the sourced fibre records, and every link resolves', () => {
  const fiberIds = new Set(materialFibers.map((fiber) => fiber.id));
  for (const material of materials) for (const id of material.fiberIds) assert.ok(fiberIds.has(id), `${material.id} -> ${id}`);
  const wool = fibersForMaterial(findMaterial('wool')!);
  assert.deepEqual(wool.map((fiber) => fiber.id), ['material-wool', 'material-merino-wool']);
  assert.ok(wool.every((fiber) => fiber.sources.length > 0), 'linked fibres carry citations');
});

test('acrylic and metals have their own description and care', () => {
  assert.deepEqual(materialsInText('Acrylic, titanium, Other / unknown').map((m) => m.id), ['acrylic', 'frame-metal']);
  assert.deepEqual(materialsInText('Gold-plated brass').map((m) => m.id), ['frame-metal']);
  assert.equal(guidesForMaterial('acrylic')[0]?.id, 'care-acrylic');
  assert.ok(guidesForMaterial('frame-metal').some((guide) => guide.id === 'care-metals'));
  assert.equal(findMaterial('frame-metal')?.family, 'metal');
  for (const id of ['acrylic', 'frame-metal']) assert.doesNotMatch(findMaterial(id)!.summary, /Explore the sourced|Follow the complete/);
});

test('a garment shows care for its kind before generic fabric care', () => {
  const sunglasses = guidesForGarment({ category: 'Accessory', material: 'Acrylic, titanium', brandSpecialties: ['eyewear'] });
  assert.equal(careGuideFor(sunglasses)?.topic, 'eyewear');
  assert.equal(careGuideFor(guidesForGarment({ category: 'Top', material: 'Acrylic' }))?.id, 'care-acrylic');
  assert.equal(careGuideFor(guidesForGarment({ category: 'Accessory', material: 'Sterling silver' }))?.id, 'care-metals');
  assert.equal(careGuideFor([]), undefined);
});

test('every material has a real origin and concrete facts, with no placeholder text', () => {
  const placeholder = /explore the sourced|follow the complete garment|varies by finish|lorem|todo|tbd/i;
  for (const material of materials) {
    assert.ok(material.origin && material.origin !== material.summary && material.origin.length > 60, `${material.id} origin`);
    assert.ok(material.facts.length >= 4, `${material.id} facts`);
    for (const text of [material.summary, material.ageing, material.origin, ...material.facts.map((fact) => fact.value)]) {
      assert.doesNotMatch(text, placeholder, material.id);
    }
  }
  for (const guide of guides) for (const text of [guide.summary, ...guide.steps, ...(guide.tools ?? []), ...(guide.warnings ?? [])]) {
    assert.doesNotMatch(text, placeholder, guide.id);
  }
  for (const fiber of materialFibers) for (const text of [...Object.values(fiber.properties), ...Object.values(fiber.guidance)]) {
    assert.doesNotMatch(String(text), placeholder, fiber.id);
  }
});

test('fabric constructions are not mistaken for fibres', () => {
  assert.deepEqual(materialsInText('Dusty rose modal jersey').map((m) => m.id), ['modal']);
  assert.deepEqual(materialsInText('Polyester satin').map((m) => m.id), ['polyester']);
  assert.deepEqual(materialsInText('Cotton flannel shirt').map((m) => m.id), ['cotton']);
  assert.deepEqual(materialsInText('Nylon ripstop').map((m) => m.id), ['nylon']);
  assert.deepEqual(materialsInText('Hemp canvas').map((m) => m.id), ['hemp']);
});
