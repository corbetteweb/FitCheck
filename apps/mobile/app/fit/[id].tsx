import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { GuideCard } from '@/components/knowledge/GuideCard';
import { OutfitPhoto } from '@/components/OutfitPhoto';
import { ScreenShell } from '@/components/ScreenShell';
import { screeningNote } from '@/features/fitcheck/screening';
import { describeAppError } from '@/features/errors/appError';
import { materialsInText } from '@/features/knowledge/graph';
import { guidesForTaggedGarment } from '@/features/knowledge/garmentGuides';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';

export default function FitDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { isHydrated, getPublishedFitCheck, deletePublished, storageError, retryStorage } = useFitCheck();
  const fit = id ? getPublishedFitCheck(id) : undefined;
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  if (!isHydrated) {
    return (
      <ScreenShell eyebrow="Portfolio" title="Loading outfit" description="Restoring this outfit from your saved portfolio.">
        {storageError?.operation === 'load' ? (
          <ErrorNotice {...describeAppError(storageError.error, { action: 'load your saved outfits', reassurance: 'They are still on this device.' })} onRetry={() => void retryStorage()} />
        ) : null}
      </ScreenShell>
    );
  }

  if (!fit) {
    return (
      <ScreenShell eyebrow="Portfolio" title="Outfit not found" description="This outfit is not available in the current portfolio.">
        <Pressable accessibilityRole="button" className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/portfolio')}>
          <Text className="font-semibold text-primary-foreground">Back to Portfolio</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell eyebrow="Outfit" title="Outfit details" description={`Published ${new Date(fit.publishedAt).toLocaleDateString()}`}>
      <View className="gap-4">
        {screeningNote(fit.screening) ? (
          <View role="status" className="gap-1 rounded-card border border-control-border bg-muted p-4">
            <Text className="text-xs font-bold uppercase tracking-widest text-foreground">{fit.screening?.status === 'blocked' ? 'Not shared' : 'Only you'}</Text>
            <Text className="text-sm leading-5 text-foreground">{screeningNote(fit.screening)}</Text>
          </View>
        ) : null}
        <OutfitPhoto uri={fit.imageUri} resizeMode="cover" className="aspect-[3/4] w-full rounded-card bg-muted" accessibilityRole="image" accessibilityLabel="Published outfit" />
        {fit.garments.map((garment, index) => (
          <View key={garment.id} className="gap-2 rounded-card border border-border bg-surface p-5">
            <Text className="text-lg font-semibold text-foreground">{garment.productName || `${garment.category} ${index + 1}`}</Text>
            <Text className="text-sm text-subtle">Category: {garment.category}</Text>
            {garment.customBrandName ? <Text className="text-sm text-subtle">Brand or maker: {garment.customBrandName}</Text> : null}
            {garment.customRetailerName ? <Text className="text-sm text-subtle">Retailer: {garment.customRetailerName}</Text> : null}
            {garment.customStoreLocationName ? <Text className="text-sm text-subtle">Store location: {garment.customStoreLocationName}</Text> : null}
            {garment.color ? <Text className="text-sm text-subtle">Color: {garment.color}</Text> : null}
            {garment.material ? <Text className="text-sm text-subtle">Material: {garment.material}</Text> : null}
            {garment.styleTags ? <Text className="text-sm text-subtle">Style: {garment.styleTags}</Text> : null}
            {garment.price ? <Text className="text-sm text-subtle">Price: {garment.price}</Text> : null}
            {garment.sourceType ? <Text className="text-sm capitalize text-subtle">Ownership/source: {garment.sourceType}</Text> : null}
            <GarmentKnowledge garment={garment} />
          </View>
        ))}
        <Pressable accessibilityRole="button" className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => router.replace('/portfolio')}>
          <Text className="font-semibold text-foreground">View Portfolio</Text>
        </Pressable>

        {/* Deleting asks first, on screen, since a dialog would not show on every platform. */}
        {confirmingDelete ? (
          <View accessibilityRole="alert" className="gap-3 rounded-card border border-danger bg-surface p-4">
            <Text className="font-semibold text-foreground">Delete this outfit?</Text>
            <Text className="text-sm leading-5 text-foreground">It is removed from your portfolio, and its photo is deleted from this device. This cannot be undone.</Text>
            <View className="flex-row flex-wrap gap-3">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete outfit permanently"
                className="min-h-11 items-center justify-center rounded-full border-2 border-danger bg-background px-5 py-3"
                onPress={() => {
                  deletePublished(fit.id);
                  router.replace('/portfolio');
                }}
              >
                <Text className="font-semibold text-danger">Delete</Text>
              </Pressable>
              <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full border border-control-border bg-background px-5 py-3" onPress={() => setConfirmingDelete(false)}>
                <Text className="font-semibold text-foreground">Keep outfit</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel="Delete this outfit" className="min-h-11 items-center justify-center self-center px-5 py-3" onPress={() => setConfirmingDelete(true)}>
            <Text className="font-semibold text-danger underline">Delete outfit</Text>
          </Pressable>
        )}
      </View>
    </ScreenShell>
  );
}

const GUIDES_PER_GARMENT = 3;

/** Links a tagged garment into the knowledge graph: its materials and the most relevant guides. */
function GarmentKnowledge({ garment }: { garment: Parameters<typeof guidesForTaggedGarment>[0] }) {
  const matched = materialsInText(garment.material);
  const garmentGuides = guidesForTaggedGarment(garment).slice(0, GUIDES_PER_GARMENT);
  if (!garmentGuides.length) return null;
  const name = (garment.productName || garment.category).toLowerCase();

  return (
    <View className="mt-2 gap-2 border-t border-border pt-3">
      <Text accessibilityRole="header" className="font-semibold text-foreground">Care & repair</Text>
      {matched.length ? (
        <View className="flex-row flex-wrap gap-2">
          {matched.map((material) => (
            <Pressable key={material.id} accessibilityRole="link" accessibilityLabel={`About ${material.name}`} className="min-h-11 justify-center rounded-full border border-control-border bg-background px-4 py-2" onPress={() => router.push({ pathname: '/knowledge/material/[id]', params: { id: material.id } })}>
              <Text className="text-sm font-semibold text-foreground">{material.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {garmentGuides.map((guide) => <GuideCard key={guide.id} guide={guide} context={`For your ${name}`} />)}
    </View>
  );
}
