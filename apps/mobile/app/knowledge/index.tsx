import { Image, Text, View } from 'react-native';

import { GuideCard } from '@/components/knowledge/GuideCard';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { ScreenShell } from '@/components/ScreenShell';
import { fashionCultures } from '@/features/knowledge/culture';
import { type GuideTopic, guidesForTopic, materials, TOPIC_LABELS } from '@/features/knowledge/graph';
import { contextualImages } from '@/features/visual-content/library';

const FABRIC_ASSETS: Record<string, any> = {
  '114650906': require('../../assets/fabric/AdobeStock_114650906.jpeg'),
  '184276085': require('../../assets/fabric/AdobeStock_184276085.jpeg'),
  '231104620': require('../../assets/fabric/AdobeStock_231104620.jpeg'),
  '313382932': require('../../assets/fabric/AdobeStock_313382932.jpeg'),
  '379720537': require('../../assets/fabric/AdobeStock_379720537.jpeg'),
  '384939942': require('../../assets/fabric/AdobeStock_384939942.jpeg'),
  '394620694': require('../../assets/fabric/AdobeStock_394620694.jpeg'),
  '447348119': require('../../assets/fabric/AdobeStock_447348119.jpeg'),
  '456905390': require('../../assets/fabric/AdobeStock_456905390.jpeg'),
  '475083129': require('../../assets/fabric/AdobeStock_475083129.jpeg'),
  '501197689': require('../../assets/fabric/AdobeStock_501197689.jpeg'),
  '515516923': require('../../assets/fabric/AdobeStock_515516923.jpeg'),
  '559539715': require('../../assets/fabric/AdobeStock_559539715.jpeg'),
  '649133318': require('../../assets/fabric/AdobeStock_649133318.jpeg'),
};

const TOPIC_ORDER: GuideTopic[] = ['care', 'repair', 'footwear', 'eyewear', 'alteration', 'longevity', 'construction', 'provenance', 'reuse'];

export default function KnowledgeScreen() {
  return (
    <ScreenShell eyebrow="Care & knowledge" title="Know what you wear" description="How materials behave, where fashion traditions develop, and how to care for and extend the life of clothes. Always check the care label first.">
      <View className="gap-6">
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Materials in context</Text>
          <Text className="text-sm leading-5 text-subtle">Explore fibres, constructions and material textures through licensed reference imagery.</Text>
          <View className="flex-row flex-wrap gap-3">
            {contextualImages.slice(0, 6).map((image) => (
              <View key={image.id} className="w-[47%] overflow-hidden rounded-2xl border border-border bg-surface">
                <Image source={FABRIC_ASSETS[image.assetId]} accessibilityLabel={image.alt} className="h-32 w-full" resizeMode="cover" />
                <Text className="px-3 py-2 text-xs text-subtle">Adobe Stock · {image.providerAssetId}</Text>
              </View>
            ))}
          </View>
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Materials</Text>
          <View className="flex-row flex-wrap gap-3">
            {materials.map((material) => <MaterialTile key={material.id} material={material} />)}
          </View>
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Regions & cultures</Text>
          <Text className="text-sm leading-5 text-subtle">Fashion can carry several histories at once. These starting points keep geography, communities, influences and contemporary interpretations distinct.</Text>
          {fashionCultures.map((culture) => (
            <View key={culture.id} className="gap-2 rounded-2xl border border-border bg-surface p-4">
              <Text className="text-base font-semibold text-foreground">{culture.name}</Text>
              <Text className="text-sm text-subtle">{culture.regions.join(' · ')}</Text>
              <Text className="text-sm leading-5 text-foreground">{culture.historicalInfluences.join(' ')}</Text>
              <Text className="text-xs leading-5 text-subtle">{culture.contemporaryInterpretations.join(' ')}</Text>
            </View>
          ))}
        </View>
        {TOPIC_ORDER.map((topic) => (
          <View key={topic} className="gap-3">
            <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">{TOPIC_LABELS[topic]}</Text>
            {guidesForTopic(topic).map((guide) => <GuideCard key={guide.id} guide={guide} />)}
          </View>
        ))}
      </View>
    </ScreenShell>
  );
}
