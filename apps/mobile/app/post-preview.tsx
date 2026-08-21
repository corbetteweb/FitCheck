import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';

export default function PostPreviewScreen() {
  const { draft, publishDraft } = useFitCheck();
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!draft.imageUri) {
    return (
      <ScreenShell eyebrow="New FitCheck" title="Nothing to preview" description="Add an outfit photo to create your FitCheck.">
        <Pressable className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/capture')}>
          <Text className="font-semibold text-primary-foreground">Start a FitCheck</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const publish = async () => {
    if (isPublishing) return;
    setIsPublishing(true);
    setError(null);
    try {
      const fitCheck = await publishDraft();
      router.replace({ pathname: '/fit/[id]', params: { id: fitCheck.id } });
    } catch {
      setError('We could not publish your FitCheck. Your draft is still here, so you can try again.');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <ScreenShell eyebrow="Step 4 of 4" title="Ready to share?" description="Review your FitCheck and every tagged garment before publishing.">
      <View className="gap-4">
        <Image source={{ uri: draft.imageUri }} resizeMode="cover" className="aspect-[3/4] w-full rounded-card bg-muted" accessibilityLabel="FitCheck post preview" />
        {draft.garments.length ? draft.garments.map((garment, index) => (
          <View key={garment.id} className="gap-1 rounded-card border border-border bg-surface p-5">
            <Text className="text-lg font-semibold text-foreground">{garment.productName || `${garment.category} ${index + 1}`}</Text>
            <Text className="text-sm text-subtle">{garment.customBrandName ? `${garment.customBrandName} · ${garment.category}` : garment.category}</Text>
            {garment.customRetailerName ? <Text className="text-sm text-subtle">From {garment.customRetailerName}</Text> : null}
            {garment.styleTags ? <Text className="text-sm text-subtle">{garment.styleTags}</Text> : null}
          </View>
        )) : (
          <View className="rounded-card border border-border bg-surface p-5">
            <Text className="text-sm text-subtle">No garment details added.</Text>
          </View>
        )}
        {error ? <Text accessibilityRole="alert" className="rounded-card bg-muted p-4 text-sm text-foreground">{error}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityLabel="Publish FitCheck" accessibilityState={{ disabled: isPublishing }} disabled={isPublishing} className="items-center rounded-full bg-primary px-5 py-4" onPress={() => void publish()}>
          {isPublishing ? <ActivityIndicator /> : <Text className="font-semibold text-primary-foreground">Publish FitCheck</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" disabled={isPublishing} className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => router.back()}>
          <Text className="font-semibold text-foreground">Edit garment details</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
