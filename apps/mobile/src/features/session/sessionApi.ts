import { apiCall, apiEnabled } from '@/features/api/client';

import type { MemberAccount, SessionTokens } from './session';

/** Accounts need the Wearence API; without one (local development) the app works on the device only. */
export const accountsAvailable = apiEnabled;

const call = (path: string, init: Parameters<typeof apiCall>[1] = {}) => apiCall(path, { unavailable: 'Accounts are not available yet.', ...init });

type Signed = { tokens: SessionTokens; account: MemberAccount };

export async function createAccount(input: { email: string; password: string; birthDate: string; countryCode: string; phone?: string; displayName?: string }) {
  await call('/accounts', { method: 'POST', body: input });
}

/** Email and password on a new device; a code is then emailed. */
export async function startSignIn(email: string, password: string) {
  await call('/sessions', { method: 'POST', body: { email, password } });
}

export async function resendAccountCode(email: string) {
  await call('/accounts/resend-code', { method: 'POST', body: { email } });
}

/** The emailed code starts this device's session (and confirms a new account's email). */
export async function confirmAccountCode(email: string, code: string, deviceName: string) {
  return (await call('/accounts/confirm', { method: 'POST', body: { email, code, deviceName } })) as Signed;
}

/** Swap the refresh token for new tokens; both old ones stop working. */
export async function refreshSession(refreshToken: string) {
  return (await call('/sessions/refresh', { method: 'POST', body: { refreshToken } })) as Signed;
}

export async function fetchMember(token: string) {
  return (await call('/accounts/me', { token })).account as MemberAccount;
}

export async function updateMember(token: string, changes: { displayName?: string; phone?: string; analyticsOptIn?: boolean }) {
  return (await call('/accounts/me', { method: 'PATCH', token, body: changes })).account as MemberAccount;
}

export async function signOutSession(token: string, sessionId: 'current' | string) {
  await call(`/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE', token });
}

export async function signOutAllSessions(token: string) {
  await call('/sessions', { method: 'DELETE', token });
}

export async function deleteMemberAccount(token: string, password: string) {
  await call('/accounts/me/delete', { method: 'POST', token, body: { password } });
}
