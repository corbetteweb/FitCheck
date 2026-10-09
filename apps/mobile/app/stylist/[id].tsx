import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { Pressable } from '@/components/Pressable';
import { ScreenShell } from '@/components/ScreenShell';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { styleTagLabel, STYLE_TAGS, type StyleTag } from '@/features/feed/styleTags';
import { getStylist, type PublicStylist } from '@/features/stylists/stylistService';

const CONTACT_LABELS: Record<string, string> = { in_app: 'Messages in the app (coming soon)', email: 'By email: ask through their website or links', website: 'Through their website' };

const tagLabel = (tag: string) => (tag in STYLE_TAGS ? styleTagLabel(tag as StyleTag) : tag);

/** A verified stylist's public profile, as any member sees it. */
export default function StylistProfileScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [stylist, setStylist] = useState<PublicStylist>();
  const [error, setError] = useState<AppError>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setError(undefined);
    getStylist(id).then((found) => active && setStylist(found)).catch((caught) => active && setError(toAppError(caught)));
    return () => { active = false; };
  }, [id, attempt]);

  if (error) {
    return (
      <ScreenShell eyebrow="Stylist" title="Profile not available" description="This stylist may have removed their profile.">
        <ErrorNotice {...describeAppError(error, { action: 'load this stylist' })} onRetry={() => setAttempt((value) => value + 1)} />
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => router.replace('/discover')}>
          <Text className="font-semibold text-foreground">Back to Discover</Text>
        </Pressable>
      </ScreenShell>
    );
  }
  if (!stylist) return <ScreenShell eyebrow="Stylist" title="Loading profile" description="Getting this stylist's profile." />;

  const where = [...stylist.serviceAreas, stylist.remoteAvailable ? 'Remote sessions' : ''].filter(Boolean).join(' · ');
  const open = (url: string) => void Linking.openURL(url);

  return (
    <ScreenShell eyebrow={stylist.sample ? 'Sample profile' : 'Verified stylist'} title={`${stylist.displayName}${stylist.sample ? '' : ' ✓'}`} description={stylist.bio || 'Stylist on Wearence.'}>
      <View className="gap-6">
        {stylist.sample ? (
          <View role="status" className="rounded-card border border-dashed border-control-border bg-muted p-4">
            <Text className="text-sm leading-5 text-foreground">This is a sample profile for testing Wearence. It is not a real stylist and cannot be booked.</Text>
          </View>
        ) : null}
        <View className="gap-2">
          <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">Specialties</Text>
          <View className="flex-row flex-wrap gap-2">
            {stylist.specialties.length ? stylist.specialties.map((tag) => (
              <View key={tag} className="rounded-full border border-control-border bg-surface px-3 py-1"><Text className="text-sm text-foreground">{tagLabel(tag)}</Text></View>
            )) : <Text className="text-sm text-subtle">Not listed.</Text>}
          </View>
        </View>
        <View className="gap-2">
          <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">Where they work</Text>
          <Text className="text-sm text-foreground">{where || 'Not listed.'}</Text>
        </View>
        <View className="gap-2">
          <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">Contact and booking</Text>
          {stylist.contactPreference ? <Text className="text-sm text-foreground">{CONTACT_LABELS[stylist.contactPreference]}</Text> : null}
          {stylist.bookingUrl ? (
            <Pressable accessibilityRole="link" accessibilityLabel="Book a session (opens in browser)" className="min-h-11 items-center justify-center self-start rounded-full bg-primary px-5 py-3" onPress={() => open(stylist.bookingUrl!)}>
              <Text className="font-semibold text-primary-foreground">Book a session</Text>
            </Pressable>
          ) : null}
          {stylist.links.map((link) => (
            <Pressable key={link.url} accessibilityRole="link" accessibilityLabel={`${link.label} (opens in browser)`} className="min-h-11 justify-center self-start" onPress={() => open(link.url)}>
              <Text className="text-sm text-foreground underline">{link.label}</Text>
            </Pressable>
          ))}
        </View>
        {stylist.sample ? null : <Text className="text-xs leading-5 text-subtle">Wearence checked this stylist's work before verifying them. Bookings and payments happen with the stylist directly, not through Wearence.</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel={`Report ${stylist.displayName}'s profile`} className="min-h-11 justify-center self-start" onPress={() => router.push({ pathname: '/report', params: { type: 'stylist', id: stylist.id, name: stylist.displayName } })}>
          <Text className="text-sm font-semibold text-danger underline">Report this profile</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
