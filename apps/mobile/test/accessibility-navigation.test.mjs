import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Source-level guard for shared native/web navigation. Not a substitute for
// voiceover/talkback/keyboard smoke tests on real rendered screens.
const nav = readFileSync(new URL('../src/components/FloatingMainNav.tsx', import.meta.url), 'utf8');
const error = readFileSync(new URL('../src/components/ErrorNotice.tsx', import.meta.url), 'utf8');
const offline = readFileSync(new URL('../src/components/OfflineBanner.tsx', import.meta.url), 'utf8');

test('floating tablist has an accessible navigation name and selected state', () => {
  assert.match(nav, /accessibilityRole="tablist"\s+accessibilityLabel="Main navigation"/);
  assert.match(nav, /accessibilityRole="tab"\s+accessibilityState=\{\{ selected \}\}/);
  assert.match(nav, /accessibilityLabel=\{create \? 'Create or capture an outfit' : link.label\}/);
  for (const label of ['Home', 'Discover', 'Create', 'Portfolio', 'Profile']) {
    assert.match(nav, new RegExp("label: '"+label+"'"));
  }
});

test('error and offline notices announce their state with non-color-only text', () => {
  assert.match(error, /accessibilityRole="alert"\s+accessibilityLiveRegion="assertive"/);
  assert.match(offline, /accessibilityRole="alert"\s+accessibilityLiveRegion="polite"/);
  assert.match(offline, /You are offline/);
});
