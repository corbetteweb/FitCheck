import assert from 'node:assert/strict';
import { test } from 'node:test';
import { favoriteLook, featuredLooks, lookTitle, lookViews, MAX_LOOK_TITLE, renameLook, viewedLook } from '../src/features/fitcheck/looks.ts';
import { type PublishedFitCheck, upgradeOutfitState } from '../src/features/fitcheck/outfits.ts';

const look = (id: string, viewCount = 0, closetId = 'own'): PublishedFitCheck => ({
  id, closetId, viewCount, visibility: 'private', images: [], garments: [{ id: 'g-' + id, category: 'Top' }], publishedAt: '2026-10-10T12:00:00Z',
});

test('custom look titles survive loading; clearing restores the garment fallback', () => {
  const original = [look('a'), look('b')];
  const renamed = renameLook(original, 'a', '  Evening layers  ');
  assert.equal(lookTitle(renamed[0]), 'Evening layers');
  assert.equal(lookTitle(original[0]), 'Top');
  assert.equal(renamed[1], original[1]);
  const hydrated = upgradeOutfitState({ draft: { images: [], garments: [] }, published: renamed });
  assert.equal(lookTitle(hydrated.published[0]), 'Evening layers');
  assert.equal(lookTitle(renameLook(renamed, 'a', '')[0]), 'Top');
  assert.equal(renameLook(original, 'a', 'x'.repeat(200))[0].title?.length, MAX_LOOK_TITLE);
});

test('choosing a favorite replaces only the favorite in its own closet', () => {
  const original = [{ ...look('a'), isFavorite: true }, look('b'), { ...look('child', 0, 'child'), isFavorite: true }];
  const updated = favoriteLook(original, 'b', true);
  assert.equal(updated[0].isFavorite, false);
  assert.equal(updated[1].isFavorite, true);
  assert.equal(updated[2], original[2]);
  assert.equal(favoriteLook(updated, 'b', false)[1].isFavorite, false);
  assert.equal(favoriteLook(original, 'missing', true), original);
});

test('local views increase only for the opened look and tolerate invalid old counts', () => {
  const original = [look('a', 5), look('b')];
  const viewed = viewedLook(original, 'a');
  assert.equal(viewed[0].viewCount, 6);
  assert.equal(original[0].viewCount, 5);
  assert.equal(viewed[1], original[1]);
  assert.equal(lookViews({ ...look('a'), viewCount: NaN }), 0);
  assert.equal(viewedLook([{ ...look('a'), viewCount: -1 }], 'a')[0].viewCount, 1);
  assert.equal(viewedLook([look('a', Number.MAX_SAFE_INTEGER)], 'a')[0].viewCount, Number.MAX_SAFE_INTEGER);
});

test('features include the most viewed, chosen favorite, and an interest-matching suggestion', () => {
  const looks = [look('most', 9), { ...look('favorite', 3), isFavorite: true }, look('other', 1), { ...look('tailored', 2), garments: [{ id: 'g', category: 'Top', styleTags: 'tailored, minimalist' }] }];
  const featured = featuredLooks(looks, ['tailored']);
  assert.deepEqual(featured.map(({ fit }) => fit.id), ['most', 'favorite', 'tailored']);
  assert.deepEqual(featured.map(({ labels }) => labels), [['Most viewed'], ['Favorite'], ['Suggested']]);
});

test('overlapping roles still produce three distinct enlarged looks', () => {
  const featured = featuredLooks([{ ...look('both', 10), isFavorite: true }, look('b'), look('c'), look('d')]);
  assert.equal(featured.length, 3);
  assert.equal(new Set(featured.map(({ fit }) => fit.id)).size, 3);
  assert.deepEqual(featured[0].labels, ['Most viewed', 'Favorite']);
  assert.equal(featuredLooks([look('a'), look('b')]).length, 2);
  assert.deepEqual(featuredLooks([]), []);
});

test('new closets have honest fallbacks without claiming an unchosen favorite or nonexistent views', () => {
  const featured = featuredLooks([look('a'), look('b'), look('c'), look('d')]);
  assert.equal(featured.length, 3);
  assert.equal(featured[0].labels[0], 'Latest look');
  assert.equal(featured.some(({ labels }) => labels.includes('Favorite') || labels.includes('Most viewed')), false);
});
