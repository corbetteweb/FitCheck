import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONSTRUCTION_OPTIONS, MATERIAL_OPTIONS, METAL_OPTIONS, exactMaterialOption, selectedMaterialOptions, materialPercentageError, parseClothingLabel, searchMaterialOptions } from '../src/labels.ts';

test('label parsing offers an exact brand and readable fields without guessing a product', () => {
  const result = parseClothingLabel('NIKE\nSIZE: 10\nSTYLE: AB123\nMade in Vietnam\n95% Polyester\n5% Elastane\nMachine wash cold');
  assert.ok(result.brands.some((brand) => brand.name === 'Nike'));
  assert.equal(result.size, '10');
  assert.equal(result.styleCode, 'AB123');
  assert.equal(result.madeIn, 'Vietnam');
  assert.equal(result.material, '95% Polyester, 5% Elastane');
  assert.equal(result.careText, 'Machine wash cold');
  assert.equal('productId' in result, false);
});

test('unknown labels and short brand substrings do not invent matches', () => {
  assert.deepEqual(parseClothingLabel('Unlisted Tailoring Workshop\nMade in Italy').brands, []);
  assert.ok(!parseClothingLabel('GAPING TEXT').brands.some((brand) => brand.name === 'Gap'));
  assert.deepEqual(parseClothingLabel('').brands, []);
  assert.equal(parseClothingLabel('Cotton').material, undefined);
  assert.equal(parseClothingLabel('x'.repeat(10000)).text.length, 6000);
});

test('material choices retain distinct regenerated fibers and searchable aliases', () => {
  assert.deepEqual(searchMaterialOptions('lycell'), ['Lyocell']);
  assert.deepEqual(searchMaterialOptions('modal'), ['Modal']);
  assert.deepEqual(searchMaterialOptions('rayon'), ['Rayon / viscose']);
  assert.deepEqual(searchMaterialOptions('spandex'), ['Elastane']);
  assert.deepEqual(searchMaterialOptions('polyamide'), ['Nylon']);
  assert.ok(searchMaterialOptions('').includes('Polyester'));
});

test('blend validation accepts partial/unknown proportions and rejects impossible percentages', () => {
  for (const value of ['95% polyester, 5% elastane', '50% cotton, unknown fiber', 'Modal, lyocell', '99.5% cotton, 0.5% elastane']) assert.equal(materialPercentageError(value), undefined);
  for (const value of ['101% cotton', '-5% wool', '0% polyester', '80% cotton, 30% polyester']) assert.ok(materialPercentageError(value), value);
});

test('fabric constructions are offered apart from fiber choices', () => {
  for (const name of ['Denim', 'Satin', 'Jersey', 'Canvas']) assert.ok(CONSTRUCTION_OPTIONS.includes(name), name);
  assert.ok(!CONSTRUCTION_OPTIONS.some((name) => MATERIAL_OPTIONS.includes(name)));
});

test('complete typed materials and aliases select canonical options without matching partial text', () => {
  for (const [input, expected] of [[' COTTON ', 'Cotton'], ['spandex', 'Elastane'], ['Viscose', 'Rayon / viscose'], ['LYCELL', 'Lyocell']]) {
    assert.equal(exactMaterialOption(input), expected);
  }
  for (const input of ['', 'poly', 'cot', 'unknown fabric']) assert.equal(exactMaterialOption(input), undefined);
});

test('typed blends select every recognized option once and preserve specific wool names', () => {
  assert.deepEqual(selectedMaterialOptions('95% polyester, 5% spandex'), ['Polyester', 'Elastane']);
  assert.deepEqual(selectedMaterialOptions('Cotton, cotton, unlisted fiber'), ['Cotton']);
  assert.deepEqual(selectedMaterialOptions('100% Merino wool'), ['Merino wool']);
  assert.deepEqual(selectedMaterialOptions('Rayon / viscose'), ['Rayon / viscose']);
  assert.deepEqual(selectedMaterialOptions('cottonlike, woolly, unknown'), []);
  assert.deepEqual(selectedMaterialOptions(''), []);
});

test('metals are material choices with their common spellings', () => {
  for (const metal of METAL_OPTIONS) assert.ok(MATERIAL_OPTIONS.includes(metal), metal);
  assert.deepEqual(searchMaterialOptions('titan'), ['Titanium']);
  assert.equal(exactMaterialOption('aluminum'), 'Aluminium');
  assert.equal(exactMaterialOption('925 silver'), 'Sterling silver');
  assert.deepEqual(selectedMaterialOptions('Acrylic, titanium'), ['Acrylic', 'Titanium']);
  assert.deepEqual(selectedMaterialOptions('Gold plated brass'), ['Gold-plated', 'Brass']);
  assert.deepEqual(selectedMaterialOptions('Sterling silver, stainless steel'), ['Stainless steel', 'Sterling silver']);
});
