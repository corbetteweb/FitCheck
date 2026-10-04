import assert from 'node:assert/strict';
import { test } from 'node:test';

import { validateRoleSetup, verificationInputFor } from '../src/features/account/roleSetup.ts';
import { chooseVerification, hostFromWebsite, isFreeMail, isValidEmail, registrableDomain } from '../src/features/account/verification.ts';

const now = new Date('2026-10-03T12:00:00Z');

test('extracts hosts and registrable domains', () => {
  assert.equal(hostFromWebsite('koio.com'), 'koio.com');
  assert.equal(hostFromWebsite('https://www.KOIO.com/shop?x=1'), 'www.koio.com');
  assert.equal(hostFromWebsite('not a site'), undefined);
  assert.equal(hostFromWebsite('localhost'), undefined);
  assert.equal(registrableDomain('shop.koio.com'), 'koio.com');
  assert.equal(registrableDomain('www.cutlerandgross.co.uk'), 'cutlerandgross.co.uk');
  assert.equal(registrableDomain('mail.rudsak.qc.ca'), 'rudsak.qc.ca');
});

test('detects free mail and validates addresses', () => {
  assert.ok(isFreeMail('jane@gmail.com'));
  assert.ok(isFreeMail('jane@yahoo.co.uk'));
  assert.ok(!isFreeMail('jane@koio.com'));
  assert.ok(isValidEmail('jane@koio.com'));
  assert.ok(!isValidEmail('jane@koio'));
});

test('a matching work email gets a code; subdomains of the same organization count', () => {
  const request = chooseVerification({ website: 'https://www.koio.com', workEmail: 'Jane@mail.koio.com' }, now);
  assert.equal(request.method, 'email_domain');
  assert.equal(request.status, 'awaiting_code');
  assert.equal(request.workEmail, 'jane@mail.koio.com');
});

test('everything else goes to manual review with a plain reason', () => {
  assert.match(chooseVerification({ website: 'koio.com', workEmail: 'jane@gmail.com' }, now).reason, /personal email provider/);
  assert.match(chooseVerification({ website: 'koio.com', workEmail: 'jane@other.com' }, now).reason, /not at your website's domain \(koio\.com\)/);
  assert.match(chooseVerification({ website: 'koio.com' }, now).reason, /No work email/);
  assert.match(chooseVerification({}, now).reason, /No website/);
  assert.equal(chooseVerification({ website: 'koio.com', workEmail: 'jane@koio.com', preferManual: true }, now).method, 'manual');
  // A look-alike domain must not pass.
  assert.equal(chooseVerification({ website: 'koio.com', workEmail: 'jane@koio.com.evil.io' }, now).method, 'manual');
});

test('validates each role setup', () => {
  assert.deepEqual(Object.keys(validateRoleSetup({ role: 'stylist', specialties: [], serviceArea: '', remote: false, website: '', portfolioLinks: [], contactPreference: 'in_app' })).sort(), ['portfolioLinks', 'serviceArea', 'specialties']);
  assert.deepEqual(validateRoleSetup({ role: 'stylist', specialties: ['tailored'], serviceArea: '', remote: true, website: 'jane.style', portfolioLinks: [], contactPreference: 'website' }), {});
  assert.deepEqual(Object.keys(validateRoleSetup({ role: 'maker', makes: [], materials: [], website: 'bad site', portfolioLinks: ['also bad'] })).sort(), ['makes', 'portfolioLinks', 'website']);
  assert.deepEqual(Object.keys(validateRoleSetup({ role: 'brand', website: '', jobTitle: '', workEmail: 'x', evidenceLinks: [] })).sort(), ['jobTitle', 'organization', 'website', 'workEmail']);
  assert.deepEqual(validateRoleSetup({ role: 'retailer', proposedName: 'Corner Shop', website: 'cornershop.ca', jobTitle: 'Owner', workEmail: '', evidenceLinks: [] }), {});
});

test('stylists and makers verify with their own site and links, never an email code', () => {
  const input = verificationInputFor({ role: 'maker', makes: ['Shoes'], materials: [], website: 'cobbler.co', portfolioLinks: ['instagram.com/cobbler'] });
  // The website goes in its own field, so evidence holds only the other links.
  assert.equal(input.website, 'cobbler.co');
  assert.deepEqual(input.evidenceLinks, ['instagram.com/cobbler']);
  assert.equal(chooseVerification(input, now).method, 'manual');
});
