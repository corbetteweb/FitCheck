#!/usr/bin/env node
// P1 hygiene: consistency of the locked Expo workspace's native runtime.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
const mobile = JSON.parse(readFileSync(new URL('../apps/mobile/package.json', import.meta.url), 'utf8'));
assert.ok(lock.packages && typeof lock.packages === 'object', 'package-lock v2/v3 packages required');

for (const pkg of ['react-native', '@types/react']) {
  const entries = Object.entries(lock.packages)
    .filter(([path, meta]) => (path === 'node_modules/' + pkg || path.endsWith('/node_modules/' + pkg)) && meta?.version);
  assert.ok(entries.length, `No locked ${pkg} installation found`);
  const versions = new Set(entries.map(([, meta]) => meta.version));
  console.log(`${pkg}: ${[...versions].join(', ')} (${entries.length} lockfile installation(s))`);
  assert.equal(versions.size, 1, `Multiple locked ${pkg} versions found; reconcile Expo workspace dependencies`);
  const direct = mobile.dependencies?.[pkg] || mobile.devDependencies?.[pkg];
  assert.ok(direct, `Mobile manifest is missing ${pkg}`);
  if (/^\d/.test(direct)) {
    assert.equal([...versions][0], direct, `Lockfile ${pkg} does not match pinned mobile manifest`);
  }
}
const shellQuote = lock.packages['node_modules/shell-quote']?.version;
assert.ok(shellQuote, 'Expected transitive shell-quote in lockfile');
const [shellMajor, shellMinor] = shellQuote.split('.').map(Number);
assert.ok(shellMajor > 1 || (shellMajor === 1 && shellMinor >= 11),
  `Vulnerable shell-quote ${shellQuote}; upgrade to >=1.11.0 for GHSA-pqg4-j6r4-53mv`);
console.log(`PASS: shell-quote ${shellQuote} is at or above advisory patch boundary`);
const sourceMapJs = lock.packages['node_modules/source-map-js']?.version;
assert.ok(sourceMapJs, 'Expected source-map-js in the workspace lockfile');
const [mapMajor, mapMinor, mapPatch] = sourceMapJs.split('.').map(Number);
assert.ok(mapMajor > 1 || (mapMajor === 1 && (mapMinor > 2 || (mapMinor === 2 && mapPatch >= 2))),
  `Vulnerable source-map-js ${sourceMapJs}; GHSA-68fv-2mgg-jv7q patched in 1.2.2`);
console.log(`PASS: source-map-js ${sourceMapJs} at or above advisory patch boundary`);
console.log('PASS: no React Native or React typings version duplication in the lockfile');
