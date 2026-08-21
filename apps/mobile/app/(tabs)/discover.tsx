import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { View } from 'react-native';

export default function DiscoverScreen() {
  return (
    <ScreenShell title="Discover" description="Find fits, people, brands, colors, garments, and style ideas beyond your following feed.">
      <View className="gap-3">
        <FeatureCard title="Search" description="Search and filters will live here." />
        <FeatureCard title="Explore styles" description="Trending style categories and seasonal inspiration will live here." />
      </View>
    </ScreenShell>
  );
}
