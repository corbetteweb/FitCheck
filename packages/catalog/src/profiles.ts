export type ProfileRole = 'member' | 'stylist' | 'brand' | 'retailer' | 'maker';
export type VerificationState = 'unverified' | 'pending' | 'verified' | 'rejected';

export type ProfileLink = { label: string; url: string };

export type MemberProfile = {
  id: string;
  handle: string;
  displayName: string;
  bio?: string;
  roles: ProfileRole[];
  styleInterests: string[];
  links: ProfileLink[];
};

export type StylistProfile = {
  memberId: string;
  specialties: string[];
  serviceAreas: string[];
  remoteAvailable: boolean;
  portfolioFitCheckIds: string[];
  links: ProfileLink[];
  contactPreference?: string;
  bookingUrl?: string;
  verification: VerificationState;
};

export type OrganizationMember = {
  memberId: string;
  role: 'owner' | 'admin' | 'editor' | 'analyst';
};

export type BrandProfile = {
  organizationId: string;
  canonicalBrandId: string;
  displayName: string;
  website?: string;
  logoRef?: string;
  verification: VerificationState;
  team: OrganizationMember[];
  productIds: string[];
  campaignIds: string[];
  retailerIds: string[];
};

export type RetailerProfile = {
  organizationId: string;
  canonicalRetailerId: string;
  displayName: string;
  website?: string;
  verification: VerificationState;
  team: OrganizationMember[];
  storeLocationIds: string[];
  brandsCarriedIds: string[];
  photoRefs: string[];
  eventIds: string[];
};

export type ContentDisclosure = 'organic' | 'brand_official' | 'retailer_official' | 'promoted' | 'sponsored';

export type OrganizationContent = {
  id: string;
  organizationId: string;
  disclosure: ContentDisclosure;
  fitCheckId?: string;
  campaignId?: string;
};

export function canManageOrganization(profile: { team: OrganizationMember[] }, memberId: string) {
  return profile.team.some((member) => member.memberId === memberId && (member.role === 'owner' || member.role === 'admin'));
}

export function isCommercialContent(content: OrganizationContent) {
  return content.disclosure === 'promoted' || content.disclosure === 'sponsored';
}
