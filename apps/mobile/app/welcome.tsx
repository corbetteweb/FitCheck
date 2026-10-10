import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { Pressable } from '@/components/Pressable';
import { ScreenShell } from '@/components/ScreenShell';
import { brand } from '@/config/brand';
import { useAccount } from '@/features/account/AccountContext';
import { testToolsEnabled } from '@/features/device/DeviceSession';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { useSession } from '@/features/session/SessionContext';

function Button({ label, onPress, primary, busy }: { label: string; onPress: () => void; primary?: boolean; busy?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy }}
      className={`min-h-11 items-center justify-center rounded-full px-5 py-4 ${primary ? 'bg-primary' : 'border border-control-border bg-surface'}`}
      onPress={onPress}
    >
      <Text className={`font-semibold ${primary ? 'text-primary-foreground' : 'text-foreground'}`}>{label}</Text>
    </Pressable>
  );
}

/** The launch screen (docs/accounts.md): sign in, create an account, or unlock this device. */
export default function WelcomeScreen() {
  const session = useSession();
  const account = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError>();

  if (session.status === 'loading') return <ScreenShell title="Getting things ready" description="Checking this device." />;
  if (!['signed_out', 'locked'].includes(session.status)) return <Redirect href="/" />;

  if (account.isSignupPaused) {
    // Deliberately neutral, as in onboarding: no age, threshold or retry hint is shown.
    return <ScreenShell eyebrow={brand.name} title="Sorry, you can't create an account right now" description={`Thanks for your interest in ${brand.name}.`} />;
  }

  if (session.status === 'locked') {
    const unlock = async () => {
      setBusy(true);
      setError(undefined);
      try {
        if ((await session.unlock()) === 'unlocked') router.replace('/');
      } catch (caught) {
        setError(toAppError(caught));
      } finally {
        setBusy(false);
      }
    };
    return (
      <ScreenShell eyebrow={brand.name} title="Welcome back" description={`Signed in on this device as ${session.savedEmail}.`}>
        <View className="gap-4">
          <Button primary busy={busy} label={busy ? 'Unlocking…' : 'Unlock with fingerprint, face or PIN'} onPress={() => void unlock()} />
          {error ? <ErrorNotice {...describeAppError(error, { action: 'unlock Wearence' })} onRetry={() => void unlock()} /> : null}
          <Button label="Use a different account" onPress={() => void session.switchAccount()} />
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell eyebrow={brand.name} title={`Welcome to ${brand.name}`} description={brand.tagline}>
      <View className="gap-4">
        {session.notice ? <Text accessibilityRole="alert" className="text-sm font-semibold text-foreground">{session.notice}</Text> : null}
        <Button primary label="Create account" onPress={() => router.push('/create-account')} />
        <Button label="Sign in" onPress={() => router.push('/sign-in')} />
        <Text className="text-sm leading-5 text-subtle">Under 13? You can join soon with a code from your parent or guardian.</Text>
        {testToolsEnabled ? (
          <View className="gap-2 rounded-card border border-dashed border-control-border bg-muted p-4">
            <Text className="text-sm text-foreground">Test builds only: use Wearence on this device without an account until the app restarts.</Text>
            <Button label="Continue without an account" onPress={() => { session.continueOnDeviceOnly(); router.replace('/'); }} />
          </View>
        ) : null}
      </View>
    </ScreenShell>
  );
}
