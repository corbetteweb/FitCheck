import { router } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';

import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';

export default function PortfolioScreen() {
  const { published } = useFitCheck();

  return (
    <ScreenShell title="Portfolio" description="Your evolving style history: outfits, garments, rewears, favorites, and eventually personal style insights.">
      <View className="gap-3">
        {published.length ? (
          published.map((fit) => {
            const garment = fit.garments[0];
            return (
              <Pressable key={fit.id} accessibilityRole="button" accessibilityLabel={`View ${garment?.productName || garment?.category || 'FitCheck'} details`} className="overflow-hidden rounded-card border border-border bg-surface" onPress={() => router.push({ pathname: '/fit/[id]', params: { id: fit.id } })}>
                <Image source={{ uri: fit.imageUri }} resizeMode="cover" className="aspect-[3/4] w-full bg-muted" accessibilityLabel="Published FitCheck" />
                <View className="gap-1 p-5">
                  <Text className="text-lg font-semibold text-foreground">{garment?.productName || garment?.category || 'FitCheck'}</Text>
                  <Text className="text-sm text-subtle">{garment?.customBrandName ? `${garment.customBrandName} · ${garment.category}` : garment?.category || new Date(fit.publishedAt).toLocaleDateString()}</Text>
                </View>
              </Pressable>
            );
          })
        ) : (
          <FeatureCard title="No FitChecks yet" description="Your first published outfit will start your portfolio." />
        )}
      </View>
    </ScreenShell>
  );
}
