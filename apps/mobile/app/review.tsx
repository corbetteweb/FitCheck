import { router, useLocalSearchParams } from 'expo-router';
import { Image, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ScreenShell } from '@/components/ScreenShell';

export default function ReviewScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri?: string }>();

  if (!imageUri) {
    return (
      <ScreenShell eyebrow="New outfit" title="We lost that photo." description="Choose or take another photo to continue.">
        <Pressable
          accessibilityRole="button"
          className="items-center rounded-full bg-primary px-5 py-4"
          onPress={() => router.replace('/capture')}
        >
          <Text className="font-semibold text-primary-foreground">Choose another photo</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell eyebrow="Step 2 of 4" title="How does it look?" description="Make sure the outfit is clear. You can add more photos next, for example on a hanger or laid flat.">
      <View className="gap-3">
        <Image
          source={{ uri: imageUri }}
          resizeMode="cover"
          className="aspect-[3/4] w-full rounded-card bg-muted"
          accessibilityRole="image" accessibilityLabel="Selected outfit"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Use this outfit photo"
          className="items-center rounded-full bg-primary px-5 py-4"
          onPress={() => router.push({ pathname: '/categorize', params: { imageUri } })}
        >
          <Text className="font-semibold text-primary-foreground">Use this photo</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retake or choose another outfit photo"
          className="items-center rounded-full border border-border bg-surface px-5 py-4"
          onPress={() => router.replace('/capture')}
        >
          <Text className="font-semibold text-foreground">Retake or choose another</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
