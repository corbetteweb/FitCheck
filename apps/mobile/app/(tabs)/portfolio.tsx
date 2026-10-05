import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { FeatureCard } from '@/components/FeatureCard';
import { OutfitPhoto } from '@/components/OutfitPhoto';
import { ScreenShell } from '@/components/ScreenShell';
import { describeAppError } from '@/features/errors/appError';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { coverOf, imageLabel } from '@/features/fitcheck/outfits';
import { isSharable } from '@/features/fitcheck/screening';

export default function PortfolioScreen() {
  const { isHydrated, published, storageError, retryStorage } = useFitCheck();
  const [isRetrying, setIsRetrying] = useState(false);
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

        {!isHydrated ? (
          storageError ? null : <FeatureCard title="Loading your outfits" description="Restoring the outfits saved on this device." />
        ) : published.length ? (
          published.map((fit) => {
            const garment = fit.garments[0];
            const cover = coverOf(fit);
            const photos = fit.images.length > 1 ? `${fit.images.length} photos` : undefined;
            return (
              <Pressable key={fit.id} accessibilityRole="button" accessibilityLabel={`View ${garment?.productName || garment?.category || 'outfit'} details${photos ? `, ${photos}` : ''}`} className="overflow-hidden rounded-card border border-border bg-surface" onPress={() => router.push({ pathname: '/fit/[id]', params: { id: fit.id } })}>
                <View>
                  <OutfitPhoto uri={cover?.uri} resizeMode="cover" className="aspect-[3/4] w-full bg-muted" accessibilityRole="image" accessibilityLabel={cover ? imageLabel(cover, 0, 1) : 'Published outfit'} />
                  {photos ? (
                    <View className="absolute right-3 top-3 rounded-full bg-background/90 px-3 py-1" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                      <Text className="text-xs font-bold text-foreground">{photos}</Text>
                    </View>
                  ) : null}
                </View>
                <View className="gap-1 p-5">
                  <Text className="text-lg font-semibold text-foreground">{garment?.productName || garment?.category || 'Outfit'}</Text>
                  {!isSharable(fit.screening) ? <Text className="text-xs font-bold uppercase tracking-widest text-foreground">{fit.screening?.status === 'blocked' ? 'Not shared' : 'Only you can see this'}</Text> : null}
                  <Text className="text-sm text-subtle">{garment?.customBrandName ? `${garment.customBrandName} · ${garment.category}` : garment?.category || new Date(fit.publishedAt).toLocaleDateString()}</Text>
                </View>
              </Pressable>
            );
          })
        ) : (
          <FeatureCard title="No outfits yet" description="Your first published outfit will start your portfolio." />
        )}
      </View>
    </ScreenShell>
  );
}
