import { FOOTWEAR_TYPES } from '@fitcheck/catalog';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ErrorNotice } from '@/components/ErrorNotice';
import { FeatureCard } from '@/components/FeatureCard';
import { OutfitPhoto } from '@/components/OutfitPhoto';
import { ScreenShell } from '@/components/ScreenShell';
import { describeAppError } from '@/features/errors/appError';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { canShareFrom, isOnCommunity } from '@/features/fitcheck/closets';
import { categoryLabel, coverOf, imageLabel, matchesOutfitFilter, type OutfitFilter } from '@/features/fitcheck/outfits';

const CATEGORIES = ['Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory'];

function FilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable role="radio" aria-checked={selected} accessibilityLabel={label} className={`min-h-11 justify-center rounded-full border px-4 py-2 ${selected ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`} onPress={onPress}>
      <Text className={`text-sm font-semibold ${selected ? 'text-primary-foreground' : 'text-foreground'}`}>{selected ? '◉ ' : '○ '}{label}</Text>
    </Pressable>
  );
}

export default function PortfolioScreen() {
  const { isHydrated, closetOutfits, closets, activeCloset, setActiveCloset, storageError, retryStorage } = useFitCheck();
  const [isRetrying, setIsRetrying] = useState(false);
  const [filter, setFilter] = useState<OutfitFilter>({});
  const shown = closetOutfits.filter((fit) => matchesOutfitFilter(fit, filter));
  const retry = () => {
    setIsRetrying(true);
    void retryStorage().finally(() => setIsRetrying(false));
  };

  return (
    <ScreenShell title="Portfolio" description="Your evolving style history: outfits, garments, rewears, favorites, and eventually personal style insights.">
      <View className="gap-3">
        {storageError ? (
          <ErrorNotice
            {...describeAppError(storageError.error, storageError.operation === 'load'
              ? { action: 'load your saved outfits', reassurance: 'They are still on this device; nothing has been overwritten.' }
              : { action: 'save your latest changes', reassurance: 'Keep the app open and try again.' })}
            onRetry={retry}
            isRetrying={isRetrying}
          />
        ) : null}

        {isHydrated ? (
          <View className="gap-3">
            {closets.length > 1 ? (
              <View className="gap-2">
                <Text className="font-semibold text-foreground">Closet</Text>
                <View role="radiogroup" aria-label="Closet" className="flex-row flex-wrap gap-2">
                  {closets.map((closet) => {
                    const isActive = closet.id === activeCloset.id;
                    return (
                      <Pressable key={closet.id} role="radio" aria-checked={isActive} accessibilityLabel={`${closet.name}${closet.kind === 'child' ? ", a child's closet you manage" : ''}`} className={`min-h-11 justify-center rounded-full border px-4 py-2 ${isActive ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`} onPress={() => setActiveCloset(closet.id)}>
                        <Text className={`text-sm font-semibold ${isActive ? 'text-primary-foreground' : 'text-foreground'}`}>{isActive ? '◉ ' : '○ '}{closet.name}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}
            <Text accessibilityLiveRegion="polite" className="text-sm leading-5 text-subtle">
              {activeCloset.kind === 'child'
                ? `Showing ${activeCloset.name}, a child's closet you manage. New outfits are saved here and stay private.`
                : closets.length > 1 ? 'Showing your own closet. New outfits are saved here.' : 'Your closet. New outfits are saved here.'}
            </Text>
            <Pressable accessibilityRole="button" className="min-h-11 justify-center self-start" onPress={() => router.push('/closets')}>
              <Text className="font-semibold text-foreground underline">Manage closets</Text>
            </Pressable>
            {closetOutfits.length ? (
              <View className="gap-2">
                <Text className="font-semibold text-foreground">Show outfits with</Text>
                <View role="radiogroup" aria-label="Show outfits with" className="flex-row flex-wrap gap-2">
                  <FilterChip label="All garments" selected={!filter.category} onPress={() => setFilter({})} />
                  {CATEGORIES.map((category) => <FilterChip key={category} label={categoryLabel(category)} selected={filter.category === category} onPress={() => setFilter({ category })} />)}
                </View>
                {filter.category === 'Shoes' ? (
                  <View role="radiogroup" aria-label="Footwear type" className="flex-row flex-wrap gap-2">
                    <FilterChip label="All footwear" selected={!filter.footwearType} onPress={() => setFilter({ category: 'Shoes' })} />
                    {FOOTWEAR_TYPES.map((type) => <FilterChip key={type} label={type} selected={filter.footwearType === type} onPress={() => setFilter({ category: 'Shoes', footwearType: type })} />)}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}

        {!isHydrated ? (
          storageError ? null : <FeatureCard title="Loading your outfits" description="Restoring the outfits saved on this device." />
        ) : closetOutfits.length && !shown.length ? (
          <FeatureCard title="No matching outfits" description="No outfits in this closet match the filter. Choose All garments to see everything." />
        ) : shown.length ? (
          shown.map((fit) => {
            const garment = fit.garments[0];
            const cover = coverOf(fit);
            const photos = fit.images.length > 1 ? `${fit.images.length} photos` : undefined;
            const shareLabel = isOnCommunity(fit, activeCloset) ? 'Community'
              : !canShareFrom(activeCloset) || fit.visibility === 'private' ? 'Private'
              : fit.screening?.status === 'blocked' ? 'Not shared' : 'Only you until checked';
            return (
              <Pressable key={fit.id} accessibilityRole="button" accessibilityLabel={`View ${garment?.productName || (garment?.category ? categoryLabel(garment.category) : 'outfit')} details, ${shareLabel.toLowerCase()}${photos ? `, ${photos}` : ''}`} className="overflow-hidden rounded-card border border-border bg-surface" onPress={() => router.push({ pathname: '/fit/[id]', params: { id: fit.id } })}>
                <View>
                  <OutfitPhoto uri={cover?.uri} resizeMode="cover" className="aspect-[3/4] w-full bg-muted" accessibilityRole="image" accessibilityLabel={cover ? imageLabel(cover, 0, 1) : 'Published outfit'} />
                  {photos ? (
                    <View className="absolute right-3 top-3 rounded-full bg-background/90 px-3 py-1" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                      <Text className="text-xs font-bold text-foreground">{photos}</Text>
                    </View>
                  ) : null}
                </View>
                <View className="gap-1 p-5">
                  <Text className="text-lg font-semibold text-foreground">{garment?.productName || (garment?.category ? categoryLabel(garment.category) : 'Outfit')}</Text>
                  <Text className="text-xs font-bold uppercase tracking-widest text-foreground">{shareLabel}</Text>
                  <Text className="text-sm text-subtle">{garment?.customBrandName ? `${garment.customBrandName} · ${categoryLabel(garment.category)}` : garment?.category ? categoryLabel(garment.category) : new Date(fit.publishedAt).toLocaleDateString()}</Text>
                </View>
              </Pressable>
            );
          })
        ) : (
          <FeatureCard title="No outfits yet" description={activeCloset.kind === 'child' ? `Outfits you save while ${activeCloset.name} is selected appear here.` : 'Your first saved outfit will start your portfolio.'} />
        )}
      </View>
    </ScreenShell>
  );
}
