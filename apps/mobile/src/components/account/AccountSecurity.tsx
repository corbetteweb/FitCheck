import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Text, TextInput, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { Pressable } from '@/components/Pressable';
import { useDeviceSession } from '@/features/device/DeviceSession';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { useSession } from '@/features/session/SessionContext';

const outline = 'min-h-11 items-center justify-center rounded-full border border-control-border bg-background px-5 py-3';
const danger = 'min-h-11 items-center justify-center rounded-full border border-danger bg-background px-5 py-3';

function when(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

/**
 * The member's Wearence account (docs/accounts.md): email, devices signed in, signing out
 * here or everywhere, and deleting the account from the server.
 */
export function AccountSecurity() {
  const session = useSession();
  const { startOver } = useDeviceSession();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<{ error: AppError; action: string }>();
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const { member, reloadMember, status } = session;

  useEffect(() => {
    if (status === 'signed_in') void reloadMember().catch(() => undefined);
    // Refresh the device list once when the screen opens.
  }, []);

  if (status === 'device_only') return <Text className="text-sm leading-5 text-subtle">Not signed in (test build). Restart the app to sign in or create an account.</Text>;
  if (status !== 'signed_in' || !member) return null;

  const run = async (key: string, action: string, task: () => Promise<void>) => {
    setBusy(key);
    setError(undefined);
    try {
      await task();
    } catch (caught) {
      setError({ error: toAppError(caught), action });
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <View className="gap-3">
      <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Your account</Text>
      <View className="gap-1 rounded-card border border-border bg-surface p-4">
        <Text className="font-semibold text-foreground">{member.email}</Text>
        {member.phone ? <Text className="text-sm text-subtle">Phone {member.phone} (not yet confirmed)</Text> : <Text className="text-sm text-subtle">No phone number. You will need one to reset your password.</Text>}
        <Text className="text-sm text-subtle">{Platform.OS === 'web' ? 'In a browser you sign in each visit; nothing is kept after you close it.' : session.protectedOnDevice ? 'This device opens with your fingerprint, face or PIN.' : 'Set a screen lock (fingerprint, face or PIN) on this device to stay signed in between visits.'}</Text>
      </View>

      {member.ageBand === 'adult' ? (
        <View className="gap-2 rounded-card border border-border bg-surface p-4">
          <Text className="font-semibold text-foreground">Help improve Wearence</Text>
          <Text className="text-sm leading-5 text-subtle">
            {member.analyticsOptIn
              ? 'Anonymous product-flow events can be shared with Atinuda Intelligence. Photos, names, email, messages, precise location and child data are never included.'
              : 'Off by default. If you turn this on, Wearence can share privacy-safe product-flow events with Atinuda Intelligence to improve the experience.'}
          </Text>
          <Pressable
            accessibilityRole="switch"
            accessibilityState={{ checked: member.analyticsOptIn, disabled: Boolean(busy) }}
            accessibilityLabel="Share privacy-safe product analytics"
            disabled={Boolean(busy)}
            className={outline + ' self-start'}
            onPress={() => void run('analytics', 'update product analytics preference', async () => { await session.updateMember({ analyticsOptIn: !member.analyticsOptIn }); })}
          >
            <Text className="font-semibold text-foreground">{busy === 'analytics' ? 'Saving…' : member.analyticsOptIn ? 'Product analytics: On' : 'Product analytics: Off'}</Text>
          </Pressable>
        </View>
      ) : null}

      <Text className="font-semibold text-foreground">Signed in on</Text>
      {member.devices.map((device) => (
        <View key={device.id} className="flex-row flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4">
          <View className="flex-1 gap-1">
            <Text className="font-semibold text-foreground">{device.name}{device.current ? ' (this device)' : ''}</Text>
            <Text className="text-xs text-subtle">Signed in {when(device.createdAt)} · last used {when(device.lastUsedAt)}</Text>
          </View>
          {device.current ? null : (
            <Pressable accessibilityRole="button" accessibilityLabel={`Sign out ${device.name}`} disabled={Boolean(busy)} className={outline} onPress={() => void run(device.id, 'sign out that device', () => session.signOutDevice(device.id))}>
              <Text className="font-semibold text-foreground">{busy === device.id ? 'Signing out…' : 'Sign out'}</Text>
            </Pressable>
          )}
        </View>
      ))}

      {error ? <ErrorNotice {...(error.error.kind === 'permission' || error.error.kind === 'validation' ? { label: 'Not done', title: 'Could not finish', message: error.error.message } : describeAppError(error.error, { action: error.action }))} /> : null}

      <View className="flex-row flex-wrap gap-3">
        <Pressable accessibilityRole="button" disabled={Boolean(busy)} className={outline} onPress={() => void run('out', 'sign out', async () => { await session.signOut(); router.replace('/welcome'); })}>
          <Text className="font-semibold text-foreground">{busy === 'out' ? 'Signing out…' : 'Sign out'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={Boolean(busy)} className={outline} onPress={() => void run('everywhere', 'sign out everywhere', async () => { await session.signOutEverywhere(); router.replace('/welcome'); })}>
          <Text className="font-semibold text-foreground">{busy === 'everywhere' ? 'Signing out…' : 'Sign out everywhere'}</Text>
        </Pressable>
      </View>
      <Text className="text-xs leading-5 text-subtle">Signing out keeps your outfits on this device. To remove them, use Start over below.</Text>

      {deleting ? (
        <View accessibilityRole="alert" className="gap-3 rounded-card border border-danger bg-surface p-4">
          <Text className="font-semibold text-foreground">Delete your Wearence account?</Text>
          <Text className="text-sm leading-5 text-foreground">You are signed out everywhere now, and your account is erased from our servers after 30 days. Contact support@atinuda.io before then to keep it. Your outfits and photos are also removed from this device; copies in your own cloud storage are yours to delete.</Text>
          <View className="gap-2">
            <Text className="font-semibold text-foreground">Your password</Text>
            <TextInput accessibilityLabel="Your password" secureTextEntry autoCapitalize="none" autoComplete="current-password" className="min-h-11 rounded-2xl border border-control-border bg-background px-4 py-3 text-foreground" value={password} onChangeText={setPassword} />
          </View>
          <View className="flex-row flex-wrap gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !password || Boolean(busy) }}
              disabled={!password || Boolean(busy)}
              className="min-h-11 items-center justify-center rounded-full border-2 border-danger bg-background px-5 py-3"
              onPress={() => void run('delete', 'delete your account', async () => {
                await session.deleteAccount(password);
                await startOver();
                router.replace('/welcome');
              })}
            >
              <Text className="font-semibold text-danger">{busy === 'delete' ? 'Deleting…' : 'Delete my account'}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={Boolean(busy)} className={outline} onPress={() => { setDeleting(false); setPassword(''); }}>
              <Text className="font-semibold text-foreground">Cancel</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Pressable accessibilityRole="button" className={`${danger} self-start`} onPress={() => setDeleting(true)}>
          <Text className="font-semibold text-danger">Delete my account</Text>
        </Pressable>
      )}
    </View>
  );
}
