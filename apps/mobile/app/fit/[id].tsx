import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { type ScrollView, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ErrorNotice } from '@/components/ErrorNotice';
import { GuideCard } from '@/components/knowledge/GuideCard';
import { RadioChoice } from '@/components/forms/FormControls';
import { PhotoGallery } from '@/components/outfit/PhotoGallery';
import { ScreenShell } from '@/components/ScreenShell';
import { screeningNote } from '@/features/fitcheck/screening';
import { describeAppError } from '@/features/errors/appError';
import { materialsInText } from '@/features/knowledge/graph';
import { guidesForTaggedGarment } from '@/features/knowledge/garmentGuides';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { canShareFrom, closetOf, effectiveVisibility, type Visibility, visibilityNote } from '@/features/fitcheck/closets';
import { garmentName, tagImageId } from '@/features/fitcheck/outfits';

export default function FitDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { isHydrated, recordLookView, getPublishedFitCheck, editPublished, deletePublished, setOutfitVisibility, closets, storageError, retryStorage } = useFitCheck();
  const fit = id ? getPublishedFitCheck(id) : undefined;
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [highlighted, setHighlighted] = useState<string>();
  const scrollRef = useRef<ScrollView>(null);
  // Where the photo is in the scrolling content: the details list's top plus the photo's.
  const photoTop = useRef({ list: 0, gallery: 0 });

  const loadedLookId = isHydrated ? fit?.id : undefined;
  useFocusEffect(useCallback(() => {
    if (loadedLookId) recordLookView(loadedLookId);
  }, [loadedLookId, recordLookView]));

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

  const closet = closetOf(closets, fit);
  const shared = effectiveVisibility(fit, closet) === 'community';
  const note = shared ? screeningNote(fit.screening) : visibilityNote(fit, closet);

  return (
    <ScreenShell scrollRef={scrollRef} eyebrow="My Wardrobe · Wearence Editorial" title="My Wardrobe" description={`Saved ${new Date(fit.publishedAt).toLocaleDateString()}${closets.length > 1 && closet ? ` in ${closet.name}` : ''}`}>
      <View className="gap-6 rounded-3xl p-4" style={{ backgroundColor: "#F5F1E6" }} onLayout={(event) => { photoTop.current.list = event.nativeEvent.layout.y; }}>
        {note ? (
          <View role="status" className="gap-1 rounded-card border border-control-border bg-muted p-4">
            <Text className="text-xs font-bold uppercase tracking-widest text-foreground">{shared && fit.screening?.status === 'blocked' ? 'Not shared' : 'Only you'}</Text>
            <Text className="text-sm leading-5 text-foreground">{note}</Text>
          </View>
        ) : null}
        <View onLayout={(event) => { photoTop.current.gallery = event.nativeEvent.layout.y; }}>
          <PhotoGallery images={fit.images} garments={fit.garments} selectedGarmentId={highlighted} onSelectGarment={setHighlighted} />
        </View>
        <View className="rounded-2xl p-5" style={{ backgroundColor: "#36172E" }}><Text accessibilityRole="header" style={{ fontFamily: "Georgia", fontSize: 28, color: "#FFF9F0" }}>Garments & details</Text></View>
        {fit.garments.map((garment, index) => (
          <View key={garment.id} className={`gap-3 rounded-2xl bg-surface p-5 ${highlighted === garment.id ? 'border-2 border-primary' : 'border border-border'}`}>
            <View className="flex-row items-start gap-3"><Text style={{ fontFamily: "Georgia", fontSize: 38, color: "#76505E" }}>{String(index + 1).padStart(2, "0")}.</Text><Text style={{ fontFamily: "Georgia", fontSize: 24, flexShrink: 1, color: "#211D1C" }}>{garmentName(garment)}</Text></View>
            <Text className="text-sm text-subtle">Category: {garment.category}</Text>
            {garment.customBrandName ? <Text className="text-sm text-subtle">Brand or maker: {garment.customBrandName}</Text> : null}
            {garment.customRetailerName ? <Text className="text-sm text-subtle">Retailer: {garment.customRetailerName}</Text> : null}
            {garment.customStoreLocationName ? <Text className="text-sm text-subtle">Store location: {garment.customStoreLocationName}</Text> : null}
            {garment.color ? <Text className="text-sm text-subtle">Color: {garment.color}</Text> : null}
            {[garment.footwearType, garment.size && `Size: ${garment.size}${garment.sizeSystem ? ` (${garment.sizeSystem})` : ''}`, garment.styleCode && `Style: ${garment.styleCode}`, garment.madeIn && `Made in: ${garment.madeIn}`, garment.construction && `Construction: ${garment.construction}`, garment.category === 'Shoes' && garment.upperMaterial && `Upper: ${garment.upperMaterial}`, garment.category === 'Shoes' && garment.liningMaterial && `Lining: ${garment.liningMaterial}`, garment.category === 'Shoes' && garment.soleMaterial && `Sole: ${garment.soleMaterial}`, garment.careText && `Label care: ${garment.careText}`].filter(Boolean).map((detail, index) => <Text key={index} className="text-sm text-subtle">{detail}</Text>)}
            {garment.material ? <Text className="text-sm text-subtle">Material: {garment.material}</Text> : null}
            {garment.styleTags ? <Text className="text-sm text-subtle">Style: {garment.styleTags}</Text> : null}
            {garment.price ? <Text className="text-sm text-subtle">Price: {garment.price}</Text> : null}
            {garment.sourceType ? <Text className="text-sm capitalize text-subtle">Ownership/source: {garment.sourceType}</Text> : null}
            {tagImageId(garment.imageTag, fit.images) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Show ${garmentName(garment)} on the photo`}
                accessibilityState={{ selected: highlighted === garment.id }}
                className="min-h-11 items-center justify-center self-start rounded-full border border-control-border bg-background px-4 py-2"
                onPress={() => {
                  setHighlighted(garment.id);
                  // The page's top padding (28) sits above the list; stop 12 short of the photo.
                  scrollRef.current?.scrollTo({ y: Math.max(0, photoTop.current.list + photoTop.current.gallery + 16), animated: true });
                }}
              >
                <Text className="text-sm font-semibold text-foreground">{highlighted === garment.id ? '✓ Shown on photo' : 'Show on photo'}</Text>
              </Pressable>
            ) : (
              <Text className="text-sm text-subtle">Not marked on a photo.</Text>
            )}
            <GarmentKnowledge garment={garment} />
          </View>
        ))}
        <View className="rounded-xl border border-border bg-surface p-4"><Text accessibilityRole="header" style={{ fontFamily: "Georgia", fontSize: 23, color: "#211D1C" }}>Fabric Facts & Care</Text><Text className="mt-2 text-sm leading-5 text-subtle">Explore each tagged garment below for material guidance. Always follow its actual care label.</Text></View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit this outfit"
          accessibilityHint="Change its photos and garment details"
          className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4"
          onPress={() => {
            editPublished(fit.id);
            router.push('/categorize');
          }}
        >
          <Text className="font-semibold text-primary-foreground">Edit photos and outfit</Text>
        </Pressable>

        {canShareFrom(closet) ? (
          <View className="gap-2 rounded-card border border-border bg-surface p-5">
            <RadioChoice<Visibility>
              label="Who can see this outfit?"
              options={[{ value: 'private', label: 'Only me (private)' }, { value: 'community', label: 'Community' }]}
              value={fit.visibility}
              onChange={(visibility) => setOutfitVisibility(fit.id, visibility)}
            />
            <Text className="text-sm leading-5 text-subtle">Changing this keeps the outfit and its details. Photos are checked before they are shared.</Text>
          </View>
        ) : null}
        <Pressable accessibilityRole="button" className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => router.replace('/portfolio')}>
          <Text className="font-semibold text-foreground">View Portfolio</Text>
        </Pressable>

        {/* Deleting asks first, on screen, since a dialog would not show on every platform. */}
        {confirmingDelete ? (
          <View accessibilityRole="alert" className="gap-3 rounded-card border border-danger bg-surface p-4">
            <Text className="font-semibold text-foreground">Delete this outfit?</Text>
            <Text className="text-sm leading-5 text-foreground">It is removed from your portfolio, and its photos are deleted from this device. This cannot be undone.</Text>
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
