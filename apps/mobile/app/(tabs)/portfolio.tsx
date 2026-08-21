import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { View } from 'react-native';

export default function PortfolioScreen() {
  return (
    <ScreenShell title="Portfolio" description="Your evolving style history: outfits, garments, rewears, favorites, and eventually personal style insights.">
      <View className="gap-3">
        <FeatureCard title="No FitChecks yet" description="Your first published outfit will start your portfolio." />
      </View>
    </ScreenShell>
  );
}
