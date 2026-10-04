import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addressLine, filterForCategories, formatDistance, googleSearchUrl, telUrl } from '../src/features/care/links.ts';

test('More details searches Google for the business name and address', () => {
  const url = googleSearchUrl({ name: 'Heel & Sole', addressLine1: '12 Main Street', city: 'Worcester', region: 'MA' });
  assert.equal(url, 'https://www.google.com/search?q=Heel%20%26%20Sole%2012%20Main%20Street%20Worcester%20MA');
  assert.equal(googleSearchUrl({ name: 'Clean Corner' }), 'https://www.google.com/search?q=Clean%20Corner');
});

test('distances, addresses and phone links are formatted for display', () => {
  assert.equal(formatDistance(0.45), '450 m (0.3 mi)');
  assert.equal(formatDistance(3.2), '3.2 km (2.0 mi)');
  assert.equal(formatDistance(0.05), '50 m (<0.1 mi)');
  assert.equal(addressLine({ addressLine1: '12 Main Street', city: 'Worcester', region: 'MA', postalCode: '01608' }), '12 Main Street, Worcester, MA 01608');
  assert.equal(addressLine({}), '');
  assert.equal(telUrl('+1 (508) 555-0100'), 'tel:+15085550100');
});

test('guide specialists pick the matching filter', () => {
  assert.equal(filterForCategories(['cobbler']).id, 'shoes');
  assert.equal(filterForCategories(['dry_cleaner']).id, 'cleaning');
  assert.equal(filterForCategories([]).id, 'all');
});
