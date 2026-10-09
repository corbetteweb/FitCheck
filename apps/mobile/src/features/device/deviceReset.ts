import * as A from '../account/account.ts';

/** Everything Wearence saves on a device (AsyncStorage keys). Photos are files, kept separately. */
export const DEVICE_STORAGE_KEYS = [
  '@fitcheck/account',
  '@fitcheck/portfolio-state',
  '@fitcheck/social-state',
  '@fitcheck/preferences',
  '@fitcheck/reports',
  '@fitcheck/enforcement',
  '@fitcheck/care-area',
] as const;

/**
 * The account to keep after starting over. Nothing is kept, except an age-gate pause still in
 * force (after an under-minimum answer), so starting over is never a way round it.
 */
export function accountAfterReset(previous: A.AccountState | undefined, now = new Date()): A.AccountState | undefined {
  if (!previous || !A.isSignupPaused(previous, now)) return undefined;
  return { ...A.newAccount(now), signupPausedUntil: previous.signupPausedUntil };
}

export type TestAccountId = 'new' | 'adult' | 'teen' | 'stylist';

/** Preset accounts for preview builds (docs/testing.md). Ages are relative to today. */
export const TEST_ACCOUNTS: { id: TestAccountId; label: string; description: string }[] = [
  { id: 'new', label: 'New member', description: 'No account: starts at onboarding.' },
  { id: 'adult', label: 'Adult member', description: '35, onboarding done, enthusiast.' },
  { id: 'teen', label: 'Teen member', description: '16, onboarding done, teen safety defaults.' },
  { id: 'stylist', label: 'Stylist applicant', description: '35, stylist role added: finish its setup and apply, then approve it on atinuda.io.' },
];

const yearsAgo = (years: number, now: Date) => {
  const date = new Date(now.getTime());
  date.setUTCFullYear(date.getUTCFullYear() - years);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
};

export function testAccount(id: TestAccountId, now = new Date()): A.AccountState | undefined {
  if (id === 'new') return undefined;
  const age = id === 'teen' ? 16 : 35;
  let state = A.setBirthDate(A.newAccount(now), yearsAgo(age, now), now, 'US');
  state = { ...state, displayName: { adult: 'Test Adult', teen: 'Test Teen', stylist: 'Test Stylist' }[id] };
  // The stylist role is added but not set up: the tester fills in the real setup form and applies.
  if (id === 'stylist') state = A.chooseRoles(state, ['enthusiast', 'stylist'], now);
  return A.completeOnboarding(state, now);
}
