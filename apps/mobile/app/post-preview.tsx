import { router, useLocalSearchParams } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';

export default function PostPreviewScreen() {
  const { imageUri, category, brand, itemName } = useLocalSearchParams<{
    imageUri?: string;
    category?: string;
    brand?: string;
    itemName?: string;
  }>();

  if (!imageUri) {
    return (
      <ScreenShell eyebrow="New FitCheck" title="Nothing to preview" description="Add an outfit photo to create your FitCheck.">
        <Pressable className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/capture')}>
          <Text className="font-semibold text-primary-foreground">Start a FitCheck</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const publish = () => {
    router.replace({
      pathname: '/portfolio',
      params: { published: '1', imageUri, category, brand, itemName },
    });
  };

  return (
    <ScreenShell eyebrow="Step 4 of 4" title="Ready to share?" description="This is how your first FitCheck will appear before publishing.">
      <View className="gap-4">
        <Image source={{ uri: imageUri }} resizeMode="cover" className="aspect-[3/4] w-full rounded-card bg-muted" accessibilityLabel="FitCheck post preview" />
        <View className="gap-1 rounded-card border border-border bg-surface p-5">
          <Text className="text-lg font-semibold text-foreground">{itemName || category || 'Outfit'}</Text>
          <Text className="text-sm text-subtle">{brand ? `${brand} · ${category || 'Garment'}` : category || 'Garment details optional'}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Publish FitCheck" className="items-center rounded-full bg-primary px-5 py-4" onPress={publish}>
          <Text className="font-semibold text-primary-foreground">Publish FitCheck</Text>
        </Pressable>
        <Pressable accessibilityRole="button" className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => router.back()}>
          <Text className="font-semibold text-foreground">Edit garment details</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
