import { Text, View } from 'react-native';

import { GuideCard } from '@/components/knowledge/GuideCard';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { ScreenShell } from '@/components/ScreenShell';
import { type GuideTopic, guidesForTopic, materials, TOPIC_LABELS } from '@/features/knowledge/graph';

const TOPIC_ORDER: GuideTopic[] = ['care', 'repair', 'footwear', 'eyewear', 'alteration', 'longevity', 'construction', 'provenance', 'reuse'];

export default function KnowledgeScreen() {
  return (
    <ScreenShell eyebrow="Care & knowledge" title="Know what you wear" description="How materials behave, how to care for and repair them, and how to give clothes a long life. Always check the care label first.">
      <View className="gap-6">
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Materials</Text>
          <View className="flex-row flex-wrap gap-3">
            {materials.map((material) => <MaterialTile key={material.id} material={material} />)}
          </View>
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
