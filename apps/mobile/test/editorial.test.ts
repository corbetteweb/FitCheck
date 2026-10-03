import assert from 'node:assert/strict';
import { test } from 'node:test';

import { EDITORIAL_CREATOR_ID, editorialPosts, posts } from '../src/features/feed/posts.ts';
import { STYLE_TAGS, type StyleTag } from '../src/features/feed/styleTags.ts';

test('editorial seed covers every content kind and at least 15 pieces', () => {
  const editorial = editorialPosts();
  assert.ok(editorial.length >= 15, `only ${editorial.length} editorial pieces`);
  const kinds = new Set(editorial.map((post) => post.kind));
  for (const kind of ['trend', 'gallery', 'inspiration', 'garment_story', 'spotlight', 'collection']) assert.ok(kinds.has(kind as never), `missing ${kind}`);
});

test('every style tag has at least one editorial piece', () => {
  const covered = new Set(editorialPosts().flatMap((post) => post.styleTags));
  const missing = (Object.keys(STYLE_TAGS) as StyleTag[]).filter((tag) => !covered.has(tag));
  assert.deepEqual(missing, []);
});

test('post ids are unique and editorial posts belong to the official account', () => {
  assert.equal(new Set(posts.map((post) => post.id)).size, posts.length);
  assert.ok(editorialPosts().every((post) => post.creatorId === EDITORIAL_CREATOR_ID && post.kind !== 'outfit'));
});
