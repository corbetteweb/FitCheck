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
      return 'This photo cannot be shared on FitCheck because it appears to contain sexual content. It stays on this device, and only you can see it.';
    default:
      return undefined;
  }
}

export const BLOCKED_PHOTO_MESSAGE = SCREENING_MESSAGES.blocked;
