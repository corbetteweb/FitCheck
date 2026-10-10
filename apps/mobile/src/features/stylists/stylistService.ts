import { apiCall, apiEnabled } from '@/features/api/client';

/**
 * Public stylist profiles from the Wearence API (docs/stylist-profiles.md). A verified adult
 * stylist publishes theirs with their application's token; any member can find and view them.
 */
export type PublicStylist = {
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
  /** Sample data for testing (docs/testing.md); always shown labelled. */
  sample?: boolean;
};

/** The stylist's own published profile, with whether moderation has hidden it. */
export type OwnStylistProfile = PublicStylist & { hidden: boolean };

export type StylistDraft = {
  displayName: string;
  bio?: string;
  specialties: string[];
  serviceAreas: string[];
  remoteAvailable: boolean;
  links: string[];
  contactPreference?: string;
  bookingUrl?: string;
};

export const stylistsAvailable = apiEnabled;

const call = (path: string, init: Parameters<typeof apiCall>[1] = {}) => apiCall(path, { unavailable: 'Stylist profiles are not available yet.', ...init });

export async function findStylists(filters: { specialty?: string; area?: string; remote?: boolean } = {}): Promise<PublicStylist[]> {
  const query = new URLSearchParams();
  if (filters.specialty) query.set('specialty', filters.specialty);
  if (filters.area?.trim()) query.set('area', filters.area.trim());
  if (filters.remote) query.set('remote', '1');
  const suffix = query.toString() ? `?${query}` : '';
  return ((await call(`/stylists${suffix}`)).stylists ?? []) as PublicStylist[];
}

export async function getStylist(id: string): Promise<PublicStylist> {
  return (await call(`/stylists/${encodeURIComponent(id)}`)).stylist as PublicStylist;
}

export async function getOwnStylistProfile(applicationId: string, token: string): Promise<OwnStylistProfile | null> {
  return ((await call(`/verification/applications/${applicationId}/stylist-profile`, { token })).profile ?? null) as OwnStylistProfile | null;
}

export async function publishStylistProfile(applicationId: string, token: string, draft: StylistDraft): Promise<PublicStylist> {
  return (await call(`/verification/applications/${applicationId}/stylist-profile`, { method: 'PUT', token, body: draft })).profile as PublicStylist;
}

export async function unpublishStylistProfile(applicationId: string, token: string): Promise<void> {
  await call(`/verification/applications/${applicationId}/stylist-profile`, { method: 'DELETE', token });
}
