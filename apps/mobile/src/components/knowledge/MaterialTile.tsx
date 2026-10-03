import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { FAMILY_LABELS, type Material } from '@/features/knowledge/graph';

/** Visual card for a material: a decorative swatch with the name and family as text. */
export function MaterialTile({ material, compact = false }: { material: Material; compact?: boolean }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${material.name}, ${FAMILY_LABELS[material.family]}. ${material.summary}`}
      className={`overflow-hidden rounded-card border border-border bg-surface ${compact ? 'w-36' : 'basis-[47%] grow'}`}
      onPress={() => router.push({ pathname: '/knowledge/material/[id]', params: { id: material.id } })}
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className={compact ? 'h-16' : 'h-24'} style={{ backgroundColor: material.swatch }} />
      <View className="gap-1 p-3">
        <Text className="font-semibold text-foreground">{material.name}</Text>
        <Text className="text-xs text-subtle">{FAMILY_LABELS[material.family]}</Text>
      </View>
    </Pressable>
  );
}
