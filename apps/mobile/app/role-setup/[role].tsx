import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { CodeEntry } from '@/components/account/CodeEntry';
import { ErrorNotice } from '@/components/ErrorNotice';
import { ChipMultiSelect, FieldError, LinksField, RadioChoice, TextField } from '@/components/forms/FormControls';
import { ScreenShell } from '@/components/ScreenShell';
import { ROLE_INFO, type Role } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';
import type { MakerSetup, OrganizationSetup, RoleSetup, StylistSetup } from '@/features/account/roleSetup';
import { VERIFICATION_STATUS_LABELS } from '@/features/account/verification';
import { submitApplication, verificationApiEnabled } from '@/features/account/verificationService';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { findBrand, findRetailer } from '@/features/catalog/catalog';
import { useCatalogSearch } from '@/features/catalog/useCatalogSearch';
import { STYLE_TAGS, type StyleTag } from '@/features/feed/styleTags';
import { materials } from '@/features/knowledge/graph';

const SPECIALTIES = (Object.keys(STYLE_TAGS) as StyleTag[]).map((tag) => ({ value: tag, label: STYLE_TAGS[tag] }));
const MAKES = ['Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory'].map((value) => ({ value, label: value }));
const MATERIALS = materials.map((material) => ({ value: material.id, label: material.name }));
type Errors = Record<string, string | undefined>;

function initialSetup(role: Role, existing?: RoleSetup): RoleSetup | undefined {
  if (existing) return existing;
  if (role === 'stylist') return { role, specialties: [], serviceArea: '', remote: false, website: '', portfolioLinks: [], contactPreference: 'in_app' };
  if (role === 'maker') return { role, shopName: '', makes: [], materials: [], website: '', portfolioLinks: [] };
  if (role === 'brand' || role === 'retailer') return { role, website: '', jobTitle: '', workEmail: '', evidenceLinks: [] };
  return undefined;
}

function OrganizationPicker({ setup, update, error }: { setup: OrganizationSetup; update: (patch: Partial<OrganizationSetup>) => void; error?: string }) {
  const noun = setup.role === 'brand' ? 'brand' : 'store or retailer';
  const [query, setQuery] = useState(setup.proposedName ?? '');
  const results = useCatalogSearch({ kind: setup.role === 'brand' ? 'brand' : 'retailer', query, limit: 5 });
  const selectedName = setup.organizationId ? (setup.role === 'brand' ? findBrand(setup.organizationId)?.name : findRetailer(setup.organizationId)?.name) : undefined;

  if (selectedName) {
    return (
      <View className="gap-2">
        <Text className="font-semibold text-foreground">Your {noun}</Text>
        <View className="flex-row flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary bg-muted p-4">
          <Text className="font-semibold text-foreground">✓ {selectedName}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Change ${noun}`} className="min-h-11 justify-center px-2" onPress={() => update({ organizationId: undefined })}>
            <Text className="text-sm font-semibold text-foreground">Change</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View className="gap-2">
      <TextField label={`Find your ${noun}`} value={query} onChangeText={(value) => { setQuery(value); update({ proposedName: undefined }); }} error={error} autoCapitalize="words" />
      {query.trim() ? (
        <View role="list" aria-label={`${noun} matches`} className="gap-2">
          {results.map((item) => (
            <View key={item.id} role="listitem">
              <Pressable accessibilityRole="button" accessibilityLabel={`Choose ${item.name}`} className="min-h-11 justify-center rounded-2xl border border-control-border bg-surface px-4 py-3" onPress={() => update({ organizationId: item.id, proposedName: undefined })}>
                <Text className="font-semibold text-foreground">{item.name}</Text>
              </Pressable>
            </View>
          ))}
          <View role="listitem">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={setup.proposedName === query.trim() ? `Adding ${query.trim()} as a new ${noun}` : `${query.trim()} is not listed. Add it as a new ${noun}`}
              className={`min-h-11 justify-center rounded-2xl border px-4 py-3 ${setup.proposedName === query.trim() ? 'border-primary bg-muted' : 'border-control-border bg-surface'}`}
              onPress={() => update({ proposedName: query.trim() })}
            >
              <Text className="font-semibold text-foreground">{setup.proposedName === query.trim() ? '✓ ' : '+ '}Not listed? Add “{query.trim()}”</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function RoleSetupScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const role = params.role as Role | undefined;
  const account = useAccount();
  const membership = account.roles.find((item) => item.role === role);
  const [setup, setSetup] = useState<RoleSetup | undefined>(() => (role ? initialSetup(role, membership?.setup) : undefined));
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<AppError>();

  if (!role || !membership || !setup || !ROLE_INFO[role]?.requiresVerification) {
    return (
      <ScreenShell eyebrow="Roles" title="Nothing to set up" description="Add this role from Profile first, then set it up here.">
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/profile')}>
          <Text className="font-semibold text-primary-foreground">Go to Profile</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const info = ROLE_INFO[role];
  const teen = account.ageBand === 'teen';
  const update = (patch: Partial<RoleSetup>) => setSetup((current) => ({ ...current, ...patch } as RoleSetup));
  const done = () => (router.canGoBack() ? router.back() : router.replace('/profile'));

  /** Send the saved application to the verification API, when one is configured. */
  const send = async (toSend: RoleSetup) => {
    if (!verificationApiEnabled || !role) return;
    setSending(true);
    setSendError(undefined);
    try {
      const { application, applicantToken } = await submitApplication(toSend, { teen });
      account.syncApplication(role, application, applicantToken);
    } catch (caught) {
      setSendError(toAppError(caught));
    } finally {
      setSending(false);
    }
  };

  if (submitted && membership.verification) {
    const verification = membership.verification;
    const live = Boolean(verification.applicationId);
    return (
      <ScreenShell eyebrow={info.label} title={verification.status === 'approved' ? 'Verified' : 'Application saved'} description={verification.reason}>
        <View className="gap-4">
          <View accessible accessibilityLabel={`Status: ${VERIFICATION_STATUS_LABELS[verification.status]}`} className="gap-1 rounded-card border border-border bg-surface p-4">
            <Text className="text-xs font-bold uppercase tracking-widest text-foreground">Status</Text>
            <Text role="status" accessibilityLiveRegion="polite" className="font-semibold text-foreground">{VERIFICATION_STATUS_LABELS[verification.status]}</Text>
          </View>
          {sending ? <Text role="status" className="text-sm text-subtle">Sending your application…</Text> : null}
          {sendError ? <ErrorNotice {...describeAppError(sendError, { action: 'send your application', reassurance: 'Your answers are saved on this device.' })} onRetry={() => void send(setup)} isRetrying={sending} /> : null}
          {live && verification.status === 'awaiting_code' && verification.applicantToken ? (
            <CodeEntry role={role} applicationId={verification.applicationId!} applicantToken={verification.applicantToken} workEmail={verification.workEmail} />
          ) : verification.status === 'approved' ? (
            <Text accessibilityLiveRegion="polite" className="text-base font-semibold leading-6 text-foreground">Confirmed. Your {info.label.toLowerCase()} role is verified, and its tools and badge are now on.</Text>
          ) : (
            <Text className="text-sm leading-5 text-subtle">
              {verification.status === 'awaiting_parent'
                ? `We ${live ? 'emailed' : 'will email'} your parent or guardian${'parentEmail' in setup && setup.parentEmail ? ` at ${setup.parentEmail}` : ''} to approve this. Once they do, our team reviews your links, and you will see the outcome here in Profile.`
                : verification.status === 'awaiting_code'
                ? `We will send a one-time code to ${verification.workEmail}. Email codes are not live yet, so your application is saved and will move ahead as soon as they are.`
                : live
                ? 'Our team will review your application and links. You will see the outcome here in Profile.'
                : verificationApiEnabled
                ? 'Your application is saved on this device but has not been sent for review yet.'
                : 'This version of the app is not connected to Wearence, so your application is saved on this device only and has not been sent for review.'}
              {' '}Until then, {info.label.toLowerCase()} tools and badges stay off.
            </Text>
          )}
          <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={done}>
            <Text className="font-semibold text-primary-foreground">Done</Text>
          </Pressable>
        </View>
      </ScreenShell>
    );
  }

  const submit = () => {
    const result = account.submitRoleSetup(setup);
    setErrors(result ?? {});
    if (!result) {
      setSubmitted(true);
      void send(setup);
    }
  };
  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <ScreenShell eyebrow={`Set up · ${info.label}`} title={`Tell us about your ${role === 'brand' ? 'brand' : role === 'retailer' ? 'store' : 'work'}`} description="This sets up your profile and lets us verify it. Nothing here is public until your role is verified.">
      <View className="gap-5">
        {errorCount ? <Text accessibilityRole="alert" className="rounded-card border border-danger bg-surface p-4 text-sm font-semibold text-danger">{errorCount === 1 ? 'One answer needs' : `${errorCount} answers need`} attention below.</Text> : null}

        {setup.role === 'stylist' ? (
          <>
            <ChipMultiSelect label="Specialties" options={SPECIALTIES} selected={setup.specialties} onChange={(specialties) => update({ specialties } as Partial<StylistSetup>)} error={errors.specialties} />
            <RadioChoice label="Where do you work?" options={[{ value: 'local', label: 'In person' }, { value: 'remote', label: 'Remote' }]} value={setup.remote ? 'remote' : 'local'} onChange={(value) => update({ remote: value === 'remote' } as Partial<StylistSetup>)} />
            {!setup.remote ? <TextField label="Service area" hint="city or region" value={setup.serviceArea} onChangeText={(serviceArea) => update({ serviceArea } as Partial<StylistSetup>)} error={errors.serviceArea} autoCapitalize="words" /> : null}
            <TextField label="Website" hint="optional" value={setup.website} onChangeText={(website) => update({ website })} error={errors.website} keyboardType="url" autoCapitalize="none" />
            <LinksField label="Portfolio links" links={setup.portfolioLinks} onChange={(portfolioLinks) => update({ portfolioLinks } as Partial<StylistSetup>)} error={errors.portfolioLinks} />
            <RadioChoice label="How should clients contact you?" options={[{ value: 'in_app', label: 'In the app' }, { value: 'email', label: 'Email' }, { value: 'website', label: 'My website' }]} value={setup.contactPreference} onChange={(contactPreference) => update({ contactPreference } as Partial<StylistSetup>)} />
          </>
        ) : setup.role === 'maker' ? (
          <>
            <TextField label="Shop or label name" hint="optional, if you sell under a name" value={setup.shopName ?? ''} onChangeText={(shopName) => update({ shopName } as Partial<MakerSetup>)} error={errors.shopName} autoCapitalize="words" />
            <ChipMultiSelect label="What do you make?" options={MAKES} selected={setup.makes} onChange={(makes) => update({ makes } as Partial<MakerSetup>)} error={errors.makes} />
            <ChipMultiSelect label="Materials you work with" options={MATERIALS} selected={setup.materials} onChange={(next) => update({ materials: next } as Partial<MakerSetup>)} />
            <TextField label="Shop or website" hint="optional" value={setup.website} onChangeText={(website) => update({ website })} error={errors.website} keyboardType="url" autoCapitalize="none" />
            <LinksField label="Links to your work" links={setup.portfolioLinks} onChange={(portfolioLinks) => update({ portfolioLinks } as Partial<MakerSetup>)} error={errors.portfolioLinks} />
          </>
        ) : (
          <>
            <OrganizationPicker setup={setup} update={(patch) => update(patch)} error={errors.organization} />
            <TextField label="Official website" value={setup.website} onChangeText={(website) => update({ website })} error={errors.website} keyboardType="url" autoCapitalize="none" />
            <TextField label="Your role there" hint="for example Founder, Store manager" value={setup.jobTitle} onChangeText={(jobTitle) => update({ jobTitle } as Partial<OrganizationSetup>)} error={errors.jobTitle} autoCapitalize="words" />
            <TextField label="Work email" hint="at your website's domain for the fastest check" value={setup.workEmail} onChangeText={(workEmail) => update({ workEmail } as Partial<OrganizationSetup>)} error={errors.workEmail} keyboardType="email-address" autoCapitalize="none" />
            <LinksField label="Other links that show you work there" links={setup.evidenceLinks} onChange={(evidenceLinks) => update({ evidenceLinks } as Partial<OrganizationSetup>)} error={errors.evidenceLinks} />
          </>
        )}

        {teen && (setup.role === 'stylist' || setup.role === 'maker') ? (
          <View className="gap-2 rounded-card border border-border bg-surface p-4">
            <Text accessibilityRole="header" className="font-semibold text-foreground">Your parent or guardian</Text>
            <Text className="text-sm leading-5 text-subtle">Because you are under 18, a parent or guardian approves this role first. We email them a link to approve or decline. Your account keeps its under-18 protections either way.</Text>
            <TextField label="Parent or guardian's email" value={setup.parentEmail ?? ''} onChangeText={(parentEmail) => update({ parentEmail } as Partial<StylistSetup>)} error={errors.parentEmail} keyboardType="email-address" autoCapitalize="none" />
          </View>
        ) : null}

        <FieldError message={errors.role} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Submit ${info.label.toLowerCase()} setup`} className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={submit}>
          <Text className="font-semibold text-primary-foreground">Submit for verification</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Finish later" className="min-h-11 items-center justify-center px-5 py-3" onPress={done}>
          <Text className="font-semibold text-subtle">Finish later</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
