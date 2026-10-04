import { isValidEmail, isValidWebsite } from './verification.ts';

/** Answers from each role's setup form (docs/persona-onboarding.md, "Role setup"). */
/** `parentEmail`: members under 18 need a parent or guardian to approve stylist and maker roles. */
export type StylistSetup = { role: 'stylist'; specialties: string[]; serviceArea: string; remote: boolean; website: string; portfolioLinks: string[]; contactPreference: 'in_app' | 'email' | 'website'; parentEmail?: string };
/** `shopName`: the maker's shop or label, if they trade under one (optional). */
export type MakerSetup = { role: 'maker'; shopName?: string; makes: string[]; materials: string[]; website: string; portfolioLinks: string[]; parentEmail?: string };
export type OrganizationSetup = { role: 'brand' | 'retailer'; organizationId?: string; proposedName?: string; website: string; jobTitle: string; workEmail: string; evidenceLinks: string[] };
export type RoleSetup = StylistSetup | MakerSetup | OrganizationSetup;

export type FieldErrors = Partial<Record<string, string>>;

export const MAX_LINKS = 5;
export const MAX_SHOP_NAME = 80;

function checkLinks(links: string[], errors: FieldErrors, field: string) {
  const filled = links.map((link) => link.trim()).filter(Boolean);
  if (filled.length > MAX_LINKS) errors[field] = `Add up to ${MAX_LINKS} links.`;
  else if (filled.some((link) => !isValidWebsite(link))) errors[field] = 'Check that each link is a web address, like example.com/portfolio.';
}

/**
 * Validate a setup form; an empty object means it can be submitted. Members under 18 must
 * give a parent or guardian's email, and cannot set up brand or store roles.
 */
export function validateRoleSetup(setup: RoleSetup, { teen = false }: { teen?: boolean } = {}): FieldErrors {
  const errors: FieldErrors = {};
  if (teen) {
    if (setup.role === 'brand' || setup.role === 'retailer') {
      errors.role = 'Brand and store roles are for members aged 18 and over.';
      return errors;
    }
    const parentEmail = 'parentEmail' in setup ? setup.parentEmail?.trim() : undefined;
    if (!parentEmail) errors.parentEmail = "Enter your parent or guardian's email so they can approve this.";
    else if (!isValidEmail(parentEmail)) errors.parentEmail = 'Enter an email address, like name@example.com.';
  }
  if (setup.role === 'stylist') {
    if (!setup.specialties.length) errors.specialties = 'Choose at least one specialty.';
    if (!setup.remote && !setup.serviceArea.trim()) errors.serviceArea = 'Add where you work, or choose remote.';
    if (setup.website.trim() && !isValidWebsite(setup.website)) errors.website = 'Enter a web address, like yourname.com.';
    if (setup.contactPreference === 'website' && !setup.website.trim()) errors.website = 'Add your website, or choose another way to be contacted.';
    checkLinks(setup.portfolioLinks, errors, 'portfolioLinks');
    if (!setup.website.trim() && !setup.portfolioLinks.some((link) => link.trim())) errors.portfolioLinks = 'Add your website or at least one portfolio link so we can verify your work.';
  } else if (setup.role === 'maker') {
    if (!setup.makes.length) errors.makes = 'Choose at least one thing you make.';
    if ((setup.shopName?.trim().length ?? 0) > MAX_SHOP_NAME) errors.shopName = `Keep the name to ${MAX_SHOP_NAME} characters.`;
    if (setup.website.trim() && !isValidWebsite(setup.website)) errors.website = 'Enter a web address, like yourshop.com.';
    checkLinks(setup.portfolioLinks, errors, 'portfolioLinks');
    if (!setup.website.trim() && !setup.portfolioLinks.some((link) => link.trim())) errors.portfolioLinks = 'Add your shop or website, or at least one link to your work.';
  } else {
    const noun = setup.role === 'brand' ? 'brand' : 'store';
    if (!setup.organizationId && !setup.proposedName?.trim()) errors.organization = `Find your ${noun} in the list, or enter its name to add it.`;
    if (!setup.website.trim()) errors.website = `Add your ${noun}'s official website.`;
    else if (!isValidWebsite(setup.website)) errors.website = 'Enter a web address, like yourbrand.com.';
    if (!setup.jobTitle.trim()) errors.jobTitle = `Tell us your role at the ${noun}.`;
    if (setup.workEmail.trim() && !isValidEmail(setup.workEmail)) errors.workEmail = 'Enter an email address, like you@yourbrand.com.';
    checkLinks(setup.evidenceLinks, errors, 'evidenceLinks');
  }
  return errors;
}

/** What goes into the verification request for this setup. */
export function verificationInputFor(setup: RoleSetup): { website?: string; workEmail?: string; evidenceLinks: string[] } {
  if (setup.role === 'stylist' || setup.role === 'maker') {
    // Stylists and makers verify against their own site and links by manual review.
    // The website is sent on its own, so links repeating it are left out.
    const site = setup.website.trim().toLowerCase();
    const links = setup.portfolioLinks.map((link) => link.trim()).filter((link, index, all) => link && link.toLowerCase() !== site && all.findIndex((other) => other.toLowerCase() === link.toLowerCase()) === index);
    return { website: setup.website, evidenceLinks: links };
  }
  return { website: setup.website, workEmail: setup.workEmail, evidenceLinks: setup.evidenceLinks };
}
