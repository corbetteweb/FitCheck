import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { Pressable } from '@/components/Pressable';
import type { StylistProfile } from '@fitcheck/catalog';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { getOwnStylistProfile, type OwnStylistProfile, publishStylistProfile, stylistsAvailable, unpublishStylistProfile } from '@/features/stylists/stylistService';

const MAX_NAME = 60;
const MAX_BIO = 500;

type Props = {
  profile: StylistProfile;
  /** The approved application and its applicant token, which authorise publishing. */
  applicationId?: string;
  applicantToken?: string;
  defaultName?: string;
  teen: boolean;
};

/**
 * Lets a verified adult stylist publish their profile so members can find them in
 * Discover, update it, or take it down. Specialties, areas, links and contact come from
 * their stylist setup; the name, bio and booking link are set here.
 */
export function PublishStylistProfile({ profile, applicationId, applicantToken, defaultName = '', teen }: Props) {
  const [published, setPublished] = useState<OwnStylistProfile | null>();
  const [name, setName] = useState(defaultName);
  const [bio, setBio] = useState('');
  const [booking, setBooking] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError>();
  const [status, setStatus] = useState('');

  const canPublish = stylistsAvailable && profile.verification === 'verified' && !teen && Boolean(applicationId && applicantToken);

  useEffect(() => {
    if (!canPublish) return;
    let active = true;
    getOwnStylistProfile(applicationId!, applicantToken!)
      .then((own) => {
        if (!active) return;
        setPublished(own);
        if (own) {
          setName(own.displayName);
          setBio(own.bio ?? '');
          setBooking(own.bookingUrl ?? '');
        }
      })
      .catch((caught) => active && setError(toAppError(caught)));
    return () => { active = false; };
  }, [canPublish, applicationId, applicantToken]);

  if (teen) return <Text className="text-sm leading-5 text-subtle">Profiles of members under 18 are not listed in Discover.</Text>;
  if (profile.verification !== 'verified') return <Text className="text-sm leading-5 text-subtle">Once your stylist application is approved, you can publish this profile so members can find you in Discover.</Text>;
  if (!canPublish) return <Text className="text-sm leading-5 text-subtle">Publishing needs a connection to Wearence. Try again when you are online.</Text>;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(undefined);
    setStatus('');
    try {
      await action();
    } catch (caught) {
      setError(toAppError(caught));
    } finally {
      setBusy(false);
    }
  };
  const publish = () => run(async () => {
    const saved = await publishStylistProfile(applicationId!, applicantToken!, {
      displayName: name,
      bio,
      specialties: profile.specialties,
      serviceAreas: profile.serviceAreas,
      remoteAvailable: profile.remoteAvailable,
      links: profile.links.map((link) => link.url),
      contactPreference: profile.contactPreference,
      bookingUrl: booking || undefined,
    });
    setPublished({ ...saved, hidden: published?.hidden ?? false });
    setStatus(published ? 'Your public profile is updated.' : 'Your profile is now public. Members can find you in Discover.');
  });
  const unpublish = () => run(async () => {
    await unpublishStylistProfile(applicationId!, applicantToken!);
    setPublished(null);
    setStatus('Your profile is no longer public. You can publish it again at any time.');
  });

  return (
    <View className="gap-3 rounded-card border border-border bg-surface p-4">
      <Text className="text-sm font-semibold leading-5 text-foreground">
        {published === undefined ? 'Checking your public profile…' : published ? (published.hidden ? 'Hidden while our team reviews a report about it.' : 'Public: members can find you in Discover.') : 'Not public yet.'}
      </Text>
      <Text className="text-xs leading-5 text-subtle">Your specialties, where you work, links and how clients contact you come from your stylist setup. Your outfits are not included.</Text>
      <View className="gap-2">
        <Text className="font-semibold text-foreground">Name on your profile</Text>
        <TextInput accessibilityLabel="Name on your profile" maxLength={MAX_NAME} className="min-h-11 rounded-2xl border border-control-border bg-background px-4 py-3 text-foreground" value={name} onChangeText={setName} />
      </View>
      <View className="gap-2">
        <Text className="font-semibold text-foreground">About you <Text className="font-normal text-subtle">(optional)</Text></Text>
        <TextInput accessibilityLabel="About you" multiline maxLength={MAX_BIO} textAlignVertical="top" className="min-h-24 rounded-2xl border border-control-border bg-background px-4 py-3 text-foreground" value={bio} onChangeText={setBio} />
      </View>
      <View className="gap-2">
        <Text className="font-semibold text-foreground">Booking link <Text className="font-normal text-subtle">(optional, https)</Text></Text>
        <TextInput accessibilityLabel="Booking link" autoCapitalize="none" keyboardType="url" className="min-h-11 rounded-2xl border border-control-border bg-background px-4 py-3 text-foreground" value={booking} onChangeText={setBooking} />
      </View>
      {status ? <Text accessibilityLiveRegion="polite" role="status" className="text-sm text-foreground">{status}</Text> : null}
      {error ? <ErrorNotice {...describeAppError(error, { action: 'update your public profile' })} /> : null}
      <View className="flex-row flex-wrap gap-3">
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || !name.trim() }} disabled={busy || !name.trim()} className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-3" onPress={() => void publish()}>
          <Text className="font-semibold text-primary-foreground">{busy ? 'Saving…' : published ? 'Update public profile' : 'Publish profile'}</Text>
        </Pressable>
        {published ? (
          <>
            <Pressable accessibilityRole="link" className="min-h-11 items-center justify-center rounded-full border border-control-border bg-background px-5 py-3" onPress={() => router.push({ pathname: '/stylist/[id]', params: { id: published.id } })}>
              <Text className="font-semibold text-foreground">View as others see it</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} className="min-h-11 items-center justify-center rounded-full border border-danger bg-background px-5 py-3" onPress={() => void unpublish()}>
              <Text className="font-semibold text-danger">Remove from Discover</Text>
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}
