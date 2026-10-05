import { router, useLocalSearchParams } from 'expo-router';
import { Image, Linking, ScrollView, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { GuideCard } from '@/components/knowledge/GuideCard';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { ScreenShell } from '@/components/ScreenShell';
import { FAMILY_LABELS, fibersForMaterial, findMaterial, guidesForMaterial } from '@/features/knowledge/graph';
import { FABRIC_ASSETS } from '@/features/visual-content/assets';
import { imagesForMaterial } from '@/features/visual-content/library';

export default function MaterialScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const material = findMaterial(id);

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
  const related = material.relatedMaterialIds.map(findMaterial).filter((item) => item !== undefined);
  const fibers = fibersForMaterial(material);
  const sources = [...new Map(fibers.flatMap((fiber) => fiber.sources).map((source) => [source.url, source])).values()];
  const facts = fibers.flatMap((fiber) => Object.entries(fiber.properties).filter(([, value]) => value).map(([key, value]) => ({ fiber: fiber.name, key, value: value as string })));
  const FACT_LABELS: Record<string, string> = { absorbency: 'Absorbency', elasticity: 'Elasticity', wrinkleResistance: 'Wrinkle resistance', heatSensitivity: 'Heat sensitivity', abrasionSensitivity: 'Abrasion', pillingTendency: 'Pilling', odorCharacteristics: 'Odour' };

  return (
    <ScreenShell eyebrow={FAMILY_LABELS[material.family]} title={material.name} description={material.summary}>
      <View className="gap-6">
        {photos.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3" accessibilityLabel={`Photos of ${material.name.toLowerCase()}`}>
            {photos.map((photo) => (
              <View key={photo.id} className="overflow-hidden rounded-card border border-border">
                {/* Sized in style: on web a bundled image otherwise takes its file's own size. */}
                <Image source={FABRIC_ASSETS[photo.assetId]} resizeMode="cover" style={{ width: photos.length > 1 ? 260 : 320, height: 180 }} accessibilityRole="image" accessibilityLabel={photo.alt} />
              </View>
            ))}
          </ScrollView>
        ) : (
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-28 rounded-card border border-border" style={{ backgroundColor: material.swatch }} />
        )}
        <View className="gap-2">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">How it ages</Text>
          <Text className="text-base leading-6 text-foreground">{material.ageing}</Text>
        </View>
        {facts.length ? (
          <View className="gap-2">
            <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Fibre facts</Text>
            {facts.map((fact) => (
              <Text key={`${fact.fiber}-${fact.key}`} className="text-sm leading-5 text-foreground">
                <Text className="font-semibold">{fibers.length > 1 ? `${fact.fiber} · ` : ''}{FACT_LABELS[fact.key] ?? fact.key}:</Text> {fact.value}
              </Text>
            ))}
          </View>
        ) : null}
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Care, repair and longevity</Text>
          {guidesForMaterial(material.id).map((guide) => <GuideCard key={guide.id} guide={guide} />)}
        </View>
        {related.length ? (
          <View className="gap-3">
            <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Related materials</Text>
            <View className="flex-row flex-wrap gap-3">{related.map((item) => <MaterialTile key={item.id} material={item} />)}</View>
          </View>
        ) : null}
        {sources.length ? (
          <View className="gap-2">
            <Text accessibilityRole="header" className="font-semibold text-foreground">Sources</Text>
            {sources.map((source) => (
              <Pressable key={source.url} accessibilityRole="link" accessibilityLabel={`${source.label} (opens in browser)`} className="min-h-11 justify-center" onPress={() => void Linking.openURL(source.url)}>
                <Text className="text-sm text-foreground underline">{source.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <Text className="text-xs leading-5 text-subtle">General guidance only. Follow the garment's care label, and ask a specialist about valuable or delicate pieces.</Text>
      </View>
    </ScreenShell>
  );
}
