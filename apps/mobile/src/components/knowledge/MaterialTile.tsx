import { router } from 'expo-router';
import { Image, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { FAMILY_LABELS, type Material } from '@/features/knowledge/graph';
import { FABRIC_ASSETS } from '@/features/visual-content/assets';
import { imagesForMaterial } from '@/features/visual-content/library';

/** Visual card for a material: its photo (or a colour swatch) with the name and family as text. */
export function MaterialTile({ material, compact = false }: { material: Material; compact?: boolean }) {
  const photo = imagesForMaterial(material.id)[0];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${material.name}, ${FAMILY_LABELS[material.family]}. ${material.summary}`}
      className={`overflow-hidden rounded-card border border-border bg-surface ${compact ? 'w-36' : 'basis-[47%] grow'}`}
      onPress={() => router.push({ pathname: '/knowledge/material/[id]', params: { id: material.id } })}
    >
      {photo ? (
        // Decorative here: the tile's label names the material. Sized in style for web.
        <Image source={FABRIC_ASSETS[photo.assetId]} resizeMode="cover" style={{ width: '100%', height: compact ? 64 : 96 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      ) : (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className={compact ? 'h-16' : 'h-24'} style={{ backgroundColor: material.swatch }} />
      )}
      <View className="gap-1 p-3">
        <Text className="font-semibold text-foreground">{material.name}</Text>
        <Text className="text-xs text-subtle">{FAMILY_LABELS[material.family]}</Text>
      </View>
    </Pressable>
  );
}
