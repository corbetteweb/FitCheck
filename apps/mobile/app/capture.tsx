import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';

export default function CaptureScreen() {
  return (
    <ScreenShell
      eyebrow="New FitCheck"
      title="Show us the fit."
      description="Camera and photo-library permissions will plug into this screen in the next vertical slice."
    >
      <View className="gap-3">
        <View className="aspect-[3/4] items-center justify-center rounded-card border border-dashed border-border bg-muted">
          <Text className="text-center text-base font-medium text-subtle">Camera preview</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close FitCheck capture"
          className="items-center rounded-full bg-primary px-5 py-4"
          onPress={() => router.back()}
        >
          <Text className="font-semibold text-primary-foreground">Done for now</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
