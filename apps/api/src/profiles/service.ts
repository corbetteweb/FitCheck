import { randomBytes } from 'node:crypto';

import { ApiError } from '../http.ts';
import { Collection } from '../storage/collection.ts';
import type { Application } from '../verification/service.ts';

/**
 * Public stylist profiles (docs/stylist-profiles.md). A stylist whose application was
 * approved publishes the profile the app builds from their setup; members can then find
 * and view it. Profiles of applicants under 18 are never public.
 */
export type PublicStylistProfile = {
  id: string;
  displayName: string;
  bio?: string;
  specialties: string[];
  serviceAreas: string[];
  remoteAvailable: boolean;
  links: { label: string; url: string }[];
  contactPreference?: 'in_app' | 'email' | 'website';
  bookingUrl?: string;
  publishedAt: string;
  updatedAt: string;
  /** Sample data for testing, shown labelled as such (docs/testing.md). */
  sample?: true;
};

type StoredStylistProfile = PublicStylistProfile & { applicationId: string };

/** Fictional stylists for testing Discover. No real people, links or contact details. */
export const SAMPLE_STYLISTS: Omit<PublicStylistProfile, 'id' | 'publishedAt' | 'updatedAt' | 'sample'>[] = [
  { displayName: 'Ama Owusu (sample)', bio: 'Capsule wardrobes for busy professionals, built around pieces you already own.', specialties: ['minimalist', 'workwear', 'tailored'], serviceAreas: ['Worcester, MA'], remoteAvailable: true, links: [], contactPreference: 'website' },
  { displayName: 'Diego Ramírez (sample)', bio: 'Streetwear styling and sneaker-first outfits.', specialties: ['streetwear', 'denim', 'layering'], serviceAreas: ['Boston, MA'], remoteAvailable: false, links: [], contactPreference: 'in_app' },
  { displayName: 'Mei Lin (sample)', bio: 'Vintage sourcing and modern ways to wear it.', specialties: ['vintage', 'maximalist'], serviceAreas: ['Providence, RI'], remoteAvailable: true, links: [], contactPreference: 'website' },
  { displayName: 'Noor Haddad (sample)', bio: 'Modest fashion for work, weddings and everything between.', specialties: ['modest', 'formal'], serviceAreas: ['Brooklyn, NY'], remoteAvailable: true, links: [], contactPreference: 'email' },
  { displayName: 'Sam Okafor (sample)', bio: 'Gender-neutral wardrobes and tailoring that fits your body as it is.', specialties: ['unisex', 'tailored', 'avant-garde'], serviceAreas: ['Chicago, IL'], remoteAvailable: false, links: [], contactPreference: 'in_app' },
  { displayName: 'Riley Brooks (sample)', bio: 'Remote wardrobe edits and outfit planning over video.', specialties: ['athletic', 'minimalist', 'craft'], serviceAreas: [], remoteAvailable: true, links: [], contactPreference: 'website' },
];

export const STYLIST_PROFILES_COLLECTION = 'stylist_profiles';

export const PROFILE_LIMITS = { displayName: 60, bio: 500, specialties: 8, serviceAreas: 3, serviceArea: 60, links: 5, url: 300, list: 50 } as const;
const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;
const CONTACT = new Set(['in_app', 'email', 'website']);

export class ProfileError extends ApiError {}

function text(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '';
}

/** An https link, or undefined. Other schemes (javascript:, data:, http:) are refused. */
function httpsUrl(value: unknown) {
  const raw = text(value, PROFILE_LIMITS.url);
  if (!raw) return undefined;
  try {
    const url = new URL(/^[a-z]+:/i.test(raw) ? raw : `https://${raw}`);
    return url.protocol === 'https:' && url.hostname.includes('.') ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

const labelFor = (url: string) => url.replace(/^https:\/\//, '').replace(/\/$/, '');

/** Check and tidy what a stylist sends; throws a 400 naming the first problem. */
export function cleanStylistProfile(input: Record<string, unknown>) {
  const displayName = text(input.displayName, PROFILE_LIMITS.displayName);
  if (!displayName) throw new ProfileError(400, 'display_name_required', 'Enter the name to show on your profile.');
  const specialties = Array.isArray(input.specialties) ? [...new Set(input.specialties.map((tag) => text(tag, 40).toLowerCase()).filter((tag) => SLUG.test(tag)))].slice(0, PROFILE_LIMITS.specialties) : [];
  const serviceAreas = Array.isArray(input.serviceAreas) ? input.serviceAreas.map((area) => text(area, PROFILE_LIMITS.serviceArea)).filter(Boolean).slice(0, PROFILE_LIMITS.serviceAreas) : [];
  const rawLinks = Array.isArray(input.links) ? input.links : [];
  const links = [...new Set(rawLinks.map((link) => httpsUrl(typeof link === 'object' && link ? (link as { url?: unknown }).url : link)).filter((url): url is string => Boolean(url)))]
    .slice(0, PROFILE_LIMITS.links)
    .map((url) => ({ label: labelFor(url), url }));
  const bookingUrl = httpsUrl(input.bookingUrl);
  const contactPreference = CONTACT.has(String(input.contactPreference)) ? input.contactPreference as PublicStylistProfile['contactPreference'] : undefined;
  return {
    displayName,
    bio: text(input.bio, PROFILE_LIMITS.bio) || undefined,
    specialties,
    serviceAreas,
    remoteAvailable: input.remoteAvailable === true,
    links,
    contactPreference,
    bookingUrl,
  };
}

const publicView = ({ applicationId: _private, ...profile }: StoredStylistProfile): PublicStylistProfile => profile;

export type StylistFilters = { specialty?: string; area?: string; remote?: boolean; limit?: number };

export class StylistProfileService {
  private readonly profiles: Collection<StoredStylistProfile>;
  private readonly now: () => Date;
  /** Profiles hidden by moderation (suspended or banned, removed or held). */
  private readonly isHidden: (profileId: string) => boolean;
  /** Whether the application behind a profile is still an approved, adult stylist. */
  private readonly application: (applicationId: string) => Application | undefined;

  constructor(application: (applicationId: string) => Application | undefined, clock: () => Date = () => new Date(), isHidden: (profileId: string) => boolean = () => false, profiles = new Collection<StoredStylistProfile>(STYLIST_PROFILES_COLLECTION)) {
    this.application = application;
    this.now = clock;
    this.isHidden = isHidden;
    this.profiles = profiles;
  }

  load() {
    return this.profiles.load();
  }

  flush() {
    return this.profiles.flush();
  }

  /** Only approved stylists aged 18 or over may be public; teens' profiles stay private. */
  static eligibility(application: Application) {
    if (application.role !== 'stylist') return 'not_stylist';
    if (application.status !== 'approved') return 'not_verified';
    if (application.parental) return 'under_18';
    return undefined;
  }

  private assertEligible(application: Application) {
    const problem = StylistProfileService.eligibility(application);
    if (problem === 'not_stylist') throw new ProfileError(403, 'not_stylist', 'Only stylist applications can publish a stylist profile.');
    if (problem === 'not_verified') throw new ProfileError(403, 'not_verified', 'Your profile can be published once your stylist application is approved.');
    if (problem === 'under_18') throw new ProfileError(403, 'under_18', 'Profiles of members under 18 stay private and are not listed.');
  }

  private byApplication(applicationId: string) {
    for (const profile of this.profiles.values()) if (profile.applicationId === applicationId) return profile;
    return undefined;
  }

  /** The applicant's own profile, published or not (undefined when never published). */
  own(application: Application) {
    const profile = this.byApplication(application.id);
    return profile ? { ...publicView(profile), hidden: this.isHidden(profile.id) } : undefined;
  }

  publish(application: Application, input: Record<string, unknown>) {
    this.assertEligible(application);
    const cleaned = cleanStylistProfile(input);
    const at = this.now().toISOString();
    const existing = this.byApplication(application.id);
    const profile: StoredStylistProfile = existing
      ? { ...existing, ...cleaned, updatedAt: at }
      : { id: `stylist-${randomBytes(8).toString('hex')}`, applicationId: application.id, ...cleaned, publishedAt: at, updatedAt: at };
    this.profiles.set(profile);
    return publicView(profile);
  }

  /** Take the profile down. It can be published again later. */
  unpublish(application: Application) {
    const profile = this.byApplication(application.id);
    if (profile) this.profiles.delete(profile.id);
    return Boolean(profile);
  }

  /** Replace the sample stylists with a fresh set; returns how many were added. */
  addSamples() {
    this.removeSamples();
    const at = this.now().toISOString();
    for (const sample of SAMPLE_STYLISTS) {
      this.profiles.set({ ...sample, id: `stylist-${randomBytes(8).toString('hex')}`, applicationId: '', sample: true, publishedAt: at, updatedAt: at });
    }
    return SAMPLE_STYLISTS.length;
  }

  /** Delete every sample stylist; returns how many were removed. */
  removeSamples() {
    const samples = [...this.profiles.values()].filter((profile) => profile.sample);
    for (const profile of samples) this.profiles.delete(profile.id);
    return samples.length;
  }

  private visible(profile: StoredStylistProfile) {
    if (profile.sample) return !this.isHidden(profile.id);
    const application = this.application(profile.applicationId);
    return Boolean(application) && !StylistProfileService.eligibility(application!) && !this.isHidden(profile.id);
  }

  get(id: string) {
    const profile = this.profiles.get(id);
    return profile && this.visible(profile) ? publicView(profile) : undefined;
  }

  /** Public profiles, newest first, optionally by specialty, area (contains) or remote work. */
  list({ specialty, area, remote, limit = 20 }: StylistFilters = {}) {
    const wantedArea = area?.trim().toLowerCase();
    return [...this.profiles.values()]
      .filter((profile) => this.visible(profile))
      .filter((profile) => !specialty || profile.specialties.includes(specialty))
      .filter((profile) => !remote || profile.remoteAvailable)
      .filter((profile) => !wantedArea || profile.serviceAreas.some((item) => item.toLowerCase().includes(wantedArea)))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, Math.min(Math.max(1, limit), PROFILE_LIMITS.list))
      .map(publicView);
  }
}

/** Whether moderation currently hides a profile: removed or held, or its owner suspended or banned. */
export function moderationHides(enforcement: { content: { targetId: string }[]; accounts: { userId: string }[] }, profileId: string) {
  return enforcement.content.some((item) => item.targetId === profileId) || enforcement.accounts.some((item) => item.userId === profileId);
}
