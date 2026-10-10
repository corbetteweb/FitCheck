import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Image, Linking, Platform, Text, useWindowDimensions, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { ScreenShell } from '@/components/ScreenShell';
import { FAMILY_LABELS, fibersForMaterial, findMaterial, guidesForMaterial, materials, TOPIC_LABELS } from '@/features/knowledge/graph';
import { FABRIC_ASSETS, useFabricAssets, useGarmentAssets } from '@/features/visual-content/assets';
import { usePreferences } from '@/features/preferences/PreferencesContext';
import { garmentImageForMaterial, imagesForMaterial } from '@/features/visual-content/library';

// The editorial palette of the Wearence design reference.
const PAPER = '#F5F1E6';
const INK = '#211D1C';
const MAUVE = '#76505E';
const RULE = '#B79AA5';
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });
const FACT_LABELS: Record<string, string> = { absorbency: 'Absorbency', elasticity: 'Elasticity', wrinkleResistance: 'Wrinkle resistance', heatSensitivity: 'Heat sensitivity', abrasionSensitivity: 'Abrasion', pillingTendency: 'Pilling', odorCharacteristics: 'Odour' };

function Pill({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-full px-3 py-1" style={{ backgroundColor: MAUVE }}>
      <Text className="text-xs" style={{ color: '#FFF9F0' }}>{children}</Text>
    </View>
  );
}

function Section({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return (
    <View className="gap-3">
      <View className="flex-row items-baseline gap-3">
        <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontFamily: SERIF, fontSize: 34, color: RULE }}>{number}.</Text>
        <Text accessibilityRole="header" style={{ fontFamily: SERIF, fontSize: 30, color: INK, flexShrink: 1 }}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function Fact({ symbol, label, value, first = false }: { symbol: string; label: string; value: string; first?: boolean }) {
  return (
    <View className="min-w-36 flex-1 basis-40 flex-row gap-2 px-3 py-2" style={first ? undefined : { borderLeftWidth: 1, borderLeftColor: RULE }}>
      <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontSize: 18, color: MAUVE }}>{symbol}</Text>
      <View className="flex-1">
        <Text className="text-sm font-semibold" style={{ color: INK }}>{label}:</Text>
        <Text className="text-sm leading-5" style={{ color: INK }}>{value}</Text>
      </View>
    </View>
  );
}

/** Full-size bookmark with two diagonal strokes outlining its bottom notch. */
function Bookmark({ color, filled }: { color: string; filled: boolean }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 20, height: 26 }}>
      <View style={{ position: 'absolute', top: 1, left: 1, width: 18, height: 24, borderTopWidth: 1.8, borderLeftWidth: 1.8, borderRightWidth: 1.8, borderColor: color, backgroundColor: filled ? color : 'transparent', borderTopLeftRadius: 2, borderTopRightRadius: 2 }} />
      <View style={{ position: 'absolute', bottom: 1, left: 1, width: 0, height: 0, borderLeftWidth: 9, borderRightWidth: 9, borderBottomWidth: 6, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: PAPER }} />
      <View style={{ position: 'absolute', top: 21, left: 1, width: 10.8, height: 1.8, borderRadius: 1, backgroundColor: color, transform: [{ rotate: '-34deg' }] }} />
      <View style={{ position: 'absolute', top: 21, right: 1, width: 10.8, height: 1.8, borderRadius: 1, backgroundColor: color, transform: [{ rotate: '34deg' }] }} />
    </View>
  );
}

export default function MaterialScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const material = findMaterial(id);
  const { isHydrated, savedMaterialIds, toggleSavedMaterial } = usePreferences();
  const garmentAssets = useGarmentAssets();
  const fabricAssets = useFabricAssets();
  const { width: windowWidth } = useWindowDimensions();

  if (!material) {
    return (
      <ScreenShell eyebrow="Materials" title="Material not found" description="This material is not in the knowledge library yet.">
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/knowledge')}>
          <Text className="font-semibold text-primary-foreground">Browse materials</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const photos = imagesForMaterial(material.id);
  const hero = photos[0];
  const detail = photos[1] ?? photos[0];
  const garment = garmentImageForMaterial(material.id);
  // The card's content width on a phone (page and card padding are 20 each side), at most 320.
  const garmentWidth = Math.min(320, windowWidth - 80);
  const related = material.relatedMaterialIds.map(findMaterial).filter((item) => item !== undefined);
  const guides = guidesForMaterial(material.id);
  const fibers = fibersForMaterial(material);
  const sources = [...new Map(fibers.flatMap((fiber) => fiber.sources).map((source) => [source.url, source])).values()];
  const facts = fibers.flatMap((fiber) => Object.entries(fiber.properties).filter(([, value]) => value).map(([key, value]) => ({ fiber: fiber.name, key, value: value as string })));
  const labelNames = material.aliases.filter((alias) => alias.toLowerCase() !== material.name.toLowerCase());
  const saved = savedMaterialIds.includes(material.id);
  const nextMaterial = materials[(materials.findIndex((item) => item.id === material.id) + 1) % materials.length];
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/knowledge');
  };
  const family = FAMILY_LABELS[material.family];
  const careGuide = guides.find((guide) => guide.topic === 'care' || guide.topic === 'footwear');
  const constructionGuide = guides.find((guide) => guide.topic === 'construction');
  const words = [material.summary, material.ageing, ...facts.map((fact) => fact.value), ...guides.flatMap((guide) => [guide.title, guide.summary])].join(' ').split(/\s+/).length;
  const readingMinutes = Math.max(1, Math.round(words / 200));

  return (
    <ScreenShell header={false} backdrop={hero ? fabricAssets[hero.assetId] : undefined} eyebrow={`Wearence Editorial · ${FAMILY_LABELS[material.family]}`} title={material.name} description={material.summary}>
      <View style={{ backgroundColor: PAPER, borderRadius: 24, shadowColor: INK, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.12, shadowRadius: 12, elevation: 3 }}>
      <View className="overflow-hidden rounded-3xl" style={{ backgroundColor: PAPER }}>
        {/* Hero: the title over the fabric, which fades into the paper. */}
        <View style={{ minHeight: 260 }}>
          {hero ? (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '70%' }}>
              <Image source={fabricAssets[hero.assetId]} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
              <LinearGradient colors={[PAPER, 'rgba(245,241,230,0)']} start={{ x: 0, y: 0.5 }} end={{ x: 0.45, y: 0.5 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
              <LinearGradient colors={['rgba(245,241,230,0)', PAPER]} start={{ x: 0.5, y: 0.6 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
            </View>
          ) : null}
          <View className="gap-6 p-5">
            <View className="items-start">
              <Pressable accessibilityRole="button" accessibilityLabel="Go back to materials" className="min-h-11 min-w-11 items-center justify-center px-2" onPress={goBack}>
                <Text style={{ color: INK, fontSize: 16, fontWeight: '600' }}>‹ Back</Text>
              </Pressable>
            </View>
            <View className="flex-row flex-wrap justify-between gap-2">
              <Pill>{`Topic: ${FAMILY_LABELS[material.family]} | Reading time: ${readingMinutes} min`}</Pill>
              <Pill>Wearence Editorial</Pill>
            </View>
            <Text accessibilityRole="header" style={{ fontFamily: SERIF, fontSize: 48, lineHeight: 54, color: INK, maxWidth: 340 }}>The Story of {material.name}</Text>
          </View>
        </View>

        <View className="gap-9 px-5 pb-6">
          <Section number="01" title="Origins">
            <View className="flex-row flex-wrap items-center gap-4">
              {garment ? (
                <View className="overflow-hidden rounded-2xl">
                  {/* Sized in style: on web a bundled image otherwise takes its file's own size. */}
                  <Image source={garmentAssets[garment.assetId]} resizeMode="cover" style={{ width: garmentWidth, height: Math.round((garmentWidth * 768) / 1408) }} accessibilityRole="image" accessibilityLabel={garment.alt} />
                </View>
              ) : null}
              <Text className="min-w-48 flex-1 basis-56 text-base leading-6" style={{ color: INK }}>{material.summary}</Text>
            </View>
            <View className="py-4" style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: RULE }}>
              <Text style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 21, lineHeight: 30, color: INK }}>“{material.ageing}”</Text>
            </View>
          </Section>

          <Section number="02" title="Materials">
            <View className="flex-row flex-wrap gap-4">
              <View className="min-w-48 flex-1 basis-56 gap-4">
                {/* One group per fibre, headed by its name when there is more than one. */}
                {fibers.map((fiber) => {
                  const own = facts.filter((fact) => fact.fiber === fiber.name);
                  if (!own.length) return null;
                  return (
                    <View key={fiber.name} className="gap-1">
                      {fibers.length > 1 ? <Text accessibilityRole="header" className="text-xs font-bold uppercase tracking-widest" style={{ color: MAUVE }}>{fiber.name}</Text> : null}
                      {own.map((fact) => (
                        <Text key={fact.key} className="text-base leading-6" style={{ color: INK }}>
                          <Text className="font-semibold">{FACT_LABELS[fact.key] ?? fact.key}:</Text> {fact.value}
                        </Text>
                      ))}
                    </View>
                  );
                })}
                {labelNames.length ? (
                  <Text className="text-base leading-6" style={{ color: INK }}>On labels it may appear as {labelNames.join(', ')}.</Text>
                ) : null}
              </View>
              {detail ? (
                <View className="overflow-hidden rounded-2xl">
                  {/* Sized in style: on web a bundled image otherwise takes its file's own size. */}
                  <Image source={FABRIC_ASSETS[detail.assetId]} resizeMode="cover" style={{ width: 200, height: 200 }} accessibilityRole="image" accessibilityLabel={detail.alt} />
                </View>
              ) : (
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="rounded-2xl" style={{ width: 200, height: 200, backgroundColor: material.swatch }} />
              )}
            </View>
          </Section>

          <Section number="03" title="Care">
            {guides.length ? (
              <View style={{ borderTopWidth: 1, borderColor: RULE }}>
                {guides.map((guide) => (
                  <Pressable
                    key={guide.id}
                    accessibilityRole="link"
                    accessibilityLabel={`${TOPIC_LABELS[guide.topic]} guide: ${guide.title}. ${guide.summary}`}
                    className="min-h-11 flex-row items-center gap-3 py-3"
                    style={{ borderBottomWidth: 1, borderColor: RULE }}
                    onPress={() => router.push({ pathname: '/knowledge/guide/[id]', params: { id: guide.id } })}
                  >
                    <View className="flex-1 gap-1">
                      <Text className="text-xs font-bold uppercase tracking-widest" style={{ color: MAUVE }}>{TOPIC_LABELS[guide.topic]}</Text>
                      <Text style={{ fontFamily: SERIF, fontSize: 18, color: INK }}>{guide.title}</Text>
                      <Text className="text-sm leading-5" style={{ color: '#5A4F4C' }}>{guide.summary}</Text>
                    </View>
                    <Text accessibilityElementsHidden importantForAccessibility="no" style={{ fontSize: 20, color: MAUVE }}>→</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Text className="text-xs leading-5" style={{ color: '#5A4F4C' }}>General guidance only. Follow the garment's care label, and ask a specialist about valuable or delicate pieces.</Text>
          </Section>

          <View className="gap-3 rounded-xl p-4" style={{ borderWidth: 1, borderColor: INK }}>
            <Text accessibilityRole="header" style={{ fontFamily: SERIF, fontSize: 23, color: INK }}>Fabric Facts & Care</Text>
            <View style={{ height: 1, backgroundColor: RULE }} />
            <View className="flex-row flex-wrap gap-y-2">
              <Fact first symbol="≋" label="Fabric" value={family === material.name ? material.name : `${material.name} · ${family}`} />
              {constructionGuide ? <Fact symbol="✂" label="Construction" value={constructionGuide.summary} /> : null}
              {careGuide ? <Fact symbol="◡" label="Care" value={careGuide.summary} /> : null}
            </View>
          </View>

          {related.length ? (
            <View className="gap-3">
              <Text accessibilityRole="header" style={{ fontFamily: SERIF, fontSize: 23, color: INK }}>Related materials</Text>
              <View className="flex-row flex-wrap gap-3">{related.map((item) => <MaterialTile key={item.id} material={item} />)}</View>
            </View>
          ) : null}

          <View className="flex-row flex-wrap items-center justify-between gap-3">
            <View className="min-w-48 flex-1 flex-row flex-wrap items-center gap-x-2">
              {sources.length ? <Text className="text-xs" style={{ color: INK }}>Sources:</Text> : null}
              {sources.map((source) => (
                <Pressable key={source.url} accessibilityRole="link" accessibilityLabel={`${source.label} (opens in browser)`} className="min-h-11 justify-center" onPress={() => void Linking.openURL(source.url)}>
                  <Text className="text-xs underline" style={{ color: INK }}>{source.label}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View className="flex-row items-center" style={{ borderTopWidth: 1, borderTopColor: RULE, paddingTop: 12 }}>
            <View className="flex-1 items-start">
              <Pressable accessibilityRole="button" accessibilityLabel="Go back to materials" className="min-h-11 min-w-11 justify-center px-2" onPress={goBack}>
                <Text style={{ color: INK, fontSize: 16, fontWeight: '600' }}>‹ Back</Text>
              </Pressable>
            </View>
            {/* Disabled until saved items load, so a tap never overwrites them. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? `Saved. Remove ${material.name} from your saved items` : `Save ${material.name} to your profile`}
              accessibilityState={{ selected: saved, disabled: !isHydrated }}
              disabled={!isHydrated}
              className="min-h-11 min-w-11 items-center justify-center"
              style={{ opacity: isHydrated ? 1 : 0.4 }}
              onPress={() => toggleSavedMaterial(material.id)}
            >
              <Bookmark color={INK} filled={saved} />
            </Pressable>
            <View className="flex-1 items-end">
              <Pressable accessibilityRole="button" accessibilityLabel={`Next material: ${nextMaterial.name}`} className="min-h-11 min-w-11 justify-center px-2" onPress={() => router.replace({ pathname: '/knowledge/material/[id]', params: { id: nextMaterial.id } })}>
                <Text style={{ color: INK, fontSize: 16, fontWeight: '600' }}>Next ›</Text>
              </Pressable>
            </View>
          </View>
          {saved ? <Text accessibilityLiveRegion="polite" className="text-center text-xs" style={{ color: '#5A4F4C' }}>Find it in Profile, under Saved.</Text> : null}
        </View>
      </View>
      </View>
    </ScreenShell>
  );
}
