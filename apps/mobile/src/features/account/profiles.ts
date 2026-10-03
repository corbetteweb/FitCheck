import type { BrandProfile, RetailerProfile, StylistProfile, VerificationState } from '@fitcheck/catalog';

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

export function stylistProfileFor(memberId: string, membership: RoleMembership): StylistProfile | undefined {
  const setup = membership.setup;
  if (membership.role !== 'stylist' || setup?.role !== 'stylist') return undefined;
  return {
    memberId,
    specialties: setup.specialties,
    serviceAreas: setup.serviceArea.trim() ? [setup.serviceArea.trim()] : [],
    remoteAvailable: setup.remote,
    portfolioFitCheckIds: [],
    links: links([setup.website, ...setup.portfolioLinks]),
    contactPreference: setup.contactPreference,
    verification: verificationStateFor(membership),
  };
}

/** Brand profile for a verified-or-pending brand role; owner of their own application. */
export function brandProfileFor(memberId: string, membership: RoleMembership): BrandProfile | undefined {
  const setup = membership.setup;
  if (membership.role !== 'brand' || setup?.role !== 'brand') return undefined;
  const brandId = setup.organizationId ?? `proposed:${setup.proposedName ?? ''}`;
  return {
    organizationId: brandId,
    canonicalBrandId: brandId,
    displayName: setup.proposedName ?? brandId,
    website: setup.website || undefined,
    verification: verificationStateFor(membership),
    team: [{ memberId, role: 'owner' }],
    productIds: [],
    campaignIds: [],
    retailerIds: [],
  };
}

export function retailerProfileFor(memberId: string, membership: RoleMembership): RetailerProfile | undefined {
  const setup = membership.setup;
  if (membership.role !== 'retailer' || setup?.role !== 'retailer') return undefined;
  const retailerId = setup.organizationId ?? `proposed:${setup.proposedName ?? ''}`;
  return {
    organizationId: retailerId,
    canonicalRetailerId: retailerId,
    displayName: setup.proposedName ?? retailerId,
    website: setup.website || undefined,
    verification: verificationStateFor(membership),
    team: [{ memberId, role: 'owner' }],
    storeLocationIds: [],
    brandsCarriedIds: [],
    photoRefs: [],
    eventIds: [],
  };
}
