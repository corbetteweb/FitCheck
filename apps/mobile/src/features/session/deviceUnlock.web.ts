/**
 * Browsers have no secure storage that a fingerprint or PIN protects, so on the web the
 * session lasts only while the page is open and nothing is saved (docs/accounts.md).
 */
export const SAVED_SESSION_KEY = '@fitcheck/saved-session';

export type SavedSession = { email: string };
export type UnlockResult = { token: string } | { cancelled: true } | { missing: true };

export async function canProtectSession() {
  return false;
}

export async function savedSession(): Promise<SavedSession | undefined> {
  return undefined;
}

export async function saveSession(_refreshToken: string, _email: string) {
  return false;
}

export async function replaceSavedToken(_refreshToken: string) {}

export async function unlockSavedSession(_prompt: string): Promise<UnlockResult> {
  return { missing: true };
}

export async function forgetSavedSession() {}
