import type { Guide } from './graph.ts';

export type TutorialSlide =
  | { kind: 'overview' }
  | { kind: 'step'; step: number; text: string }
  | { kind: 'finish' };

/** A guide as a slideshow: what you need and what to watch for, one slide per step, then when to stop and ask a specialist. */
export function tutorialSlides(guide: Pick<Guide, 'steps'>): TutorialSlide[] {
  return [
    { kind: 'overview' },
    ...guide.steps.map((text, index): TutorialSlide => ({ kind: 'step', step: index + 1, text })),
    { kind: 'finish' },
  ];
}

/** Short heading for a slide, e.g. "Step 2 of 4". */
export function slideHeading(slide: TutorialSlide, stepCount: number) {
  if (slide.kind === 'overview') return 'Before you start';
  if (slide.kind === 'step') return `Step ${slide.step} of ${stepCount}`;
  return 'When to stop';
}
