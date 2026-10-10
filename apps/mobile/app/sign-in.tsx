import { router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { AccountCodeStep } from '@/components/account/AccountCodeStep';
import { ErrorNotice } from '@/components/ErrorNotice';
import { Pressable } from '@/components/Pressable';
import { ScreenShell } from '@/components/ScreenShell';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { normaliseEmail } from '@/features/session/session';
import { useSession } from '@/features/session/SessionContext';

const inputClass = 'min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-foreground';

/** Sign in on a new device: email and password, then a code sent to the email address. */
export default function SignInScreen() {
  const session = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState<'credentials' | 'code'>('credentials');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError>();

  if (step === 'code') {
    return (
      <ScreenShell title="Check your email" description="One more step to sign in on this device.">
        <AccountCodeStep email={normaliseEmail(email)} onBack={() => setStep('credentials')} />
      </ScreenShell>
    );
  }

  const submit = async () => {
    if (busy) return;
    if (!normaliseEmail(email) || !password) {
      setError(toAppError(new Error('Enter your email and password.'), { fallback: 'validation' }));
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await session.startSignIn(normaliseEmail(email), password);
      setPassword('');
      setStep('code');
    } catch (caught) {
      setError(toAppError(caught));
    } finally {
      setBusy(false);
    }
  };
  // Wrong details and lockouts come back with a clear message; show it as it is.
  const shown = error && (error.kind === 'validation' || error.kind === 'permission' || error.status === 429 || error.status === 410)
    ? { label: 'Not signed in', title: 'Could not sign in', message: error.message }
    : error ? describeAppError(error, { action: 'sign you in' }) : undefined;

  return (
    <ScreenShell title="Sign in" description="Use the email and password for your Wearence account. We then email you a code to confirm it is you.">
      <View className="gap-5">
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Email</Text>
          <TextInput accessibilityLabel="Email" className={inputClass} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" value={email} onChangeText={setEmail} />
        </View>
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Password</Text>
          <TextInput accessibilityLabel="Password" className={inputClass} autoCapitalize="none" autoComplete="current-password" textContentType="password" secureTextEntry={!showPassword} value={password} onChangeText={setPassword} onSubmitEditing={() => void submit()} />
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: showPassword }} className="min-h-11 justify-center self-start" onPress={() => setShowPassword((value) => !value)}>
            <Text className="text-sm font-semibold text-foreground underline">{showPassword ? 'Hide password' : 'Show password'}</Text>
          </Pressable>
        </View>
        {shown ? <ErrorNotice {...shown} /> : null}
        <Pressable accessibilityRole="button" accessibilityState={{ busy }} className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={() => void submit()}>
          <Text className="font-semibold text-primary-foreground">{busy ? 'Checking…' : 'Continue'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}>
          <Text className="font-semibold text-foreground">Back</Text>
        </Pressable>
        <Text className="text-xs leading-5 text-subtle">Forgotten your password? Resetting it needs your email and phone, and is coming soon. Until then, contact support@atinuda.io.</Text>
      </View>
    </ScreenShell>
  );
}
