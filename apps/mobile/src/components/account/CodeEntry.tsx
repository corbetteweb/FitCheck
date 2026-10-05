import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import type { Role } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';
import { confirmCode, resendCode } from '@/features/account/verificationService';
import { describeAppError, toAppError } from '@/features/errors/appError';

/** Enter the one-time code sent to a work email; announces outcomes to assistive tech. */
export function CodeEntry({ role, applicationId, applicantToken, workEmail }: { role: Role; applicationId: string; applicantToken: string; workEmail?: string }) {
  const { syncApplication } = useAccount();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'verify' | 'resend'>();
  const [message, setMessage] = useState<{ tone: 'error' | 'info'; text: string }>();

  const run = async (action: 'verify' | 'resend') => {
    if (busy) return;
    if (action === 'verify' && !/^\d{6}$/.test(code)) {
      setMessage({ tone: 'error', text: 'Enter the 6-digit code from the email.' });
      return;
    }
    setBusy(action);
    setMessage(undefined);
    try {
      const view = action === 'verify' ? await confirmCode(applicationId, applicantToken, code) : await resendCode(applicationId, applicantToken);
      syncApplication(role, view);
      setMessage({ tone: 'info', text: action === 'verify' ? 'Confirmed. Your role is verified.' : 'A new code is on its way.' });
      setCode('');
    } catch (caught) {
      const error = toAppError(caught);
      // A 423 means too many wrong codes: the server moved the application to manual review.
      if (error.status === 423) syncApplication(role, { id: applicationId, status: 'pending_review', method: 'manual', reason: error.message });
      setMessage({ tone: 'error', text: error.kind === 'validation' || error.status === 410 || error.status === 423 || error.status === 429 ? error.message : describeAppError(error, { action: action === 'verify' ? 'check your code' : 'send a new code' }).message });
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <View className="gap-3">
      <Text className="text-sm leading-5 text-foreground">Enter the 6-digit code we emailed{workEmail ? ` to ${workEmail}` : ''}.</Text>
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
        />
      </View>
      {message ? <Text accessibilityRole={message.tone === 'error' ? 'alert' : undefined} accessibilityLiveRegion="polite" className={`text-sm font-semibold ${message.tone === 'error' ? 'text-danger' : 'text-foreground'}`}>{message.text}</Text> : null}
      <View className="flex-row flex-wrap gap-2">
        <Pressable accessibilityRole="button" accessibilityLabel={busy === 'verify' ? 'Checking code' : 'Verify code'} accessibilityState={{ busy: busy === 'verify' }} className="min-h-11 justify-center rounded-full bg-primary px-5 py-3" onPress={() => void run('verify')}>
          <Text className="font-semibold text-primary-foreground">{busy === 'verify' ? 'Checking…' : 'Verify'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Send a new code" accessibilityState={{ busy: busy === 'resend' }} className="min-h-11 justify-center rounded-full border border-control-border bg-background px-5 py-3" onPress={() => void run('resend')}>
          <Text className="font-semibold text-foreground">Send a new code</Text>
        </Pressable>
      </View>
    </View>
  );
}
