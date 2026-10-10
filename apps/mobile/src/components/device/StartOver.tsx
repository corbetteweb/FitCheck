import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Pressable } from '@/components/Pressable';
import { testToolsEnabled, useDeviceSession } from '@/features/device/DeviceSession';
import { TEST_ACCOUNTS, type TestAccountId } from '@/features/device/deviceReset';

/**
 * Start over on this device, and in preview builds, switch to a preset test account
 * (docs/testing.md). Accounts live only on the device for now, so this is how to try
 * Wearence as someone else.
 */
export function StartOver() {
  const { startOver } = useDeviceSession();
  const [confirming, setConfirming] = useState<TestAccountId | 'fresh'>();
  const [busy, setBusy] = useState(false);

  const run = async (choice: TestAccountId | 'fresh') => {
    setBusy(true);
    await startOver(choice === 'fresh' ? {} : { testAccount: choice });
    router.replace('/');
  };
  const chosen = TEST_ACCOUNTS.find((item) => item.id === confirming);

  return (
    <View className="gap-3">
      <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">This device</Text>
      <Text className="text-sm leading-5 text-subtle">Your outfits, photos and settings are kept on this device. Starting over removes them all from it, signs this device out and takes you back to the start. Your Wearence account and applications you sent for verification are not affected.</Text>
      {testToolsEnabled ? (
        <View className="gap-2 rounded-card border border-dashed border-control-border bg-muted p-4">
          <Text className="font-semibold text-foreground">Test accounts (preview builds only)</Text>
          {TEST_ACCOUNTS.map((account) => (
            <Pressable key={account.id} accessibilityRole="button" accessibilityLabel={`Switch to test account: ${account.label}. ${account.description}`} className="min-h-11 justify-center rounded-2xl border border-control-border bg-background px-4 py-2" onPress={() => setConfirming(account.id)}>
              <Text className="font-semibold text-foreground">{account.label}</Text>
              <Text className="text-xs text-subtle">{account.description}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {confirming ? (
        <View accessibilityRole="alert" className="gap-3 rounded-card border border-danger bg-surface p-4">
          <Text className="font-semibold text-foreground">{chosen ? `Switch to "${chosen.label}"?` : 'Start over on this device?'}</Text>
          <Text className="text-sm leading-5 text-foreground">Everything Wearence saved on this device is removed, including outfits and photos. This cannot be undone.</Text>
          <View className="flex-row flex-wrap gap-3">
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} className="min-h-11 items-center justify-center rounded-full border-2 border-danger bg-background px-5 py-3" onPress={() => void run(confirming)}>
              <Text className="font-semibold text-danger">{busy ? 'Removing…' : chosen ? 'Remove and switch' : 'Remove and start over'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={busy} className="min-h-11 items-center justify-center rounded-full border border-control-border bg-background px-5 py-3" onPress={() => setConfirming(undefined)}>
              <Text className="font-semibold text-foreground">Cancel</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center self-start rounded-full border border-danger bg-background px-5 py-3" onPress={() => setConfirming('fresh')}>
          <Text className="font-semibold text-danger">Start over on this device</Text>
        </Pressable>
      )}
    </View>
  );
}
