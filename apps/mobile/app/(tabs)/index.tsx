import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { View } from 'react-native';

export default function HomeScreen() {
  return (
    <ScreenShell
      eyebrow="FitCheck"
      title="Your style, in motion."
      description="A social feed for real outfits, useful feedback, and the pieces people actually choose to wear."
    >
      <View className="gap-3">
        <FeatureCard title="Following" description="Fits from people you follow will appear here." />
        <FeatureCard title="Trending" description="Discover outfits earning constructive reactions across FitCheck." />
      </View>
    </ScreenShell>
  );
}
