import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { InterestsPicker } from '@/components/onboarding/InterestsPicker';
import { RolePicker } from '@/components/onboarding/RolePicker';
import { ScreenShell } from '@/components/ScreenShell';
import { CreatorRow } from '@/components/social/CreatorRow';
import { brand } from '@/config/brand';
import { allowedRoles, parseBirthDate, type Role } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';
import type { StyleTag } from '@/features/feed/styleTags';
import { usePreferences } from '@/features/preferences/PreferencesContext';
import { creators } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';

type Step = 'welcome' | 'birth' | 'roles' | 'interests' | 'follow';
const STEPS: Step[] = ['welcome', 'birth', 'roles', 'interests', 'follow'];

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

export default function OnboardingScreen() {
  const account = useAccount();
  const { styleInterests, setStyleInterests, dismissInterestsPrompt, isHydrated: preferencesHydrated } = usePreferences();
  const { statusFor, isBlocked } = useSocial();

  // Answers live here, so moving Back and forward never loses them.
  const [step, setStep] = useState<Step>('welcome');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [dateError, setDateError] = useState<string>();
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
  // Teens skip the role step: professional and business roles are for adults at launch.
  const visibleSteps = band === 'teen' ? STEPS.filter((item) => item !== 'roles') : STEPS;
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
      setDateError(undefined);
      const nextBand = account.setBirthDate(result.birthDate);
      if (nextBand === 'under_minimum') return; // The paused screen renders on the next pass.
      setRoles((current) => current.filter((role) => allowedRoles(nextBand).includes(role)));
      setStep(nextBand === 'teen' ? 'interests' : 'roles');
    };
    return (
      <ScreenShell eyebrow={eyebrow} title="When were you born?" description="We use this to set up the right account settings for you. It is never shown on your profile.">
        <View className="gap-5">
          <View className="flex-row gap-3">
            <DateField label="Day" hint="DD" value={day} onChangeText={setDay} maxLength={2} />
            <DateField label="Month" hint="MM" value={month} onChangeText={setMonth} maxLength={2} />
            <DateField label="Year" hint="YYYY" value={year} onChangeText={setYear} maxLength={4} />
          </View>
          {dateError ? <Text accessibilityRole="alert" className="text-sm font-semibold text-danger">{dateError}</Text> : null}
          <PrimaryButton label="Continue" onPress={submit} />
          <SecondaryButton label="Back" onPress={back} />
        </View>
      </ScreenShell>
    );
  }

  if (step === 'roles') {
    return (
      <ScreenShell eyebrow={eyebrow} title="How do you take part?" description="Choose any that apply. Everyone is a style enthusiast. Professional and business roles show as pending until they are verified; you can finish their setup from Profile.">
        <View className="gap-5">
          <RolePicker selected={roles} allowed={allowedRoles(band ?? 'teen')} onChange={setRoles} />
          <PrimaryButton label="Continue" onPress={() => { account.chooseRoles(roles); next(); }} />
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

  const suggestions = creators.filter((creator) => !isBlocked(creator.id));
  return (
    <ScreenShell eyebrow={eyebrow} title="People to follow" description={`You already follow ${brand.name} Editorial for trends, care know-how and maker stories. Follow anyone else whose style you like.`}>
      <View className="gap-5">
        <View className="gap-3">{suggestions.map((creator) => <CreatorRow key={creator.id} creator={creator} />)}</View>
        <Text className="text-sm text-subtle">{suggestions.filter((creator) => statusFor(creator.id) === 'active').length} followed.</Text>
        <PrimaryButton label="Finish" accessibilityLabel="Finish setting up" onPress={finish} />
        <SecondaryButton label="Back" onPress={back} />
      </View>
    </ScreenShell>
  );
}
