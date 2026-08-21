import { useLocalSearchParams } from 'expo-router';
import { Image, Text, View } from 'react-native';

import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';

export default function PortfolioScreen() {
  const { published, imageUri, category, brand, itemName } = useLocalSearchParams<{
    published?: string;
    imageUri?: string;
    category?: string;
    brand?: string;
    itemName?: string;
  }>();
  const hasPublishedFit = published === '1' && Boolean(imageUri);

  return (
    <ScreenShell title="Portfolio" description="Your evolving style history: outfits, garments, rewears, favorites, and eventually personal style insights.">
      <View className="gap-3">
        {hasPublishedFit && imageUri ? (
          <View className="overflow-hidden rounded-card border border-border bg-surface">
            <Image source={{ uri: imageUri }} resizeMode="cover" className="aspect-[3/4] w-full bg-muted" accessibilityLabel="Your published FitCheck" />
            <View className="gap-1 p-5">
              <Text className="text-lg font-semibold text-foreground">{itemName || category || 'Latest FitCheck'}</Text>
              <Text className="text-sm text-subtle">{brand ? `${brand} · ${category || 'Garment'}` : category || 'Published just now'}</Text>
            </View>
          </View>
        ) : (
          <FeatureCard title="No FitChecks yet" description="Your first published outfit will start your portfolio." />
        )}
      </View>
    </ScreenShell>
  );
}
