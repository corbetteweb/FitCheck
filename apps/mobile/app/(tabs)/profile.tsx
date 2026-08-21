import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { Text, View } from 'react-native';

export default function ProfileScreen() {
  return (
    <ScreenShell title="Your style" description="A living record of what you wear, keep, care for, repair, and make your own.">
      <View className="gap-5">
        <View className="gap-1">
          <Text className="text-2xl font-bold text-foreground">Demo profile</Text>
          <Text className="text-sm text-subtle">Worcester, Massachusetts · Style enthusiast</Text>
        </View>
        <View className="gap-3">
          <FeatureCard title="Styleprint" description="Workwear · classic layers · earth tones · durable materials · repeat wear" />
          <FeatureCard title="Wardrobe story" description="12 outfits · 21 garments · 4 pieces reworn this month · 2 repairs recorded" />
          <FeatureCard title="Care matters" description="Your saved care interests: leather care, tailoring, denim repair, and knitwear." />
        </View>
        <Text className="text-xs leading-5 text-subtle">Demo data is illustrative. Your real profile will grow from the garments, outfits, care history, and preferences you choose to share.</Text>
      </View>
    </ScreenShell>
  );
}
