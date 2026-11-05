import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { parsePortrait, type ProfilePortrait } from '../photos/portrait';
import * as A from './account';
import type { RoleSetup } from './roleSetup';
import { accountForMember, type MemberAccount } from '../session/session';

const STORAGE_KEY = '@fitcheck/account';

type AccountContextValue = A.AccountState & {
  isHydrated: boolean;
  storageError?: string;
  ageBand?: A.AgeBand;
  isSignupPaused: boolean;
  /** Record date of birth and country together; the country decides the minimum age. */
  setBirthDate: (birthDate: string, countryCode?: string) => A.AgeBand;
  chooseRoles: (roles: A.Role[]) => void;
  completeOnboarding: () => void;
  setDisplayName: (name: string) => void;
  setProfilePhoto: (uri?: string) => void;
  setSideProfilePhoto: (uri?: string) => void;
  setProfilePortrait: (portrait?: ProfilePortrait) => void;
  /** Returns field errors, or undefined when the setup was saved. */
  submitRoleSetup: (setup: RoleSetup) => Record<string, string | undefined> | undefined;
  /** Record the verification server's view of a role's application. */
  syncApplication: (role: A.Role, view: A.ServerApplicationView, applicantToken?: string) => void;
  /** Make this device's account the signed-in member's (docs/accounts.md). */
  applyMember: (member: MemberAccount) => void;
};

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<A.AccountState>(() => A.newAccount());
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string>();

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((serialized) => {
        if (!active) return;
        setState(A.parseAccount(serialized));
        setIsHydrated(true);
      })
      // Stay unhydrated so a failed read is never followed by a save that erases the account.
      .catch(() => { if (active) setStorageError('Your account details could not be loaded on this device.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, A.serializeAccount(state))
      .then(() => setStorageError(undefined))
      .catch(() => setStorageError('Your account details could not be saved on this device.'));
  }, [isHydrated, state]);

  const applyMember = useCallback((member: MemberAccount) => setState((current) => accountForMember(current, member)), []);

  const value = useMemo<AccountContextValue>(() => ({
    ...state,
    isHydrated,
    storageError,
    applyMember,
    ageBand: state.birthDate ? A.ageBand(state.birthDate, new Date(), state.countryCode) : undefined,
    isSignupPaused: A.isSignupPaused(state),
    setBirthDate: (birthDate, countryCode) => {
      setState((current) => A.setBirthDate(current, birthDate, new Date(), countryCode ?? current.countryCode));
      return A.ageBand(birthDate, new Date(), countryCode ?? state.countryCode);
    },
    chooseRoles: (roles) => setState((current) => A.chooseRoles(current, roles)),
    completeOnboarding: () => setState((current) => A.completeOnboarding(current)),
    setDisplayName: (name) => setState((current) => {
      const displayName = name.trim().slice(0, 60);
      if (!displayName) {
        const { displayName: _discarded, ...next } = current;
        return next;
      }
      return { ...current, displayName };
    }),
    setSideProfilePhoto: (uri) => setState((current) => ({ ...current, sideProfilePhotoUri: uri })),
    setProfilePhoto: (uri) => setState((current) => {
      const next = { ...current, profilePhotoUri: uri };
      if (!uri) delete next.profilePhotoUri;
      if (uri !== current.profilePhotoUri) delete next.profilePortrait;
      return next;
    }),
    setProfilePortrait: (portrait) => setState((current) => ({ ...current, profilePortrait: current.profilePhotoUri ? parsePortrait(portrait) : undefined })),
    syncApplication: (role, view, applicantToken) => setState((current) => A.applyServerApplication(current, role, view, applicantToken)),
    submitRoleSetup: (setup) => {
      const result = A.submitRoleSetup(state, setup);
      if (result.errors) return result.errors;
      setState(result.state);
      return undefined;
    },
  }), [applyMember, isHydrated, state, storageError]);

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const value = useContext(AccountContext);
  if (!value) throw new Error('useAccount must be used inside AccountProvider.');
  return value;
}
