/**
 * Photo screening before an outfit is shared (Google Cloud Vision via the API, decided
 * 2026-10-04). The rules live in @fitcheck/safety; this decides what the member sees.
 */
import { SCREENING_MESSAGES, type ScreeningOutcome } from '@fitcheck/safety';

/** 'pending': not checked yet (for example published offline). 'unscreened': no API in this build. */
export type ScreeningStatus = ScreeningOutcome | 'pending' | 'unscreened';
export type PhotoScreening = { status: ScreeningStatus; checkedAt?: string };

/** Outfits from before screening existed are checked too. */
export function needsScreening(screening?: PhotoScreening) {
  return !screening || screening.status === 'pending';
}

/** Only checked, allowed photos (or builds without screening) may be shared beyond the owner. */
export function isSharable(screening?: PhotoScreening) {
  return screening?.status === 'allowed' || screening?.status === 'unscreened';
}

/** A note for the owner when a photo is not shared, or undefined. */
export function screeningNote(screening?: PhotoScreening) {
  switch (screening?.status) {
    case 'pending':
      return 'Only you can see this until the photo is checked. It will be checked next time you are online.';
    case 'limited':
      return SCREENING_MESSAGES.limited;
    case 'blocked':
      return 'This photo cannot be shared on Wearence because it appears to contain sexual content. It stays on this device, and only you can see it.';
    default:
      return undefined;
  }
}

export const BLOCKED_PHOTO_MESSAGE = SCREENING_MESSAGES.blocked;

/** Problems with the photo itself: retrying will not help, so the member needs to know. */
export const PHOTO_PROBLEM_STATUSES = new Set([413, 415, 422]);

/**
 * What a reply from the screening API means: a decision, 'pending' (try again later: busy,
 * offline, an unexpected reply), or 'photo_problem' when the photo itself was refused.
 */
export function screeningFromReply(status: number, bodyText: string, now = new Date()): PhotoScreening | { status: 'photo_problem'; message?: string; code?: string } {
  let body: Record<string, unknown> = {};
  try {
    body = JSON.parse(bodyText) as Record<string, unknown>;
  } catch {
    // Not JSON (a proxy error page): treated as unreachable.
  }
  if (status >= 200 && status < 300) {
    const outcome = body.outcome;
    return outcome === 'allowed' || outcome === 'limited' || outcome === 'blocked' ? { status: outcome, checkedAt: now.toISOString() } : { status: 'pending' };
  }
  if (PHOTO_PROBLEM_STATUSES.has(status)) {
    const error = body.error && typeof body.error === 'object' ? body.error as { message?: unknown; code?: unknown } : {};
    return { status: 'photo_problem', message: typeof error.message === 'string' ? error.message : undefined, code: typeof error.code === 'string' ? error.code : undefined };
  }
  return { status: 'pending' };
}
