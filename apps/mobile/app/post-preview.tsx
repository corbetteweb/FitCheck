import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ErrorNotice } from '@/components/ErrorNotice';
import { RadioChoice } from '@/components/forms/FormControls';
import { PhotoGallery } from '@/components/outfit/PhotoGallery';
import { ScreenShell } from '@/components/ScreenShell';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { canShareFrom, DEFAULT_VISIBILITY, type Visibility } from '@/features/fitcheck/closets';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { completedOutfitEvents, useIntelligenceTelemetry } from '@/features/intelligence/events';
import { useNetworkStatus } from '@/features/network/useNetworkStatus';

export default function PostPreviewScreen() {
  const { draft, publishDraft, activeCloset, closets, editingPublishedId } = useFitCheck();
  const [visibility, setVisibility] = useState<Visibility>(DEFAULT_VISIBILITY);
  const canShare = canShareFrom(activeCloset);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const { isOffline } = useNetworkStatus();
  const intelligence = useIntelligenceTelemetry();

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
      const flowDraft = draft;
      const wasEditing = Boolean(editingPublishedId);
      const fitCheck = await publishDraft({ visibility: canShare ? visibility : 'private' });
      if (!wasEditing && intelligence.enabled) {
        for (const event of completedOutfitEvents(flowDraft, fitCheck)) intelligence.emitBestEffort(event);
      }
      router.replace({ pathname: '/fit/[id]', params: { id: fitCheck.id } });
    } catch (caught) {
      setError(toAppError(caught, { isOffline }));
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <ScreenShell
      eyebrow={editingPublishedId ? 'Edit outfit' : 'Step 4 of 4'}
      title={editingPublishedId ? 'Save your changes?' : 'Ready to save?'}
      description="Review your outfit and every tagged garment, then choose who can see it."
    >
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
        <View className="gap-3 rounded-card border border-border bg-surface p-5">
          <Text className="text-sm text-subtle">{closets.length > 1 ? `Saving to ${activeCloset.name}` : 'Saving to your closet'}</Text>
          {canShare ? (
            <>
              <RadioChoice<Visibility>
                label="Who can see this outfit?"
                options={[{ value: 'private', label: 'Only me (private)' }, { value: 'community', label: 'Share with the community' }]}
                value={visibility}
                onChange={setVisibility}
              />
              <Text className="text-sm leading-5 text-subtle">
                {visibility === 'private'
                  ? 'Private outfits stay in your closet and are not sent anywhere. You can share it later.'
                  : 'Shared outfits can be seen by the community once their photos are checked. You can make it private again at any time.'}
              </Text>
            </>
          ) : (
            <Text className="text-sm leading-5 text-foreground">This is a child's closet, so the outfit stays private to you. Outfits in a child's closet are never shared with the community.</Text>
          )}
        </View>
        {error ? (
          <ErrorNotice
            {...describeAppError(error, { action: 'save your outfit', reassurance: 'Your draft and garment details are still saved, so nothing is lost.' })}
            onRetry={() => void publish()}
            isRetrying={isPublishing}
          />
        ) : null}
        <Pressable accessibilityRole="button" accessibilityLabel={isPublishing ? 'Saving outfit' : editingPublishedId ? 'Save outfit changes' : canShare && visibility === 'community' ? 'Save and share outfit' : 'Save outfit privately'} accessibilityState={{ disabled: isPublishing, busy: isPublishing }} disabled={isPublishing} className="items-center rounded-full bg-primary px-5 py-4" onPress={() => void publish()}>
          {isPublishing ? <ActivityIndicator accessibilityElementsHidden importantForAccessibility="no-hide-descendants" /> : <Text className="font-semibold text-primary-foreground">{editingPublishedId ? 'Save changes' : canShare && visibility === 'community' ? 'Save and share' : 'Save outfit'}</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Edit photos and garment details" accessibilityState={{ disabled: isPublishing }} disabled={isPublishing} className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => router.back()}>
          <Text className="font-semibold text-foreground">Edit photos and garments</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
