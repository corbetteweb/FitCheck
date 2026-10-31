import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { useAccount } from '@/features/account/AccountContext';
import { toAppError } from '@/features/errors/appError';

import { forgetSavedSession, replaceSavedToken, saveSession, savedSession, unlockSavedSession } from './deviceUnlock';
import { type MemberAccount, deviceName, needsRefresh, type SessionTokens } from './session';
import * as api from './sessionApi';

/**
 * - unavailable: no Wearence API is configured; the app works on the device only, as before.
 * - signed_out: show the launch screen (sign in or create an account).
 * - locked: a session is saved on this device; fingerprint, face or PIN opens it.
 * - signed_in: a live session.
 * - device_only: test builds only, skipped signing in for this launch (docs/testing.md).
 */
export type SessionStatus = 'unavailable' | 'loading' | 'signed_out' | 'locked' | 'signed_in' | 'device_only';

type Live = { tokens: SessionTokens; member: MemberAccount };

// The live session sits outside React, so starting over on this device (which remounts
// every provider) can keep the member signed in when asked to.
let live: Live | undefined;
let deviceOnly = false;

/** Forget the session held in memory and on the device (used when wiping this device). */
export async function clearDeviceSession() {
  live = undefined;
  deviceOnly = false;
  await forgetSavedSession();
}

type SessionValue = {
  status: SessionStatus;
  member?: MemberAccount;
  /** The email of the session saved on this device, while locked. */
  savedEmail?: string;
  /** Why the member was signed out, when it was not their choice. */
  notice?: string;
  /** Whether the latest sign-in is kept for fingerprint, face or PIN unlock. */
  protectedOnDevice: boolean;
  createAccount: typeof api.createAccount;
  startSignIn: typeof api.startSignIn;
  resendCode: typeof api.resendAccountCode;
  /** Confirm the emailed code: starts this device's session and returns the member. */
  confirmCode: (email: string, code: string) => Promise<MemberAccount>;
  unlock: () => Promise<'unlocked' | 'cancelled'>;
  /** Run an API call with a fresh access token. */
  authorized: <T>(action: (token: string) => Promise<T>) => Promise<T>;
  reloadMember: () => Promise<MemberAccount>;
  updateMember: (changes: { displayName?: string; phone?: string; analyticsOptIn?: boolean }) => Promise<MemberAccount>;
  signOut: () => Promise<void>;
  signOutEverywhere: () => Promise<void>;
  signOutDevice: (sessionId: string) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  /** Forget a saved session and sign in as someone else. */
  switchAccount: () => Promise<void>;
  continueOnDeviceOnly: () => void;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const account = useAccount();
  const [status, setStatus] = useState<SessionStatus>(() => (!api.accountsAvailable ? 'unavailable' : live ? 'signed_in' : deviceOnly ? 'device_only' : 'loading'));
  const [member, setMember] = useState<MemberAccount | undefined>(live?.member);
  const [savedEmail, setSavedEmail] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [protectedOnDevice, setProtectedOnDevice] = useState(false);
  const refreshing = useRef<Promise<SessionTokens> | undefined>(undefined);

  useEffect(() => {
    if (status !== 'loading') return;
    let active = true;
    savedSession().then((saved) => {
      if (!active) return;
      setSavedEmail(saved?.email);
      setProtectedOnDevice(Boolean(saved));
      setStatus(saved ? 'locked' : 'signed_out');
    });
    return () => { active = false; };
  }, [status]);

  const begin = useCallback((next: Live) => {
    live = next;
    deviceOnly = false;
    setMember(next.member);
    setNotice(undefined);
    setStatus('signed_in');
  }, []);

  const end = useCallback(async (reason?: string) => {
    live = undefined;
    await forgetSavedSession();
    setMember(undefined);
    setSavedEmail(undefined);
    setProtectedOnDevice(false);
    setNotice(reason);
    setStatus('signed_out');
  }, []);

  // The device's account follows the member: age band from their birth date, and outfits
  // made before accounts existed become theirs. Someone else's content is never taken over;
  // the sign-in screen asks to remove it first.
  const { isHydrated, memberId, birthDate, countryCode, applyMember } = account;
  useEffect(() => {
    if (!member || !isHydrated) return;
    if (memberId && memberId !== member.id) return;
    if (memberId !== member.id || birthDate !== member.birthDate || countryCode !== member.countryCode) applyMember(member);
  }, [member, isHydrated, memberId, birthDate, countryCode, applyMember]);

  const freshTokens = useCallback(async () => {
    if (!live) throw toAppError(new Error('Sign in to continue.'), { fallback: 'permission' });
    if (!needsRefresh(live.tokens)) return live.tokens;
    refreshing.current ??= (async () => {
      try {
        const next = await api.refreshSession(live!.tokens.refreshToken);
        live = { tokens: next.tokens, member: next.account };
        setMember(next.account);
        await replaceSavedToken(next.tokens.refreshToken).catch(() => undefined);
        return next.tokens;
      } finally {
        refreshing.current = undefined;
      }
    })();
    return refreshing.current;
  }, []);

  const authorized = useCallback(async <T,>(action: (token: string) => Promise<T>) => {
    try {
      return await action((await freshTokens()).accessToken);
    } catch (caught) {
      const error = toAppError(caught);
      if (error.status === 401) await end('You were signed out. Sign in again to continue.');
      throw error;
    }
  }, [end, freshTokens]);

  const value = useMemo<SessionValue>(() => ({
    status,
    member,
    savedEmail,
    notice,
    protectedOnDevice,
    createAccount: api.createAccount,
    startSignIn: api.startSignIn,
    resendCode: api.resendAccountCode,
    confirmCode: async (email, code) => {
      const signed = await api.confirmAccountCode(email, code, deviceName(Platform.OS));
      const kept = await saveSession(signed.tokens.refreshToken, signed.account.email).catch(() => false);
      setProtectedOnDevice(kept);
      begin({ tokens: signed.tokens, member: signed.account });
      return signed.account;
    },
    unlock: async () => {
      const result = await unlockSavedSession('Unlock Wearence');
      if ('cancelled' in result) return 'cancelled';
      if ('missing' in result) {
        await end('Sign in again on this device.');
        return 'cancelled';
      }
      try {
        const signed = await api.refreshSession(result.token);
        await replaceSavedToken(signed.tokens.refreshToken);
        begin({ tokens: signed.tokens, member: signed.account });
        return 'unlocked';
      } catch (caught) {
        const error = toAppError(caught);
        if (error.status === 401) await end('Your session on this device has ended. Sign in again.');
        throw error;
      }
    },
    authorized,
    reloadMember: async () => {
      const next = await authorized((token) => api.fetchMember(token));
      if (live) live = { ...live, member: next };
      setMember(next);
      return next;
    },
    updateMember: async (changes) => {
      const next = await authorized((token) => api.updateMember(token, changes));
      if (live) live = { ...live, member: next };
      setMember(next);
      return next;
    },
    signOut: async () => {
      // Signing out on the device works even when the server cannot be reached.
      await authorized((token) => api.signOutSession(token, 'current')).catch(() => undefined);
      await end();
    },
    signOutEverywhere: async () => {
      await authorized((token) => api.signOutAllSessions(token));
      await end();
    },
    signOutDevice: async (sessionId) => {
      await authorized((token) => api.signOutSession(token, sessionId));
      const next = await authorized((token) => api.fetchMember(token));
      setMember(next);
    },
    deleteAccount: async (password) => {
      await authorized((token) => api.deleteMemberAccount(token, password));
      await end();
    },
    switchAccount: async () => end(),
    continueOnDeviceOnly: () => {
      deviceOnly = true;
      setStatus('device_only');
    },
  }), [authorized, begin, end, member, notice, protectedOnDevice, savedEmail, status]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider.');
  return value;
}

/** Statuses that need the launch screen before anything else. */
export function needsLaunchScreen(status: SessionStatus) {
  return status === 'signed_out' || status === 'locked';
}
