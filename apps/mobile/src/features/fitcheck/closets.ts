/**
 * Closets and who can see an outfit (docs/closets.md). Every member has their own closet. An
 * adult can also keep closets for their children; a child's closet is managed by the adult
 * on this device, and nothing in it is ever shared with the community.
 *
 * Each saved outfit is either private (only the member sees it) or shared with the community.
 * Private is a choice in its own right, not an unfinished draft; switching either way keeps
 * the outfit.
 */
import type { AgeBand } from '@fitcheck/safety';

import { photoUrisInUse, type OutfitState, type PublishedFitCheck, type Visibility, withoutOutfit } from './outfits.ts';
import { isSharable } from './screening.ts';

export type { Visibility };
export type Closet = {
  id: string;
  name: string;
  /** 'own': the member's closet. 'child': kept by them for their child. */
  kind: 'own' | 'child';
  createdAt: string;
  /** When the adult confirmed they are the child's parent or legal guardian. */
  guardianConfirmedAt?: string;
};
export type ClosetState = OutfitState & { closets: Closet[]; activeClosetId: string };

export const OWN_CLOSET_ID = 'closet-own';
export const MAX_CHILD_CLOSETS = 6;
export const MAX_CLOSET_NAME = 40;
/** New outfits are private until the member chooses to share them. */
export const DEFAULT_VISIBILITY: Visibility = 'private';

export const ownCloset = (createdAt = new Date().toISOString()): Closet => ({ id: OWN_CLOSET_ID, name: 'My closet', kind: 'own', createdAt });

export const VISIBILITY_LABELS: Record<Visibility, string> = { private: 'Private', community: 'Community' };

/** Only adults keep closets for children; teens and younger cannot. */
export function canKeepChildClosets(ageBand?: AgeBand) {
  return ageBand === 'adult';
}

/** Outfits in a child's closet are never shared, whatever was chosen. */
export function canShareFrom(closet?: Closet) {
  return closet?.kind !== 'child';
}

export function closetOf(closets: Closet[], fit: Pick<PublishedFitCheck, 'closetId'>) {
  return closets.find((closet) => closet.id === fit.closetId);
}

/** Who can actually see an outfit: its choice, unless its closet cannot share. */
export function effectiveVisibility(fit: Pick<PublishedFitCheck, 'visibility'>, closet?: Closet): Visibility {
  return canShareFrom(closet) ? fit.visibility : 'private';
}

/** On the community: shared from a closet that may share, with its photos checked and allowed. */
export function isOnCommunity(fit: PublishedFitCheck, closet?: Closet) {
  return effectiveVisibility(fit, closet) === 'community' && isSharable(fit.screening);
}

/** Photos are sent for screening only when the outfit is to be shared, never for private ones. */
export function needsScreeningFor(fit: PublishedFitCheck, closet?: Closet) {
  return effectiveVisibility(fit, closet) === 'community' && (!fit.screening || fit.screening.status === 'pending');
}

/** What the owner sees about who can see an outfit. */
export function visibilityNote(fit: PublishedFitCheck, closet?: Closet) {
  if (!canShareFrom(closet)) return `In ${closet?.name ?? 'a child’s closet'}. Outfits in a child's closet stay private to you.`;
  return fit.visibility === 'private' ? 'Private. Only you can see this outfit.' : undefined;
}

export function outfitsIn<T extends Pick<PublishedFitCheck, 'closetId'>>(published: T[], closetId: string) {
  return published.filter((fit) => fit.closetId === closetId);
}

export function closetNameProblem(name: string, closets: Closet[], exceptId?: string) {
  const trimmed = name.trim();
  if (!trimmed) return 'Enter a name for the closet, such as your child’s first name or a nickname.';
  if (trimmed.length > MAX_CLOSET_NAME) return `Use up to ${MAX_CLOSET_NAME} characters.`;
  if (closets.some((closet) => closet.id !== exceptId && closet.name.trim().toLowerCase() === trimmed.toLowerCase())) return 'You already have a closet with this name.';
  return undefined;
}

/** Why a child's closet cannot be added, or undefined. */
export function childClosetProblem({ name, guardianConfirmed, ageBand, closets }: { name: string; guardianConfirmed: boolean; ageBand?: AgeBand; closets: Closet[] }) {
  if (!canKeepChildClosets(ageBand)) return 'Only adults can keep a closet for a child.';
  if (closets.filter((closet) => closet.kind === 'child').length >= MAX_CHILD_CLOSETS) return `You can keep up to ${MAX_CHILD_CLOSETS} children's closets.`;
  const nameProblem = closetNameProblem(name, closets);
  if (nameProblem) return nameProblem;
  if (!guardianConfirmed) return 'Confirm that you are this child’s parent or legal guardian.';
  return undefined;
}

export function newClosetId(now = Date.now(), random = Math.random()) {
  return `closet-${now.toString(36)}-${Math.floor(random * 36 ** 5).toString(36)}`;
}

export function addChildCloset<T extends ClosetState>(state: T, name: string, now = new Date(), id = newClosetId(now.getTime())): T {
  const closet: Closet = { id, name: name.trim(), kind: 'child', createdAt: now.toISOString(), guardianConfirmedAt: now.toISOString() };
  return { ...state, closets: [...state.closets, closet] };
}

export function renameCloset<T extends ClosetState>(state: T, id: string, name: string): T {
  return { ...state, closets: state.closets.map((closet) => (closet.id === id ? { ...closet, name: name.trim() } : closet)) };
}

export function setVisibility<T extends ClosetState>(state: T, id: string, visibility: Visibility): T {
  return { ...state, published: state.published.map((fit) => (fit.id === id ? { ...fit, visibility } : fit)) };
}

/**
 * The state without a child's closet and every outfit in it, and the photos nothing else uses
 * any more (to delete from the device). Your own closet cannot be deleted.
 */
export function withoutCloset<T extends ClosetState>(state: T, id: string): { state: T; unusedPhotos: string[] } {
  const closet = state.closets.find((item) => item.id === id);
  if (!closet || closet.kind === 'own') return { state, unusedPhotos: [] };
  let next: T = { ...state, wardrobeItems: state.wardrobeItems?.filter(item => item.closetId !== id), closets: state.closets.filter((item) => item.id !== id), activeClosetId: state.activeClosetId === id ? OWN_CLOSET_ID : state.activeClosetId };
  const unused = new Set<string>();
  for (const fit of outfitsIn(state.published, id)) {
    const result = withoutOutfit(next, fit.id);
    next = result.state;
    for (const uri of result.unusedPhotos) unused.add(uri);
  }
  const kept = new Set(photoUrisInUse(next));
  for (const item of state.wardrobeItems ?? []) {
    if (item.closetId === id && !kept.has(item.photo.uri)) unused.add(item.photo.uri);
  }
  return { state: next, unusedPhotos: [...unused] };
}

/**
 * Closets for saved data from before closets existed: one closet, the member's own, holding
 * every outfit. Outfits saved then were published to share, so they stay shared.
 */
export function upgradeClosets(raw: { closets?: Closet[]; activeClosetId?: string }, state: { draft: OutfitState['draft']; published: (Omit<PublishedFitCheck, 'closetId' | 'visibility'> & { closetId?: string; visibility?: Visibility })[] }): ClosetState {
  const closets = Array.isArray(raw.closets) && raw.closets.some((closet) => closet.id === OWN_CLOSET_ID) ? raw.closets : [ownCloset(), ...(raw.closets ?? []).filter((closet) => closet.kind === 'child')];
  const known = new Set(closets.map((closet) => closet.id));
  return {
    ...state,
    published: state.published.map((fit) => {
      // An outfit whose closet is missing moves to the member's own closet, and stays private.
      const orphaned = Boolean(fit.closetId) && !known.has(fit.closetId!);
      return {
        ...fit,
        closetId: fit.closetId && !orphaned ? fit.closetId : OWN_CLOSET_ID,
        visibility: orphaned ? 'private' : fit.visibility === 'private' || fit.visibility === 'community' ? fit.visibility : 'community',
      };
    }),
    closets,
    activeClosetId: raw.activeClosetId && known.has(raw.activeClosetId) ? raw.activeClosetId : OWN_CLOSET_ID,
  };
}
