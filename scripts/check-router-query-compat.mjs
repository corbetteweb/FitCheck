#!/usr/bin/env node
// P1 regression: preserve Expo Router's current query-string 7 CommonJS behavior.
// A passing test does NOT fix the decode-uri-component security advisory.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
const router = lock.packages?.['node_modules/expo-router'];
const query = lock.packages?.['node_modules/query-string'];
const decoder = lock.packages?.['node_modules/decode-uri-component'];
assert.ok(router && query && decoder, 'Missing required Expo Router query parsing dependencies');
assert.ok(query.version.startsWith('7.'), 'Re-review parsing regression tests for a query-string major upgrade');
assert.equal(router.dependencies?.['query-string'], '^7.1.3', 'Expo Router upstream dependency changed; review the security advisory and remove any obsolete guard');
assert.equal(query.dependencies?.['decode-uri-component'], '^0.2.2', 'Query decoder dependency changed; review upstream fix/compatibility');
const queryString = require('query-string');
assert.equal(typeof queryString.parse, 'function', 'Router CommonJS query parsing is unavailable');
assert.equal(typeof queryString.stringify, 'function', 'Router CommonJS query serialization is unavailable');
const parsed = queryString.parse('?name=Blue%20Coat&tag=a&tag=b&empty=');
assert.equal(parsed.name, 'Blue Coat');
assert.deepEqual(parsed.tag, ['a', 'b']);
assert.equal(parsed.empty, '');
const serialized = queryString.stringify({ name: 'Blue Coat', tag: ['a', 'b'] });
assert.deepEqual(queryString.parse(serialized).tag, ['a', 'b']);
assert.equal(queryString.parse(serialized).name, 'Blue Coat');
console.log(`PASS: Expo Router ${router.version} / query-string ${query.version} CJS query parsing compatibility`);
console.log(`OPEN SECURITY RISK: decode-uri-component ${decoder.version} remains installed through query-string; no security clearance claimed.`);
