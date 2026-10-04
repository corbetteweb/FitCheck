import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  canManageOrganization,
  distanceKm,
  filterCareProviders,
  isCommercialContent,
  type BrandProfile,
  type CareProvider,
  type GarmentCommerceReferences,
  type StoreLocation,
} from '../src/index.ts';

test('garment commerce references keep maker/brand separate from place purchased', () => {
  const refs: GarmentCommerceReferences = {
    brandId: 'brand-koio',
    purchasedFromRetailerId: 'retailer-nordstrom',
    purchasedFromLocationId: 'store-nordstrom-nyc',
  };
  assert.equal(refs.brandId, 'brand-koio');
  assert.notEqual(refs.brandId, refs.purchasedFromRetailerId);
});

test('store locations support physical and online source details without user photo location', () => {
  const physical: StoreLocation = {
    id: 'store-1', retailerId: 'retailer-1', name: 'Example', type: 'physical',
    addressLine1: '1 Main St', city: 'Worcester', region: 'MA', postalCode: '01608',
    countryCode: 'US', latitude: 42.2626, longitude: -71.8023, aliases: [], status: 'verified',
  };
  const online: StoreLocation = {
    id: 'store-2', retailerId: 'retailer-1', name: 'Example.com', type: 'online',
    canonicalUrl: 'https://example.com', domain: 'example.com', aliases: [], status: 'verified',
  };
  assert.equal(physical.city, 'Worcester');
  assert.equal(online.addressLine1, undefined);
});

test('organization management requires owner/admin delegation', () => {
  const profile: BrandProfile = {
    organizationId: 'org-1', canonicalBrandId: 'brand-1', displayName: 'Brand',
    verification: 'verified', productIds: [], campaignIds: [], retailerIds: [],
    team: [{ memberId: 'owner-1', role: 'owner' }, { memberId: 'editor-1', role: 'editor' }],
  };
  assert.equal(canManageOrganization(profile, 'owner-1'), true);
  assert.equal(canManageOrganization(profile, 'editor-1'), false);
});

test('commercial disclosure is explicit', () => {
  assert.equal(isCommercialContent({ id: '1', organizationId: 'o', disclosure: 'organic' }), false);
  assert.equal(isCommercialContent({ id: '2', organizationId: 'o', disclosure: 'promoted' }), true);
});

test('care provider discovery filters normalized provider data', () => {
  const providers: CareProvider[] = [
    { id: '1', name: 'A', categories: ['tailor'], serviceSpecialties: ['hemming'], city: 'Worcester', region: 'MA', countryCode: 'US', source: { provider: 'approved-source' }, verification: 'source_verified' },
    { id: '2', name: 'B', categories: ['cobbler'], serviceSpecialties: ['resoling'], city: 'Boston', region: 'MA', countryCode: 'US', source: { provider: 'approved-source' }, verification: 'source_verified' },
  ];
  assert.deepEqual(filterCareProviders(providers, { city: 'Worcester', categories: ['tailor'] }).map((p) => p.id), ['1']);
});

test('care providers filter by distance and sort nearest first', () => {
  const at = (id: string, latitude: number, longitude: number): CareProvider => ({ id, name: id, categories: ['tailor'], serviceSpecialties: [], latitude, longitude, source: { provider: 'openstreetmap' }, verification: 'unverified' });
  // Worcester, MA: ~0.9 km and ~4.5 km north, and Boston ~58 km east.
  const providers = [at('far', 42.3601, -71.0589), at('mid', 42.3030, -71.8023), at('near', 42.2706, -71.8023), { ...at('nowhere', 0, 0), latitude: undefined }];
  const found = filterCareProviders(providers, { latitude: 42.2626, longitude: -71.8023, radiusKm: 10 });
  assert.deepEqual(found.map((item) => item.id), ['near', 'mid']);
  assert.ok(Math.abs(distanceKm({ latitude: 42.2626, longitude: -71.8023 }, { latitude: 42.3601, longitude: -71.0589 }) - 61.6) < 2);
});
