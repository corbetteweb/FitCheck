import { CARE_CATEGORY_LABELS, type CareProvider, distanceKm } from '@fitcheck/catalog';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ErrorNotice } from '@/components/ErrorNotice';
import { FeatureCard } from '@/components/FeatureCard';
import { RadioChoice, TextField } from '@/components/forms/FormControls';
import { ScreenShell } from '@/components/ScreenShell';
import { type Attribution, careApiEnabled, findPlaces, nearbyProviders, type Place } from '@/features/care/careService';
import { addressLine, CARE_FILTERS, formatDistance, googleSearchUrl, telUrl } from '@/features/care/links';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';

/** The member's chosen area, kept on the device only. */
const AREA_KEY = '@fitcheck/care-area';
const OSM_ATTRIBUTION: Attribution = { text: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright' };

function ProviderCard({ provider, from }: { provider: CareProvider; from: Place }) {
  const away = provider.latitude !== undefined && provider.longitude !== undefined
    ? formatDistance(distanceKm(from, { latitude: provider.latitude, longitude: provider.longitude }))
    : undefined;
  const address = addressLine(provider);
  const kinds = provider.categories.map((category) => CARE_CATEGORY_LABELS[category]).join(' · ');
  return (
    <View role="listitem" className="gap-2 rounded-card border border-border bg-surface p-4">
      <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">{provider.name}</Text>
      <Text className="text-sm text-foreground">{[kinds, away ? `${away} away` : ''].filter(Boolean).join(' · ')}</Text>
      {address ? <Text className="text-sm text-subtle">{address}</Text> : null}
      {provider.serviceSpecialties.length ? <Text className="text-sm text-subtle">Also: {provider.serviceSpecialties.join(', ')}</Text> : null}
      <View className="flex-row flex-wrap gap-2 pt-1">
        <Pressable accessibilityRole="link" accessibilityLabel={`More details about ${provider.name} on Google (opens in browser)`} className="min-h-11 justify-center rounded-full bg-primary px-4 py-2" onPress={() => void Linking.openURL(googleSearchUrl(provider))}>
          <Text className="text-sm font-semibold text-primary-foreground">More details</Text>
        </Pressable>
        {provider.phone ? (
          <Pressable accessibilityRole="link" accessibilityLabel={`Call ${provider.name}, ${provider.phone}`} className="min-h-11 justify-center rounded-full border border-control-border bg-background px-4 py-2" onPress={() => void Linking.openURL(telUrl(provider.phone!))}>
            <Text className="text-sm font-semibold text-foreground">Call</Text>
          </Pressable>
        ) : null}
        {provider.website ? (
          <Pressable accessibilityRole="link" accessibilityLabel={`${provider.name} website (opens in browser)`} className="min-h-11 justify-center rounded-full border border-control-border bg-background px-4 py-2" onPress={() => void Linking.openURL(provider.website!)}>
            <Text className="text-sm font-semibold text-foreground">Website</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/**
 * Tailors, shoe repairers and dry cleaners near a town or postcode the member chooses,
 * from OpenStreetMap (docs/care-providers.md).
 */
export default function CareProvidersScreen() {
  const { filter: initialFilter } = useLocalSearchParams<{ filter?: string }>();
  const [filter, setFilter] = useState(CARE_FILTERS.some((item) => item.id === initialFilter) ? initialFilter! : 'all');
  const [area, setArea] = useState<Place>();
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<Place[]>();
  const [providers, setProviders] = useState<CareProvider[]>();
  const [attribution, setAttribution] = useState<Attribution>(OSM_ATTRIBUTION);
  const [error, setError] = useState<AppError>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(AREA_KEY).then((stored) => {
      const parsed = stored ? JSON.parse(stored) as Place : undefined;
      if (parsed && Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude)) setArea(parsed);
    }).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    if (!area) return;
    setBusy(true);
    setError(undefined);
    try {
      const categories = CARE_FILTERS.find((item) => item.id === filter)?.categories ?? [];
      const result = await nearbyProviders(area, categories);
      setProviders(result.providers);
      if (result.attribution) setAttribution(result.attribution);
    } catch (caught) {
      setError(toAppError(caught));
    } finally {
      setBusy(false);
    }
  }, [area, filter]);

  useEffect(() => {
    if (careApiEnabled) void load();
  }, [load]);

  const search = async () => {
    setBusy(true);
    setError(undefined);
    try {
      setPlaces(await findPlaces(query));
    } catch (caught) {
      setError(toAppError(caught));
    } finally {
      setBusy(false);
    }
  };

  const choose = (place: Place) => {
    setArea(place);
    setPlaces(undefined);
    setQuery('');
    AsyncStorage.setItem(AREA_KEY, JSON.stringify(place)).catch(() => {});
  };

  if (!careApiEnabled) {
    return (
      <ScreenShell eyebrow="Care & repair" title="Care and repair near you" description="Find tailors, shoe repairers and dry cleaners close to you.">
        <FeatureCard title="Not available yet" description="Local listings need the Wearence service, which is not connected in this version of the app." />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell eyebrow="Care & repair" title="Care and repair near you" description="Tailors, shoe repairers and dry cleaners close to you. Keeping clothes in use starts with a good repair.">
      <View className="gap-5">
        <View className="gap-3">
          {area ? (
            <View accessible accessibilityLabel={`Showing places near ${area.label}`} className="gap-1">
              <Text className="text-xs font-bold uppercase tracking-widest text-subtle">Near</Text>
              <Text className="font-semibold text-foreground">{area.label}</Text>
            </View>
          ) : null}
          <TextField label={area ? 'Change area' : 'Your area'} hint="town, city or postcode" value={query} onChangeText={setQuery} autoCapitalize="words" />
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || query.trim().length < 2 }} disabled={busy || query.trim().length < 2} className={`min-h-11 items-center justify-center self-start rounded-full px-5 py-3 ${query.trim().length < 2 ? 'bg-muted' : 'bg-primary'}`} onPress={() => void search()}>
            <Text className={`font-semibold ${query.trim().length < 2 ? 'text-foreground' : 'text-primary-foreground'}`}>Find area</Text>
          </Pressable>
          {places ? (
            places.length ? (
              <View role="list" aria-label="Matching places" className="gap-2">
                {places.map((place) => (
                  <Pressable key={`${place.latitude},${place.longitude}`} role="listitem" accessibilityRole="button" accessibilityLabel={`Use ${place.label}`} className="min-h-11 justify-center rounded-card border border-control-border bg-surface px-4 py-3" onPress={() => choose(place)}>
                    <Text className="text-sm text-foreground">{place.label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : <Text role="status" className="text-sm text-foreground">No places matched. Try a nearby town or a postcode.</Text>
          ) : null}
          <Text className="text-xs leading-5 text-subtle">Your area is saved on this device only.</Text>
        </View>

        {error ? <ErrorNotice {...describeAppError(error, { action: 'load local listings' })} onRetry={() => void (area ? load() : search())} isRetrying={busy} /> : null}

        {area ? (
          <View className="gap-3">
            <RadioChoice label="Show" options={CARE_FILTERS.map((item) => ({ value: item.id, label: item.label }))} value={filter} onChange={setFilter} />
            {busy && !providers ? <Text role="status" className="text-sm text-foreground">Finding places…</Text> : null}
            {providers ? (
              providers.length ? (
                <View role="list" aria-label="Care and repair places" className="gap-3">
                  {providers.map((provider) => <ProviderCard key={provider.id} provider={provider} from={area} />)}
                </View>
              ) : <FeatureCard title="Nothing listed nearby" description="No places of this kind are listed within 10 km yet. Try another filter or a nearby town." />
            ) : null}
          </View>
        ) : (
          <FeatureCard title="Choose your area" description="Enter a town, city or postcode to see tailors, shoe repairers and dry cleaners near it." />
        )}

        <View className="gap-1 border-t border-border pt-4">
          <Text className="text-xs leading-5 text-subtle">Listings come from OpenStreetMap and may be out of date. More details opens a Google search for the business.</Text>
          <Pressable accessibilityRole="link" accessibilityLabel={`Listings ${attribution.text} (opens in browser)`} className="min-h-11 justify-center self-start" onPress={() => void Linking.openURL(attribution.url)}>
            <Text className="text-xs text-foreground underline">{attribution.text}</Text>
          </Pressable>
        </View>
      </View>
    </ScreenShell>
  );
}
