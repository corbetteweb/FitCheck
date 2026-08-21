import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { brand } from '@/config/brand';
import { View } from 'react-native';

export default function HomeScreen() {
  return (
    <ScreenShell
      eyebrow={brand.home.eyebrow}
      title={brand.home.title}
      description={brand.home.description}
    >
      <View className="gap-3">
        <FeatureCard title="Following" description="Fits from people you follow will appear here." />
        <FeatureCard title="Trending" description={brand.home.trendingDescription} />
      </View>
    </ScreenShell>
  );
}
