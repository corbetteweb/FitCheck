import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, Platform, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { filterForCategories } from '@/features/care/links';
import { type Guide, materialsForGuide } from '@/features/knowledge/graph';
import { slideHeading, tutorialSlides } from '@/features/knowledge/tutorial';
import { useFabricAssets, useGarmentAssets } from '@/features/visual-content/assets';
import { garmentImageForMaterial, imagesForMaterial } from '@/features/visual-content/library';

function Bullets({ label, items }: { label: string; items: string[] }) {
  return (
    <View className="gap-2">
      <Text className="text-xs font-bold uppercase tracking-widest text-foreground">{label}</Text>
      <View role="list" aria-label={label} className="gap-1">
        {items.map((item) => <Text key={item} role="listitem" className="text-base leading-6 text-foreground">• {item}</Text>)}
      </View>
    </View>
  );
}

/** The first photo of a material the guide covers, as the tutorial's illustration. */
function useIllustration(guide: Guide) {
  const fabric = useFabricAssets();
  const garments = useGarmentAssets();
  for (const id of guide.materialIds) {
    const photo = imagesForMaterial(id)[0];
    if (photo && fabric[photo.assetId]) return { source: fabric[photo.assetId], alt: photo.alt };
    const garment = garmentImageForMaterial(id);
    if (garment && garments[garment.assetId]) return { source: garments[garment.assetId], alt: garment.alt };
  }
  return undefined;
}

/**
 * A guide as a step-by-step slideshow: what you need and what to watch for, one step per
 * slide, then where professional care takes over and where the advice comes from.
 */
export function GuideTutorial({ guide }: { guide: Guide }) {
  const slides = tutorialSlides(guide);
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const last = index === slides.length - 1;
  const illustration = useIllustration(guide);
  const materials = materialsForGuide(guide);
  const go = (delta: number) => setIndex((current) => Math.min(slides.length - 1, Math.max(0, current + delta)));

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (event.key === 'ArrowRight') go(1);
      if (event.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slides.length]);

  return (
    <View className="gap-4 rounded-card border border-border bg-surface p-5">
      <View className="gap-2">
        <Text className="text-xs font-bold uppercase tracking-widest text-accent">{slideHeading(slide, guide.steps.length)}</Text>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-1.5 flex-row gap-1">
          {slides.map((item, position) => <View key={position} className={`flex-1 rounded-full ${position <= index ? 'bg-primary' : 'bg-muted'}`} />)}
        </View>
      </View>

      <View accessibilityLiveRegion="polite" aria-live="polite" className="min-h-48 gap-4">
        {slide.kind === 'overview' ? (
          <>
            {illustration ? (
              <View className="overflow-hidden rounded-lg bg-muted">
                {/* A fixed height in style: on web a bundled image otherwise takes its file's own size. */}
                <Image source={illustration.source} resizeMode="cover" style={{ width: '100%', height: 180 }} accessibilityRole="image" accessibilityLabel={illustration.alt} />
              </View>
            ) : null}
            {guide.tools?.length ? <Bullets label="You will need" items={guide.tools} /> : null}
            {materials.length ? <Text className="text-sm text-subtle">For: {materials.map((material) => material.name).join(', ')}</Text> : null}
            {guide.warnings?.length ? (
              <View className="gap-2 rounded-lg border border-danger p-3">
                <Bullets label="Take care" items={guide.warnings} />
              </View>
            ) : null}
          </>
        ) : slide.kind === 'step' ? (
          <Text accessibilityLabel={`Step ${slide.step} of ${guide.steps.length}: ${slide.text}`} className="text-2xl leading-9 text-foreground">{slide.text}</Text>
        ) : (
          <>
            {guide.seeASpecialist ? (
              <View className="gap-2 rounded-lg bg-muted p-4">
                <Text className="text-xs font-bold uppercase tracking-widest text-foreground">When to see a specialist</Text>
                <Text className="text-base leading-6 text-foreground">{guide.seeASpecialist}</Text>
                {guide.specialists?.length ? (
                  <Pressable accessibilityRole="link" accessibilityLabel="Find a specialist near you" className="min-h-11 justify-center self-start" onPress={() => router.push({ pathname: '/care', params: { filter: filterForCategories(guide.specialists ?? []).id } })}>
                    <Text className="text-sm font-semibold text-foreground underline">Find a specialist near you</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : (
              <Text className="text-base leading-6 text-foreground">If the garment is valuable, delicate or already damaged, or the label says dry clean only, ask a cleaner, tailor or repair specialist instead.</Text>
            )}
            {guide.sources?.length ? (
              <View className="gap-1">
                <Text className="text-xs font-bold uppercase tracking-widest text-foreground">Sources</Text>
                {guide.sources.map((source) => (
                  <Pressable key={source.url} accessibilityRole="link" accessibilityLabel={`Source: ${source.label}`} className="min-h-11 justify-center self-start" onPress={() => void Linking.openURL(source.url)}>
                    <Text className="text-sm text-foreground underline">{source.label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Text className="text-xs leading-5 text-subtle">General guidance only. Follow the garment's care label.</Text>
          </>
        )}
      </View>

      <View className="flex-row gap-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Previous step" accessibilityState={{ disabled: index === 0 }} disabled={index === 0} style={{ opacity: index === 0 ? 0.4 : 1 }} className="min-h-11 flex-1 items-center justify-center rounded-full border border-control-border bg-background px-5 py-3" onPress={() => go(-1)}>
          <Text className="font-semibold text-foreground">‹ Previous</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={last ? 'Start again' : index === 0 ? 'Start the steps' : 'Next step'} className="min-h-11 flex-1 items-center justify-center rounded-full bg-primary px-5 py-3" onPress={() => (last ? setIndex(0) : go(1))}>
          <Text className="font-semibold text-primary-foreground">{last ? 'Start again' : index === 0 ? 'Start ›' : 'Next ›'}</Text>
        </Pressable>
      </View>
    </View>
  );
}
