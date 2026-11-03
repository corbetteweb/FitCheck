import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { InterestsPicker } from '@/components/onboarding/InterestsPicker';
import { RolePicker } from '@/components/onboarding/RolePicker';
import { ScreenShell } from '@/components/ScreenShell';
import { SuggestedCreatorCard } from '@/components/social/SuggestedCreatorCard';
import { brand } from '@/config/brand';
import { countryFromLocale, SIGNUP_COUNTRIES } from '@fitcheck/safety';

import { RadioChoice } from '@/components/forms/FormControls';
import { allowedRoles, needsSetup, parseBirthDate, type Role, ROLE_INFO, ROLE_STATUS_LABELS } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';
import { useSession } from '@/features/session/SessionContext';
import type { StyleTag } from '@/features/feed/styleTags';
import { usePreferences } from '@/features/preferences/PreferencesContext';
import { useEnforcement } from '@/features/safety/EnforcementContext';
import { creators } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';
import { rankSuggestions } from '@/features/social/suggestions';

type Step = 'welcome' | 'birth' | 'roles' | 'setup' | 'interests' | 'follow';
const STEPS: Step[] = ['welcome', 'birth', 'roles', 'setup', 'interests', 'follow'];

function PrimaryButton({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={onPress}>
      <Text className="font-semibold text-primary-foreground">{label}</Text>
    </Pressable>
  );
}

function SecondaryButton({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} className="min-h-11 items-center justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={onPress}>
      <Text className="font-semibold text-foreground">{label}</Text>
    </Pressable>
  );
}

// The format hint is part of the visible label (not a placeholder), so it stays readable while typing.
function DateField({ label, hint, value, onChangeText, maxLength }: { label: string; hint: string; value: string; onChangeText: (value: string) => void; maxLength: number }) {
  return (
    <View className="flex-1 gap-2">
      <Text className="font-semibold text-foreground">{label} <Text className="font-normal text-subtle">({hint})</Text></Text>
      <TextInput
        accessibilityLabel={label}
        className="min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-foreground"
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={maxLength}
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/[^0-9]/g, ''))}
      />
    </View>
  );
}

/** The device's locale, used only to suggest the country; the member confirms it. */
function deviceLocale() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

export default function OnboardingScreen() {
  const account = useAccount();
  // A signed-in member gave their date of birth when creating the account; the account decides it.
  const signedIn = useSession().status === 'signed_in';
  const { styleInterests, setStyleInterests, dismissInterestsPrompt, isHydrated: preferencesHydrated } = usePreferences();
  const { statusFor, isBlocked } = useSocial();
  const { isUnavailable } = useEnforcement();

  // Answers live here, so moving Back and forward never loses them.
  const [chosenStep, setStep] = useState<Step>('welcome');
  const skipBirth = signedIn && Boolean(account.birthDate);
  const step: Step = skipBirth && (chosenStep === 'welcome' || chosenStep === 'birth') ? 'roles' : chosenStep;
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [dateError, setDateError] = useState<string>();
  const [country, setCountry] = useState<string | undefined>(() => account.countryCode ?? countryFromLocale(deviceLocale()));
  const [choosingCountry, setChoosingCountry] = useState(false);
  const [roles, setRoles] = useState<Role[]>(() => account.roles.map((membership) => membership.role));
  const [interests, setInterests] = useState<StyleTag[]>(styleInterests);

  useEffect(() => {
    if (preferencesHydrated) setInterests(styleInterests);
    // Seed once from saved interests (existing members); later edits stay local until Continue.
  }, [preferencesHydrated]);

  if (!account.isHydrated) return <ScreenShell title="Getting things ready" description="Loading your account on this device." />;

  if (account.isSignupPaused) {
    // Deliberately neutral: no age, threshold or retry hint is shown.
    return (
      <ScreenShell eyebrow={brand.name} title="Sorry, you can't create an account right now" description={`Thanks for your interest in ${brand.name}.`} />
    );
  }

  const band = account.ageBand;
  const gatedRoles = account.roles.filter((membership) => ROLE_INFO[membership.role].requiresVerification);
  // Teens see the role step too (stylist and maker, with a parent's approval); the setup
  // step only appears when a role needs it.
  const visibleSteps = STEPS.filter((item) => !(item === 'setup' && !gatedRoles.length && step !== 'setup') && !(skipBirth && (item === 'welcome' || item === 'birth')));
  const index = visibleSteps.indexOf(step);
  const eyebrow = `Step ${index + 1} of ${visibleSteps.length}`;
  const next = () => setStep(visibleSteps[Math.min(index + 1, visibleSteps.length - 1)]);
  const back = () => setStep(visibleSteps[Math.max(index - 1, 0)]);
  const finish = () => {
    account.completeOnboarding();
    router.replace('/');
  };

  if (step === 'welcome') {
    return (
      <ScreenShell eyebrow={eyebrow} title={`Welcome to ${brand.name}`} description={`${brand.tagline} A few quick questions set up your account. Only your date of birth is required; everything else can be skipped or changed later.`}>
        <PrimaryButton label="Get started" onPress={next} />
      </ScreenShell>
    );
  }

  if (step === 'birth') {
    const submit = () => {
      const result = parseBirthDate(day, month, year);
      if ('error' in result) {
        setDateError(result.error);
        return;
      }
      if (!country) {
        setDateError('Choose where you live.');
        return;
      }
      setDateError(undefined);
      const nextBand = account.setBirthDate(result.birthDate, country);
      if (nextBand === 'under_minimum') return; // The paused screen renders on the next pass.
      setRoles((current) => current.filter((role) => allowedRoles(nextBand).includes(role)));
      setStep('roles');
    };
    return (
      <ScreenShell eyebrow={eyebrow} title="When were you born?" description="We use these to set up the right account settings for you. Neither is shown on your profile.">
        <View className="gap-5">
          <View className="flex-row gap-3">
            <DateField label="Day" hint="DD" value={day} onChangeText={setDay} maxLength={2} />
            <DateField label="Month" hint="MM" value={month} onChangeText={setMonth} maxLength={2} />
            <DateField label="Year" hint="YYYY" value={year} onChangeText={setYear} maxLength={4} />
          </View>
          {country && !choosingCountry ? (
            <View className="gap-2">
              <Text className="font-semibold text-foreground">Where do you live?</Text>
              <View className="flex-row flex-wrap items-center gap-3">
                <Text className="text-base text-foreground">{SIGNUP_COUNTRIES.find((item) => item.code === country)?.name}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Change where you live, currently ${SIGNUP_COUNTRIES.find((item) => item.code === country)?.name}`} className="min-h-11 justify-center rounded-full border border-control-border bg-surface px-4 py-2" onPress={() => setChoosingCountry(true)}>
                  <Text className="text-sm font-semibold text-foreground">Change</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <RadioChoice label="Where do you live?" options={SIGNUP_COUNTRIES.map((item) => ({ value: item.code, label: item.name }))} value={country ?? ''} onChange={(code) => { setCountry(code); setChoosingCountry(false); }} />
          )}
          {dateError ? <Text accessibilityRole="alert" className="text-sm font-semibold text-danger">{dateError}</Text> : null}
          <PrimaryButton label="Continue" onPress={submit} />
          <SecondaryButton label="Back" onPress={back} />
        </View>
      </ScreenShell>
    );
  }

  if (step === 'roles') {
    return (
      <ScreenShell eyebrow={eyebrow} title="How do you take part?" description={band === 'teen'
        ? 'Choose any that apply. Everyone is a style enthusiast. Stylist and maker roles need a parent or guardian to approve them before our team reviews them; you can finish their setup from Profile.'
        : 'Choose any that apply. Everyone is a style enthusiast. Professional and business roles show as pending until they are verified; you can finish their setup from Profile.'}>
        <View className="gap-5">
          <RolePicker selected={roles} allowed={allowedRoles(band ?? 'teen')} onChange={setRoles} />
          <PrimaryButton label="Continue" onPress={() => { account.chooseRoles(roles); setStep(roles.some((role) => ROLE_INFO[role].requiresVerification) ? 'setup' : 'interests'); }} />
          <SecondaryButton label="Back" onPress={back} />
        </View>
      </ScreenShell>
    );
  }

  if (step === 'setup') {
    return (
      <ScreenShell eyebrow={eyebrow} title="Set up your roles" description="A few details let us verify each role. You can do this now or later from Profile; tools and badges switch on once a role is verified.">
        <View className="gap-5">
          <View className="gap-3">
            {gatedRoles.map((membership) => (
              <View key={membership.role} className="flex-row flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4">
                <View className="flex-1 gap-1">
                  <Text className="font-semibold text-foreground">{ROLE_INFO[membership.role].label}</Text>
                  <Text className="text-sm text-subtle">{needsSetup(membership) ? 'Not set up yet' : `✓ Submitted · ${ROLE_STATUS_LABELS[membership.status]}`}</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${needsSetup(membership) ? 'Set up' : 'Edit'} ${ROLE_INFO[membership.role].label}`}
                  className="min-h-11 justify-center rounded-full border border-control-border bg-background px-4 py-2"
                  onPress={() => router.push({ pathname: '/role-setup/[role]', params: { role: membership.role } })}
                >
                  <Text className="text-sm font-semibold text-foreground">{needsSetup(membership) ? 'Set up' : 'Edit'}</Text>
                </Pressable>
              </View>
            ))}
          </View>
          <PrimaryButton label="Continue" onPress={next} />
          <SecondaryButton label="Back" onPress={back} />
        </View>
      </ScreenShell>
    );
  }

  if (step === 'interests') {
    return (
      <ScreenShell eyebrow={eyebrow} title="What styles do you like?" description="Home and Discover will show more of these first. You will still see other styles now and then.">
        <View className="gap-5">
          <InterestsPicker selected={interests} onChange={setInterests} />
          <PrimaryButton label="Continue" onPress={() => { setStyleInterests(interests); next(); }} />
          <SecondaryButton label="Skip for now" accessibilityLabel="Skip choosing styles" onPress={() => { dismissInterestsPrompt(); next(); }} />
          <SecondaryButton label="Back" onPress={back} />
        </View>
      </ScreenShell>
    );
  }

  const suggestions = rankSuggestions(creators.filter((creator) => !isBlocked(creator.id) && !isUnavailable(creator.id)), interests);
  return (
    <ScreenShell eyebrow={eyebrow} title="People to follow" description={`You already follow ${brand.name} Editorial for trends, care know-how and maker stories. Follow anyone else whose style you like.`}>
      <View className="gap-5">
        <View className="gap-3">{suggestions.map((creator) => <SuggestedCreatorCard key={creator.id} creator={creator} interests={interests} />)}</View>
        <Text className="text-sm text-subtle">{suggestions.filter((creator) => statusFor(creator.id) === 'active').length} followed.</Text>
        <PrimaryButton label="Finish" accessibilityLabel="Finish setting up" onPress={finish} />
        <SecondaryButton label="Back" onPress={back} />
      </View>
    </ScreenShell>
  );
}
