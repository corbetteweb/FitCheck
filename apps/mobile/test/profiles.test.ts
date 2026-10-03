import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canManageOrganization } from '@fitcheck/catalog';

import { chooseRoles, newAccount, setBirthDate, submitRoleSetup } from '../src/features/account/account.ts';
import { brandProfileFor, retailerProfileFor, stylistProfileFor } from '../src/features/account/profiles.ts';

const now = new Date('2026-10-03T12:00:00Z');
const adult = () => setBirthDate(newAccount(now), '1990-05-05', now);

test('stylist setup maps onto the shared StylistProfile', () => {
  let state = chooseRoles(adult(), ['stylist'], now);
  state = submitRoleSetup(state, { role: 'stylist', specialties: ['tailored'], serviceArea: 'Boston', remote: true, website: 'jane.style', portfolioLinks: ['https://instagram.com/jane/'], contactPreference: 'website' }, now).state;
  const profile = stylistProfileFor('me', state.roles.find((m) => m.role === 'stylist')!);
  assert.deepEqual(profile, {
    memberId: 'me', specialties: ['tailored'], serviceAreas: ['Boston'], remoteAvailable: true, portfolioFitCheckIds: [],
    links: [{ label: 'jane.style', url: 'https://jane.style' }, { label: 'instagram.com/jane', url: 'https://instagram.com/jane/' }],
    contactPreference: 'website', verification: 'pending',
  });
});

test('brand and retailer setups map onto organization profiles with the applicant as owner', () => {
  let state = chooseRoles(adult(), ['brand', 'retailer'], now);
  state = submitRoleSetup(state, { role: 'brand', organizationId: 'brand-koio', website: 'koio.com', jobTitle: 'Founder', workEmail: 'me@koio.com', evidenceLinks: [] }, now).state;
  state = submitRoleSetup(state, { role: 'retailer', proposedName: 'Corner Thread', website: 'cornerthread.ca', jobTitle: 'Owner', workEmail: '', evidenceLinks: [] }, now).state;
  const brand = brandProfileFor('me', state.roles.find((m) => m.role === 'brand')!)!;
  assert.equal(brand.canonicalBrandId, 'brand-koio');
  assert.equal(brand.verification, 'pending');
  assert.ok(canManageOrganization(brand, 'me'), 'shared delegated-access rule recognises the owner');
  const retailer = retailerProfileFor('me', state.roles.find((m) => m.role === 'retailer')!)!;
  assert.equal(retailer.displayName, 'Corner Thread');
  assert.equal(stylistProfileFor('me', state.roles.find((m) => m.role === 'brand')!), undefined, 'wrong role maps to nothing');
});
