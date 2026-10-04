import { type BrandProfile, findBrand, findRetailer, products, type RetailerProfile, retailers, storeLocationsForRetailer, type StylistProfile, type VerificationState } from '@fitcheck/catalog';

import type { RoleMembership, RoleStatus } from './account.ts';

/**
 * Bridges what onboarding collects (RoleMembership + RoleSetup) to the shared profile
 * contracts in @fitcheck/catalog, so profile pages and the API use one shape.
 */
const VERIFICATION_BY_STATUS: Record<RoleStatus, VerificationState> = {
  active: 'unverified',
  pending_verification: 'pending',
  verified: 'verified',
  rejected: 'rejected',
  revoked: 'rejected',
};

export function verificationStateFor(membership: RoleMembership): VerificationState {
  return VERIFICATION_BY_STATUS[membership.status];
}

function links(urls: string[]) {
  return urls.map((url) => url.trim()).filter(Boolean).map((url) => ({ label: url.replace(/^https?:\/\//, '').replace(/\/$/, ''), url: /^https?:\/\//.test(url) ? url : `https://${url}` }));
}

/** Their published outfits make up a stylist's portfolio. */
export function stylistProfileFor(memberId: string, membership: RoleMembership, portfolioFitCheckIds: string[] = []): StylistProfile | undefined {
  const setup = membership.setup;
  if (membership.role !== 'stylist' || setup?.role !== 'stylist') return undefined;
  return {
    memberId,
    specialties: setup.specialties,
    serviceAreas: setup.serviceArea.trim() ? [setup.serviceArea.trim()] : [],
    remoteAvailable: setup.remote,
    portfolioFitCheckIds,
    links: links([setup.website, ...setup.portfolioLinks]),
    contactPreference: setup.contactPreference,
    verification: verificationStateFor(membership),
  };
}

/**
 * Brand profile for a brand role, filled from the catalog when the brand is in it: its
 * products and the retailers that carry it. The applicant is the owner.
 */
export function brandProfileFor(memberId: string, membership: RoleMembership): BrandProfile | undefined {
  const setup = membership.setup;
  if (membership.role !== 'brand' || setup?.role !== 'brand') return undefined;
  const brand = findBrand(setup.organizationId);
  const brandId = brand?.id ?? `proposed:${setup.proposedName ?? ''}`;
  return {
    organizationId: brandId,
    canonicalBrandId: brandId,
    displayName: brand?.name ?? setup.proposedName ?? brandId,
    website: setup.website || brand?.website || undefined,
    verification: verificationStateFor(membership),
    team: [{ memberId, role: 'owner' }],
    productIds: brand ? products.filter((product) => product.brandId === brand.id).map((product) => product.id) : [],
    campaignIds: [],
    retailerIds: brand ? retailers.filter((retailer) => retailer.brandIds.includes(brand.id)).map((retailer) => retailer.id) : [],
  };
}

/** Retailer profile, filled from the catalog: locations and brands carried. */
export function retailerProfileFor(memberId: string, membership: RoleMembership): RetailerProfile | undefined {
  const setup = membership.setup;
  if (membership.role !== 'retailer' || setup?.role !== 'retailer') return undefined;
  const retailer = findRetailer(setup.organizationId);
  const retailerId = retailer?.id ?? `proposed:${setup.proposedName ?? ''}`;
  return {
    organizationId: retailerId,
    canonicalRetailerId: retailerId,
    displayName: retailer?.name ?? setup.proposedName ?? retailerId,
    website: setup.website || retailer?.website || undefined,
    verification: verificationStateFor(membership),
    team: [{ memberId, role: 'owner' }],
    storeLocationIds: retailer ? storeLocationsForRetailer(retailer.id).map((location) => location.id) : [],
    brandsCarriedIds: retailer?.brandIds ?? [],
    photoRefs: [],
    eventIds: [],
  };
}
