import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findGuide, guides } from '../src/features/knowledge/graph.ts';
import { slideHeading, tutorialSlides } from '../src/features/knowledge/tutorial.ts';

test('a tutorial has an overview, one slide per step, and a finish', () => {
  const guide = findGuide('sew-a-button')!;
  const slides = tutorialSlides(guide);
  assert.equal(slides.length, guide.steps.length + 2);
  assert.equal(slides[0].kind, 'overview');
  assert.deepEqual(slides[1], { kind: 'step', step: 1, text: guide.steps[0] });
  assert.equal(slides.at(-1)?.kind, 'finish');
  assert.equal(slideHeading(slides[2], guide.steps.length), `Step 2 of ${guide.steps.length}`);
  assert.equal(slideHeading(slides[0], guide.steps.length), 'Before you start');
});

test('at-home care and repair tutorials list tools and warnings, and cite only sourced references', () => {
  for (const id of ['wash-wool-by-hand', 'care-for-silk', 'darn-a-hole', 'sew-a-button', 'patch-denim', 'stain-basics', 'leather-shoe-care']) {
    const guide = findGuide(id)!;
    assert.ok(guide.tools?.length, `${id} tools`);
    assert.ok(guide.warnings?.length, `${id} warnings`);
  }
  assert.ok(findGuide('stain-basics')!.warnings!.some((warning) => /never mix/i.test(warning)));
  for (const guide of guides) for (const source of guide.sources ?? []) {
    assert.ok(source.label && /^https:\/\//.test(source.url), `${guide.id} source`);
  }
});
