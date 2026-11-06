import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Linking, Platform, type ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { LinearGradient } from 'expo-linear-gradient';
import { OutfitPhoto } from '@/components/OutfitPhoto';
import { findBrand, findMaker, findRetailer, findStoreLocation } from '@/features/catalog/catalog';
import { useFabricAssets } from '@/features/visual-content/assets';

import { ErrorNotice } from '@/components/ErrorNotice';
import { GuideCard } from '@/components/knowledge/GuideCard';
import { RadioChoice } from '@/components/forms/FormControls';
import { PhotoGallery } from '@/components/outfit/PhotoGallery';
import { ScreenShell } from '@/components/ScreenShell';
import { screeningNote } from '@/features/fitcheck/screening';
import { describeAppError } from '@/features/errors/appError';
import { careGuideFor, fibersForMaterial, materialsInText } from '@/features/knowledge/graph';
import { guidesForTaggedGarment } from '@/features/knowledge/garmentGuides';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { canShareFrom, closetOf, effectiveVisibility, type Visibility, visibilityNote } from '@/features/fitcheck/closets';
import { outfitsUsingItem, type GarmentDraft, type OutfitImage, garmentName, tagImageId } from '@/features/fitcheck/outfits';

const PAPER = '#F5F1E6';
const INK = '#211D1C';
const PLUM = '#36172E';
const MAUVE = '#76505E';
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

export default function FitDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { inventory, closetOutfits, isHydrated, recordLookView, getPublishedFitCheck, editPublished, deletePublished, setOutfitVisibility, closets, storageError, retryStorage } = useFitCheck();
  const fit = id ? getPublishedFitCheck(id) : undefined;
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [highlighted, setHighlighted] = useState<string>();
  const scrollRef = useRef<ScrollView>(null);
  const fabricAssets = useFabricAssets();
  const { width } = useWindowDimensions();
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

  const focusGarment = fit.garments.find((garment) => garment.id === highlighted) ?? fit.garments[0];
  const sources = [...new Map(fit.garments.flatMap((garment) => materialsInText(garment.material).flatMap(fibersForMaterial).flatMap((fiber) => fiber.sources)).map((source) => [source.url, source])).values()];
  const edit = () => { editPublished(fit.id); router.push('/categorize'); };
  const back = () => { if (router.canGoBack()) router.back(); else router.replace('/portfolio'); };

  return (
    <ScreenShell header={false} scrollRef={scrollRef} backdrop={fabricAssets['hemp-canvas']} title="My Wardrobe" description="Your saved look, garment details, and fabric care.">
      <View className="gap-6">
        <View style={{ borderRadius: 24, backgroundColor: PAPER, shadowColor: INK, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.14, shadowRadius: 14, elevation: 4 }} onLayout={(event) => { photoTop.current.list = event.nativeEvent.layout.y; }}>
          <View className="overflow-hidden rounded-3xl" style={{ backgroundColor: PAPER }}>
            <View className="gap-5 px-5 pb-7 pt-3">
              <View className="flex-row items-center justify-between">
                <Pressable accessibilityRole="button" accessibilityLabel="Go back to wardrobe" className="min-h-11 min-w-11 justify-center" onPress={back}>
                  <Text style={{ color: INK, fontSize: 22 }}>‹ Back</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Edit this outfit" className="min-h-11 min-w-11 items-center justify-center" onPress={edit}>
                  <Text style={{ color: INK, fontSize: 20 }}>✎</Text>
                </Pressable>
              </View>
              <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: width >= 640 ? 64 : 44, lineHeight: width >= 640 ? 76 : 56, color: INK }}>My Wardrobe</Text>
            </View>

            <View className="flex-row items-start gap-3 pr-4 pb-5" onLayout={(event) => { photoTop.current.gallery = event.nativeEvent.layout.y; }}>
              <View style={{ width: '42%' }}>
                <PhotoGallery images={fit.images} garments={fit.garments} selectedGarmentId={highlighted} onSelectGarment={setHighlighted} showGarmentPicker={false} compact flushSide="left" />
              </View>
              <View className="flex-1 gap-2">
                <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontFamily: SERIF, fontSize: 42, color: MAUVE }}>01.</Text>
                <Text accessibilityRole="header" style={{ fontFamily: SERIF, fontSize: width >= 640 ? 28 : 21, color: INK }}>Your look</Text>
                {fit.garments.length ? fit.garments.map((garment, index) => (
                  <Pressable key={garment.id} accessibilityRole="button" accessibilityState={{ selected: highlighted === garment.id }} accessibilityLabel={'Highlight ' + garmentName(garment)} className="min-h-11 justify-center" onPress={() => setHighlighted(highlighted === garment.id ? undefined : garment.id)}>
                    <Text style={{ color: INK, fontSize: 14, lineHeight: 20 }}><Text style={{ fontWeight: '600' }}>{garmentName(garment)}: </Text>{garment.customBrandName || findBrand(garment.brandId)?.name || findMaker(garment.makerId)?.name || garment.material || 'Details not recorded'}{highlighted === garment.id ? ' ✓' : ''}</Text>
                  </Pressable>
                )) : <Text style={{ color: INK, fontSize: 14, lineHeight: 20 }}>Add garments to tell the story of this look.</Text>}
                <Text style={{ color: '#5A4F4C', fontSize: 12, lineHeight: 18 }}>Saved {new Date(fit.publishedAt).toLocaleDateString()}{closet ? ' · ' + closet.name : ''}</Text>
              </View>
            </View>

            <View className="gap-7 pt-6" style={{ backgroundColor: PLUM }}>
              {fit.garments.map((garment, index) => (
                <GarmentEditorial key={garment.id} garment={garment} index={index} images={fit.images} selected={highlighted === garment.id} onShow={() => {
                  setHighlighted(garment.id);
                  scrollRef.current?.scrollTo({ y: Math.max(0, photoTop.current.list + photoTop.current.gallery + 16), animated: true });
                }} />
              ))}
              <LinearGradient colors={[PLUM, '#897580', PAPER]} locations={[0, 0.62, 1]} style={{ paddingHorizontal: 12, paddingTop: 16, paddingBottom: 22, gap: 14 }}>
                <FabricCare garment={focusGarment} />
                {sources.length ? <View className="flex-row flex-wrap items-center gap-x-2 px-2">
                  <Text style={{ color: INK, fontSize: 11 }}>Sources:</Text>
                  {sources.map((source) => <Pressable key={source.url} accessibilityRole="link" accessibilityLabel={source.label + ' (opens in browser)'} className="min-h-11 justify-center" onPress={() => void Linking.openURL(source.url)}><Text style={{ color: INK, fontSize: 11, textDecorationLine: 'underline' }}>{source.label}</Text></Pressable>)}
                </View> : null}
                <Text style={{ color: '#5A4F4C', fontSize: 11, lineHeight: 17, paddingHorizontal: 8 }}>Follow the garment’s actual care label. Edit the outfit to add or replace photos and label details.</Text>
              </LinearGradient>
            </View>
          </View>
        </View>

        <View className="gap-3 rounded-2xl p-5" style={{ backgroundColor: PAPER }}>
          <Text accessibilityRole="header" style={{ fontSize: 22, color: INK }}>Other outfits using these items</Text>
          {fit.garments.map(garment => {
            const related = outfitsUsingItem(closetOutfits, garment.id).filter(outfit => outfit.id !== fit.id);
            return <View key={garment.id} className="gap-2">
              <Text style={{ fontWeight: '600', color: INK }}>{garmentName(garment)}</Text>
              {inventory.some(item => item.id === garment.id && item.closetId === fit.closetId) ? <Pressable accessibilityRole="button" className="min-h-11 justify-center" onPress={() => router.push({ pathname: '/wardrobe-items', params: { itemId: garment.id } })}><Text style={{ color: MAUVE, textDecorationLine: 'underline' }}>View wardrobe item</Text></Pressable> : null}
              {related.length ? related.map(outfit => <Pressable key={outfit.id} accessibilityRole="button" className="min-h-11 justify-center" onPress={() => router.push({ pathname: '/fit/[id]', params: { id: outfit.id } })}>
                <Text style={{ color: MAUVE, textDecorationLine: 'underline' }}>{outfit.title || 'Outfit from ' + new Date(outfit.publishedAt).toLocaleDateString()}</Text>
              </Pressable>) : <Text style={{ color: INK }}>This item appears in this outfit only.</Text>}
            </View>;
          })}
        </View>
        <View className="gap-5 rounded-2xl p-5" style={{ backgroundColor: PAPER }}>
          <Text accessibilityRole="header" style={{ fontFamily: SERIF, fontSize: 24, color: INK }}>Manage this look</Text>
          {note ? <View role="status" className="gap-1">
            <Text style={{ color: INK, fontSize: 12, fontWeight: '700' }}>{shared && fit.screening?.status === 'blocked' ? 'Not shared' : shared ? 'Sharing status' : 'Only you'}</Text>
            <Text style={{ color: '#5A4F4C', fontSize: 13, lineHeight: 20 }}>{note}</Text>
          </View> : null}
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
            <Text className="text-sm leading-5 text-foreground">It is removed from your portfolio. Wardrobe items and photos still in use are kept. This cannot be undone.</Text>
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

function FabricCare({ garment }: { garment?: GarmentDraft }) {
  const care = garment ? careGuideFor(guidesForTaggedGarment(garment)) : undefined;
  const facts = [
    { symbol: '≋', label: 'Fabric', value: garment?.material || garment?.upperMaterial || 'Material not recorded' },
    { symbol: '✂', label: 'Construction', value: garment?.construction || 'Not recorded' },
    { symbol: '♧', label: 'Care', value: garment?.careText || care?.summary || 'Follow the garment care label.' },
  ];
  return (
    <View className="gap-3 rounded-lg p-3" style={{ backgroundColor: PAPER, borderWidth: 1, borderColor: '#847578' }}>
      <Text accessibilityRole="header" style={{ fontFamily: SERIF, fontSize: 23, color: INK }}>Fabric Facts & Care</Text>
      {garment ? <Text style={{ color: '#5A4F4C', fontSize: 11 }}>{garmentName(garment)}</Text> : null}
      <View style={{ height: 1, backgroundColor: MAUVE }} />
      <View className="flex-row flex-wrap gap-y-3">
        {facts.map((fact, index) => <View key={fact.label} style={{ flexGrow: 1, flexBasis: 90, paddingHorizontal: 6, borderLeftWidth: index ? 1 : 0, borderColor: '#B79AA5', gap: 4 }}>
          <Text style={{ color: INK, fontSize: 12, fontWeight: '700' }}><Text style={{ color: MAUVE }}>{fact.symbol} </Text>{fact.label}:</Text>
          <Text style={{ color: INK, fontSize: 12, lineHeight: 18 }}>{fact.value}</Text>
        </View>)}
      </View>
    </View>
  );
}

function GarmentEditorial({ garment, index, images, selected, onShow }: { garment: GarmentDraft; index: number; images: OutfitImage[]; selected: boolean; onShow: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const imageId = garment.flatLayImageId ?? tagImageId(garment.imageTag, images);
  // A tagged photo is the only photo known to show this garment. Never invent an item photo.
  const photo = images.find((image) => image.id === imageId);
  const brand = garment.customBrandName || findBrand(garment.brandId)?.name || findMaker(garment.makerId)?.name;
  const details = [
    garment.customRetailerName || findRetailer(garment.retailerId)?.name,
    garment.customStoreLocationName || findStoreLocation(garment.storeLocationId)?.name,
    garment.color && 'Color: ' + garment.color,
    garment.footwearType,
    garment.size && 'Size: ' + garment.size + (garment.sizeSystem ? ' (' + garment.sizeSystem + ')' : ''),
    garment.styleCode && 'Style: ' + garment.styleCode,
    garment.madeIn && 'Made in: ' + garment.madeIn,
    garment.category === 'Shoes' && garment.upperMaterial && 'Upper: ' + garment.upperMaterial,
    garment.category === 'Shoes' && garment.liningMaterial && 'Lining: ' + garment.liningMaterial,
    garment.category === 'Shoes' && garment.soleMaterial && 'Sole: ' + garment.soleMaterial,
    garment.styleTags && 'Style: ' + garment.styleTags,
    garment.price && 'Price: ' + garment.price,
    garment.sourceType && 'Source: ' + garment.sourceType,
  ].filter(Boolean);
  return (
    <View className="gap-3">
      {/* The photo runs to the right edge of the section, so its right corners are square. */}
      <View className={photo ? 'flex-row items-center pl-4' : 'flex-row items-center pl-4 pr-3'}>
        <View style={{ flex: 1, zIndex: 1, marginRight: photo ? -12 : 0 }}>
          <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontFamily: SERIF, fontSize: 44, color: PAPER, alignSelf: 'flex-end', marginRight: 18 }}>{String(index + 2).padStart(2, '0')}.</Text>
          <View className="gap-2 rounded-lg p-3" style={{ backgroundColor: PAPER, borderWidth: selected ? 2 : 0, borderColor: '#B79AA5' }}>
            <Text accessibilityRole="header" style={{ color: INK, fontSize: 15, lineHeight: 21 }}><Text style={{ fontWeight: '700' }}>Item: </Text>{garmentName(garment)}</Text>
            {brand ? <Text style={{ color: INK, fontSize: 14, lineHeight: 20 }}><Text style={{ fontWeight: '700' }}>Brand: </Text>{brand}</Text> : null}
            <Text style={{ color: INK, fontSize: 14, lineHeight: 20 }}><Text style={{ fontWeight: '700' }}>Material: </Text>{garment.material || 'Not recorded'}</Text>
            {photo ? <Pressable accessibilityRole="button" accessibilityLabel={'Show ' + garmentName(garment) + ' on the look photo'} accessibilityState={{ selected }} className="min-h-11 justify-center" onPress={onShow}><Text style={{ color: MAUVE, fontWeight: '600', fontSize: 12 }}>{selected ? '✓ Shown on photo' : 'Show on photo'}</Text></Pressable> : null}
            <Pressable accessibilityRole="button" accessibilityLabel={'Details and care for ' + garmentName(garment)} accessibilityState={{ expanded }} className="min-h-11 justify-center" onPress={() => setExpanded(!expanded)}><Text style={{ color: MAUVE, fontWeight: '600', fontSize: 12 }}>{expanded ? 'Hide details −' : 'Details & care +'}</Text></Pressable>
          </View>
        </View>
        {photo ? <View style={{ width: '43%', borderTopLeftRadius: 8, borderBottomLeftRadius: 8, overflow: 'hidden', backgroundColor: PAPER }}><OutfitPhoto uri={photo.uri} compactFallback resizeMode={garment.flatLayImageId ? 'contain' : 'cover'} className="aspect-[4/5] w-full" accessibilityRole="image" accessibilityLabel={'Outfit photo tagged with ' + garmentName(garment)} /></View> : null}
      </View>
      {expanded ? <View className="mx-4 gap-2 rounded-lg p-4" style={{ backgroundColor: PAPER }}>
        <Text style={{ color: INK, fontSize: 13 }}>Category: {garment.category}</Text>
        {details.map((detail, detailIndex) => <Text key={detailIndex} style={{ color: '#5A4F4C', fontSize: 13, lineHeight: 20 }}>{detail}</Text>)}
        {garment.construction ? <Text style={{ color: '#5A4F4C', fontSize: 13 }}>Construction: {garment.construction}</Text> : null}
        {garment.careText ? <Text style={{ color: '#5A4F4C', fontSize: 13, lineHeight: 20 }}>Label care: {garment.careText}</Text> : null}
        {!photo ? <Text style={{ color: '#5A4F4C', fontSize: 13 }}>Not marked on a photo.</Text> : null}
        <GarmentKnowledge garment={garment} />
      </View> : null}
    </View>
  );
}
