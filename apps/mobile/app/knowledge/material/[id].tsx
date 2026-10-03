import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { GuideCard } from '@/components/knowledge/GuideCard';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { ScreenShell } from '@/components/ScreenShell';
import { FAMILY_LABELS, findMaterial, guidesForMaterial } from '@/features/knowledge/graph';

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

  const related = material.relatedMaterialIds.map(findMaterial).filter((item) => item !== undefined);

  return (
    <ScreenShell eyebrow={FAMILY_LABELS[material.family]} title={material.name} description={material.summary}>
      <View className="gap-6">
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-28 rounded-card border border-border" style={{ backgroundColor: material.swatch }} />
        <View className="gap-2">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">How it ages</Text>
          <Text className="text-base leading-6 text-foreground">{material.ageing}</Text>
        </View>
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
        <Text className="text-xs leading-5 text-subtle">General guidance only. Follow the garment's care label, and ask a specialist about valuable or delicate pieces.</Text>
      </View>
    </ScreenShell>
  );
}
