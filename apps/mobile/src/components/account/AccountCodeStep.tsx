import { router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { Pressable } from '@/components/Pressable';
import { useAccount } from '@/features/account/AccountContext';
import { useDeviceSession } from '@/features/device/DeviceSession';
import { describeAppError, toAppError } from '@/features/errors/appError';
import { belongsToSomeoneElse } from '@/features/session/session';
import { useSession } from '@/features/session/SessionContext';

/** Server messages that are safe and useful to show as they are. */
function messageFor(caught: unknown, action: string) {
  const error = toAppError(caught);
  return error.kind === 'validation' || error.status === 429 || error.status === 410 ? error.message : describeAppError(error, { action }).message;
}

/**
 * The emailed 6-digit code, for a new account or a sign-in on a new device. Once confirmed,
 * the device's content becomes the member's; if it belongs to someone else's account, the
 * member chooses to remove it or to stop.
 */
export function AccountCodeStep({ email, onBack }: { email: string; onBack: () => void }) {
  const session = useSession();
  const account = useAccount();
  const { startOver } = useDeviceSession();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'confirm' | 'resend' | 'remove'>();
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string }>();
  const [someoneElse, setSomeoneElse] = useState(false);

  const finish = (onboarded: boolean) => router.replace(onboarded ? '/' : '/onboarding');

  const confirm = async () => {
    if (busy) return;
    if (!/^\d{6}$/.test(code)) {
      setMessage({ tone: 'error', text: 'Enter the 6-digit code from the email.' });
      return;
    }
    setBusy('confirm');
    setMessage(undefined);
    try {
      const member = await session.confirmCode(email, code);
      if (belongsToSomeoneElse(account, member.id)) setSomeoneElse(true);
      else finish(Boolean(account.onboardingCompletedAt));
    } catch (caught) {
      setMessage({ tone: 'error', text: messageFor(caught, 'check your code') });
    } finally {
      setBusy(undefined);
    }
  };

  const resend = async () => {
    if (busy) return;
    setBusy('resend');
    setMessage(undefined);
    try {
      await session.resendCode(email);
      setMessage({ tone: 'info', text: 'A new code is on its way.' });
    } catch (caught) {
      setMessage({ tone: 'error', text: messageFor(caught, 'send a new code') });
    } finally {
      setBusy(undefined);
    }
  };

  if (someoneElse) {
    return (
      <View accessibilityRole="alert" className="gap-3 rounded-card border border-danger bg-surface p-4">
        <Text className="font-semibold text-foreground">This device has another account's outfits</Text>
        <Text className="text-sm leading-5 text-foreground">Outfits, photos and settings saved here belong to a different Wearence account. To continue as {email}, they are removed from this device. That account itself is not affected.</Text>
        <View className="flex-row flex-wrap gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: Boolean(busy) }}
            disabled={Boolean(busy)}
            className="min-h-11 items-center justify-center rounded-full border-2 border-danger bg-background px-5 py-3"
            onPress={async () => {
              setBusy('remove');
              await startOver({ keepSession: true });
              router.replace('/onboarding');
            }}
          >
            <Text className="font-semibold text-danger">{busy === 'remove' ? 'Removing…' : 'Remove and continue'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={Boolean(busy)} className="min-h-11 items-center justify-center rounded-full border border-control-border bg-background px-5 py-3" onPress={() => void session.signOut().then(() => router.replace('/welcome'))}>
            <Text className="font-semibold text-foreground">Cancel and sign out</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="gap-4">
      <Text className="text-base leading-6 text-foreground">We emailed a 6-digit code to {email}. It expires in 15 minutes.</Text>
      <View className="gap-2">
        <Text className="font-semibold text-foreground">6-digit code</Text>
        <TextInput
          accessibilityLabel="6-digit code"
          className="min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-lg tracking-widest text-foreground"
          keyboardType="number-pad"
          inputMode="numeric"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={6}
          value={code}
          onChangeText={(value) => setCode(value.replace(/\D/g, ''))}
          onSubmitEditing={() => void confirm()}
        />
      </View>
      {message ? <Text accessibilityRole={message.tone === 'error' ? 'alert' : undefined} accessibilityLiveRegion="polite" className={`text-sm font-semibold ${message.tone === 'error' ? 'text-danger' : 'text-foreground'}`}>{message.text}</Text> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ busy: busy === 'confirm' }} className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={() => void confirm()}>
        <Text className="font-semibold text-primary-foreground">{busy === 'confirm' ? 'Checking…' : 'Continue'}</Text>
      </Pressable>
      <View className="flex-row flex-wrap gap-3">
        <Pressable accessibilityRole="button" accessibilityState={{ busy: busy === 'resend' }} className="min-h-11 items-center justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => void resend()}>
          <Text className="font-semibold text-foreground">Send a new code</Text>
        </Pressable>
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={onBack}>
          <Text className="font-semibold text-foreground">Back</Text>
        </Pressable>
      </View>
      <Text className="text-xs leading-5 text-subtle">No email? Check spam or junk, then send a new code.</Text>
    </View>
  );
}
