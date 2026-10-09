import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { Pressable } from '@/components/Pressable';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { STYLE_TAGS, styleTagLabel, type StyleTag } from '@/features/feed/styleTags';
import { findStylists, type PublicStylist, stylistsAvailable } from '@/features/stylists/stylistService';

const SPECIALTIES = Object.keys(STYLE_TAGS) as StyleTag[];
const tagLabel = (tag: string) => (tag in STYLE_TAGS ? styleTagLabel(tag as StyleTag) : tag);

/** Discover's stylist directory: verified stylists, filtered by specialty, area or remote work. */
export function FindStylists() {
  const [specialty, setSpecialty] = useState<StyleTag>();
  const [area, setArea] = useState('');
  const [remote, setRemote] = useState(false);
  const [stylists, setStylists] = useState<PublicStylist[]>();
  const [error, setError] = useState<AppError>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!stylistsAvailable) return;
    let active = true;
    setError(undefined);
    // Wait for typing to pause before searching by area.
    const timer = setTimeout(() => {
      findStylists({ specialty, area, remote }).then((found) => active && setStylists(found)).catch((caught) => active && setError(toAppError(caught)));
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [specialty, area, remote, attempt]);

  if (!stylistsAvailable) return null;

  const chip = (label: string, selected: boolean, onPress: () => void, key = label) => (
    <Pressable key={key} role="radio" aria-checked={selected} accessibilityLabel={label} className={`min-h-11 justify-center rounded-full border px-4 py-2 ${selected ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`} onPress={onPress}>
      <Text className={`text-sm font-semibold ${selected ? 'text-primary-foreground' : 'text-foreground'}`}>{selected ? '✓ ' : ''}{label}</Text>
    </Pressable>
  );

  return (
    <View className="gap-3">
      <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Find a stylist</Text>
      <Text className="text-sm leading-5 text-subtle">Stylists Wearence has verified. Book and pay them directly.</Text>
      <View role="radiogroup" aria-label="Specialty" className="flex-row flex-wrap gap-2">
        {chip('Any specialty', !specialty, () => setSpecialty(undefined), 'any')}
        {SPECIALTIES.map((tag) => chip(styleTagLabel(tag), specialty === tag, () => setSpecialty(specialty === tag ? undefined : tag), tag))}
      </View>
      <View className="flex-row flex-wrap items-center gap-2">
        <TextInput accessibilityLabel="Town or city" placeholder="Town or city" placeholderTextColor="#71717a" className="min-h-11 min-w-40 flex-1 rounded-2xl border border-control-border bg-surface px-4 py-3 text-foreground" value={area} onChangeText={setArea} />
        <Pressable role="checkbox" aria-checked={remote} accessibilityLabel="Remote sessions only" className={`min-h-11 justify-center rounded-full border px-4 py-2 ${remote ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`} onPress={() => setRemote((value) => !value)}>
          <Text className={`text-sm font-semibold ${remote ? 'text-primary-foreground' : 'text-foreground'}`}>{remote ? '✓ ' : ''}Remote</Text>
        </Pressable>
      </View>
      {error ? <ErrorNotice {...describeAppError(error, { action: 'find stylists' })} onRetry={() => setAttempt((value) => value + 1)} /> : null}
      {!error && !stylists ? <Text className="text-sm text-subtle">Finding stylists…</Text> : null}
      {stylists && !stylists.length ? <Text accessibilityLiveRegion="polite" className="text-sm text-subtle">No verified stylists match yet. Try another specialty or area.</Text> : null}
      {stylists?.map((stylist) => (
        <Pressable key={stylist.id} accessibilityRole="link" accessibilityLabel={`${stylist.displayName}, ${stylist.sample ? 'sample profile for testing' : 'verified stylist'}. ${stylist.specialties.map(tagLabel).join(', ')}`} className="gap-1 rounded-card border border-border bg-surface p-4" onPress={() => router.push({ pathname: '/stylist/[id]', params: { id: stylist.id } })}>
          <Text className="text-lg font-semibold text-foreground">{stylist.displayName}{stylist.sample ? '' : ' ✓'}</Text>
          {stylist.sample ? <Text className="self-start rounded-full border border-dashed border-control-border px-2 py-0.5 text-xs font-bold uppercase tracking-widest text-subtle">Sample profile</Text> : null}
          {stylist.specialties.length ? <Text className="text-sm text-subtle">{stylist.specialties.map(tagLabel).join(' · ')}</Text> : null}
          <Text className="text-sm text-subtle">{[...stylist.serviceAreas, stylist.remoteAvailable ? 'Remote' : ''].filter(Boolean).join(' · ')}</Text>
        </Pressable>
      ))}
    </View>
  );
}
