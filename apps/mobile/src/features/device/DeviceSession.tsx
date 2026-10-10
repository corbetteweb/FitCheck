import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { View } from 'react-native';

import * as A from '@/features/account/account';
import { deleteAllPhotos } from '@/features/photos/photoStore';
import { clearDeviceSession } from '@/features/session/SessionContext';

import { accountAfterReset, DEVICE_STORAGE_KEYS, testAccount, type TestAccountId } from './deviceReset';

type DeviceSessionValue = {
  /**
   * Remove this device's account, outfits, photos and settings, then start again. Signs this
   * device out too, unless `keepSession` (used when a member signs in on a device that holds
   * someone else's content).
   */
  startOver: (options?: { testAccount?: TestAccountId; keepSession?: boolean }) => Promise<void>;
};

const DeviceSessionContext = createContext<DeviceSessionValue | null>(null);

/** Whether this build shows test tools (preview builds and development). */
export const testToolsEnabled = __DEV__ || process.env.EXPO_PUBLIC_TEST_TOOLS === '1';

/**
 * Wraps everything that saves to the device. Starting over unmounts it first, so nothing
 * saves the old state back while it is being cleared, then mounts it again to load afresh.
 */
export function DeviceSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(0);
  const [resetting, setResetting] = useState(false);

  const startOver = useCallback(async (options: { testAccount?: TestAccountId; keepSession?: boolean } = {}) => {
    setResetting(true);
    // Let the providers unmount before touching what they save.
    await new Promise((resolve) => setTimeout(resolve, 0));
    try {
      const previous = A.parseAccount(await AsyncStorage.getItem('@fitcheck/account'));
      await AsyncStorage.multiRemove([...DEVICE_STORAGE_KEYS]);
      await deleteAllPhotos().catch(() => undefined);
      if (!options.keepSession) await clearDeviceSession();
      const next = (options.testAccount && testToolsEnabled ? testAccount(options.testAccount) : undefined) ?? accountAfterReset(previous);
      if (next) await AsyncStorage.setItem('@fitcheck/account', A.serializeAccount(next));
    } finally {
      setSession((value) => value + 1);
      setResetting(false);
    }
  }, []);

  const value = useMemo(() => ({ startOver }), [startOver]);
  return (
    <DeviceSessionContext.Provider value={value}>
      {resetting ? <View style={{ flex: 1 }} accessibilityLabel="Starting over" /> : <View key={session} style={{ flex: 1 }}>{children}</View>}
    </DeviceSessionContext.Provider>
  );
}

export function useDeviceSession() {
  const value = useContext(DeviceSessionContext);
  if (!value) throw new Error('useDeviceSession must be used inside DeviceSessionProvider.');
  return value;
}
