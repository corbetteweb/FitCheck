import { router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { AccountCodeStep } from '@/components/account/AccountCodeStep';
import { ErrorNotice } from '@/components/ErrorNotice';
import { RadioChoice } from '@/components/forms/FormControls';
import { Pressable } from '@/components/Pressable';
import { ScreenShell } from '@/components/ScreenShell';
import { brand } from '@/config/brand';
import { countryFromLocale, SIGNUP_COUNTRIES } from '@fitcheck/safety';
import { ageBand, parseBirthDate } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { normaliseEmail, normalisePhone, PASSWORD_MIN, type SignUpField, signUpProblems } from '@/features/session/session';
import { useSession } from '@/features/session/SessionContext';

const inputClass = 'min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-foreground';

function deviceLocale() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

function FieldProblem({ message }: { message?: string }) {
  return message ? <Text accessibilityRole="alert" className="text-sm font-semibold text-danger">{message}</Text> : null;
}

function DatePart({ label, hint, value, onChangeText, maxLength }: { label: string; hint: string; value: string; onChangeText: (value: string) => void; maxLength: number }) {
  return (
    <View className="flex-1 gap-2">
      <Text className="font-semibold text-foreground">{label} <Text className="font-normal text-subtle">({hint})</Text></Text>
      <TextInput accessibilityLabel={`Birth ${label.toLowerCase()}`} className={inputClass} keyboardType="number-pad" inputMode="numeric" maxLength={maxLength} value={value} onChangeText={(text) => onChangeText(text.replace(/[^0-9]/g, ''))} />
    </View>
  );
}

/**
 * Create an account (docs/accounts.md, phase 1). A device used before accounts existed fills
 * in what it already knows, and keeps its outfits. Under the minimum age, nothing is sent:
 * the same neutral stop as onboarding is shown.
 */
export default function CreateAccountScreen() {
  const account = useAccount();
  const session = useSession();
  const [known] = useState(() => account.birthDate?.split('-'));
  const [name, setName] = useState(account.displayName ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [day, setDay] = useState(known?.[2] ?? '');
  const [month, setMonth] = useState(known?.[1] ?? '');
  const [year, setYear] = useState(known?.[0] ?? '');
  const [country, setCountry] = useState<string | undefined>(() => account.countryCode ?? countryFromLocale(deviceLocale()));
  const [choosingCountry, setChoosingCountry] = useState(false);
  const [phone, setPhone] = useState('');
  const [problems, setProblems] = useState<Partial<Record<SignUpField, string>>>({});
  const [step, setStep] = useState<'form' | 'code'>('form');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError>();

  if (account.isSignupPaused) {
    return <ScreenShell eyebrow={brand.name} title="Sorry, you can't create an account right now" description={`Thanks for your interest in ${brand.name}.`} />;
  }

  if (step === 'code') {
    return (
      <ScreenShell title="Confirm your email" description="This keeps your account yours.">
        <AccountCodeStep email={normaliseEmail(email)} onBack={() => setStep('form')} />
      </ScreenShell>
    );
  }

  const submit = async () => {
    if (busy) return;
    const parsed = parseBirthDate(day, month, year);
    const birthDate = 'birthDate' in parsed ? parsed.birthDate : undefined;
    const found = signUpProblems({ email, password, birthDate, countryCode: country, phone, displayName: name });
    if ('error' in parsed) found.birthDate = parsed.error;
    setProblems(found);
    setError(undefined);
    if (Object.keys(found).length) return;
    // Under the minimum age: stop here and send nothing (the neutral screen shows next).
    if (ageBand(birthDate!, new Date(), country) === 'under_minimum') {
      account.setBirthDate(birthDate!, country);
      return;
    }
    setBusy(true);
    try {
      await session.createAccount({ email: normaliseEmail(email), password, birthDate: birthDate!, countryCode: country!, phone: normalisePhone(phone) || undefined, displayName: name.trim() || undefined });
      setPassword('');
      setStep('code');
    } catch (caught) {
      const failure = toAppError(caught);
      if (failure.code === 'weak_password') setProblems({ password: failure.message });
      else if (failure.code === 'invalid_email') setProblems({ email: failure.message });
      else if (failure.code === 'invalid_phone') setProblems({ phone: failure.message });
      else setError(failure);
    } finally {
      setBusy(false);
    }
  };
  const countryName = SIGNUP_COUNTRIES.find((item) => item.code === country)?.name;

  return (
    <ScreenShell title="Create your account" description={`Your account lets you sign in to ${brand.name} on your devices. Your outfits stay on your device.`}>
      <View className="gap-5">
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Name on your profile <Text className="font-normal text-subtle">(optional)</Text></Text>
          <TextInput accessibilityLabel="Name on your profile" className={inputClass} maxLength={60} autoComplete="name" value={name} onChangeText={setName} />
        </View>
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Email</Text>
          <TextInput accessibilityLabel="Email" className={inputClass} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" value={email} onChangeText={setEmail} />
          <FieldProblem message={problems.email} />
        </View>
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Password <Text className="font-normal text-subtle">(at least {PASSWORD_MIN} characters)</Text></Text>
          <TextInput accessibilityLabel="Password" className={inputClass} autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" secureTextEntry={!showPassword} maxLength={128} value={password} onChangeText={setPassword} />
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: showPassword }} className="min-h-11 justify-center self-start" onPress={() => setShowPassword((value) => !value)}>
            <Text className="text-sm font-semibold text-foreground underline">{showPassword ? 'Hide password' : 'Show password'}</Text>
          </Pressable>
          <FieldProblem message={problems.password} />
        </View>
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Date of birth</Text>
          <Text className="text-sm leading-5 text-subtle">Sets the right protections for your age. Never shown on your profile.</Text>
          <View className="flex-row gap-3">
            <DatePart label="Day" hint="DD" value={day} onChangeText={setDay} maxLength={2} />
            <DatePart label="Month" hint="MM" value={month} onChangeText={setMonth} maxLength={2} />
            <DatePart label="Year" hint="YYYY" value={year} onChangeText={setYear} maxLength={4} />
          </View>
          <FieldProblem message={problems.birthDate} />
        </View>
        {country && !choosingCountry ? (
          <View className="gap-2">
            <Text className="font-semibold text-foreground">Where do you live?</Text>
            <View className="flex-row flex-wrap items-center gap-3">
              <Text className="text-base text-foreground">{countryName}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Change where you live, currently ${countryName}`} className="min-h-11 justify-center rounded-full border border-control-border bg-surface px-4 py-2" onPress={() => setChoosingCountry(true)}>
                <Text className="text-sm font-semibold text-foreground">Change</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View className="gap-2">
            <RadioChoice label="Where do you live?" options={SIGNUP_COUNTRIES.map((item) => ({ value: item.code, label: item.name }))} value={country ?? ''} onChange={(code) => { setCountry(code); setChoosingCountry(false); }} />
            <FieldProblem message={problems.countryCode} />
          </View>
        )}
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Mobile phone <Text className="font-normal text-subtle">(optional, with country code)</Text></Text>
          <Text className="text-sm leading-5 text-subtle">Used with your email to reset your password. Never shown to anyone.</Text>
          <TextInput accessibilityLabel="Mobile phone" className={inputClass} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" value={phone} onChangeText={setPhone} />
          <FieldProblem message={problems.phone} />
        </View>
        {error ? <ErrorNotice {...describeAppError(error, { action: 'create your account' })} onRetry={() => void submit()} /> : null}
        <Pressable accessibilityRole="button" accessibilityState={{ busy }} className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={() => void submit()}>
          <Text className="font-semibold text-primary-foreground">{busy ? 'Creating…' : 'Create account'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}>
          <Text className="font-semibold text-foreground">Back</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
