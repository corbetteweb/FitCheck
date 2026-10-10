import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

/**
 * Device unlock (docs/accounts.md): the session's refresh token is kept in the phone's secure
 * storage (iOS Keychain, Android Keystore), for this device only, and Wearence asks for the
 * fingerprint, face or device PIN before using it. Devices without a screen lock keep the
 * session only while the app is open.
 */
const TOKEN_KEY = 'wearence.refresh-token';
/** Not secret: lets the launch screen offer "Unlock" without opening secure storage. */
export const SAVED_SESSION_KEY = '@fitcheck/saved-session';

export type SavedSession = { email: string };

const STORE_OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

/** Whether this device has a fingerprint, face or PIN that can protect the session. */
export async function canProtectSession() {
  try {
    if (!(await SecureStore.isAvailableAsync())) return false;
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    return level !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

export async function savedSession(): Promise<SavedSession | undefined> {
  try {
    const saved = await AsyncStorage.getItem(SAVED_SESSION_KEY);
    const parsed = saved ? (JSON.parse(saved) as Partial<SavedSession>) : undefined;
    return typeof parsed?.email === 'string' ? { email: parsed.email } : undefined;
  } catch {
    return undefined;
  }
}

/** Keep the refresh token for next time. Returns false when the device cannot protect it. */
export async function saveSession(refreshToken: string, email: string) {
  if (!(await canProtectSession())) return false;
  await SecureStore.setItemAsync(TOKEN_KEY, refreshToken, STORE_OPTIONS);
  await AsyncStorage.setItem(SAVED_SESSION_KEY, JSON.stringify({ email }));
  return true;
}

/** Replace the saved token after it was rotated, if one is being kept. */
export async function replaceSavedToken(refreshToken: string) {
  if (await savedSession()) await SecureStore.setItemAsync(TOKEN_KEY, refreshToken, STORE_OPTIONS);
}

export type UnlockResult = { token: string } | { cancelled: true } | { missing: true };

/** Ask for fingerprint, face or PIN, then read the saved token. */
export async function unlockSavedSession(prompt: string): Promise<UnlockResult> {
  const check = await LocalAuthentication.authenticateAsync({ promptMessage: prompt, cancelLabel: 'Cancel', disableDeviceFallback: false });
  if (!check.success) return { cancelled: true };
  const token = await SecureStore.getItemAsync(TOKEN_KEY, STORE_OPTIONS);
  return token ? { token } : { missing: true };
}

export async function forgetSavedSession() {
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY, STORE_OPTIONS).catch(() => undefined),
    AsyncStorage.removeItem(SAVED_SESSION_KEY).catch(() => undefined),
  ]);
}
