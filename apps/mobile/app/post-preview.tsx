import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { PhotoGallery } from '@/components/outfit/PhotoGallery';
import { ScreenShell } from '@/components/ScreenShell';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { useNetworkStatus } from '@/features/network/useNetworkStatus';

export default function PostPreviewScreen() {
  const { draft, publishDraft } = useFitCheck();
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const { isOffline } = useNetworkStatus();

  const [highlighted, setHighlighted] = useState<string>();

  if (!draft.images.length) {
    return (
      <ScreenShell eyebrow="New outfit" title="Nothing to preview" description="Add an outfit photo to create your post.">
        <Pressable className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/capture')}>
          <Text className="font-semibold text-primary-foreground">Start an outfit</Text>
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
    } catch (caught) {
      setError(toAppError(caught, { isOffline }));
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <ScreenShell eyebrow="Step 4 of 4" title="Ready to share?" description="Review your outfit and every tagged garment before publishing.">
      <View className="gap-4">
        <PhotoGallery images={draft.images} garments={draft.garments} selectedGarmentId={highlighted} onSelectGarment={setHighlighted} />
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
        {error ? (
          <ErrorNotice
            {...describeAppError(error, { action: 'publish your outfit', reassurance: 'Your draft and garment details are still saved, so nothing is lost.' })}
            onRetry={() => void publish()}
            isRetrying={isPublishing}
          />
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={isPublishing ? 'Publishing outfit' : 'Publish outfit'} accessibilityState={{ disabled: isPublishing, busy: isPublishing }} disabled={isPublishing} className="items-center rounded-full bg-primary px-5 py-4" onPress={() => void publish()}>
          {isPublishing ? <ActivityIndicator accessibilityElementsHidden importantForAccessibility="no-hide-descendants" /> : <Text className="font-semibold text-primary-foreground">Publish outfit</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit photos and garment details" accessibilityState={{ disabled: isPublishing }} disabled={isPublishing} className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => router.back()}>
          <Text className="font-semibold text-foreground">Edit photos and garments</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
