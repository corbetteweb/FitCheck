import { router } from 'expo-router';
import { Image, Text, View } from 'react-native';
import { useState } from 'react';
import { Pressable } from '@/components/Pressable';

import { GuideCard } from '@/components/knowledge/GuideCard';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { ScreenShell } from '@/components/ScreenShell';
import { fashionCultures } from '@/features/knowledge/culture';
import { findMaterial, type GuideTopic, guidesForTopic, materials, TOPIC_LABELS } from '@/features/knowledge/graph';
import { FABRIC_ASSETS, useFabricAssets } from '@/features/visual-content/assets';
import { contextualImages } from '@/features/visual-content/library';

const TOPIC_ORDER: GuideTopic[] = ['care', 'repair', 'footwear', 'eyewear', 'alteration', 'longevity', 'construction', 'provenance', 'reuse'];

export default function KnowledgeScreen() {
  const fabricAssets = useFabricAssets();
  const [visibleImageCount, setVisibleImageCount] = useState(4);
  return (
    <ScreenShell eyebrow="Care & knowledge" title="Know what you wear" description="How materials behave, where fashion traditions develop, and how to care for and extend the life of clothes. Always check the care label first.">
      <View className="gap-6">
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Materials in context</Text>
          <Text className="text-sm leading-5 text-subtle">Fibres, textures and where they come from. Tap a photo to learn about that material.</Text>
          <View className="flex-row flex-wrap gap-3">
            {contextualImages.slice(0, visibleImageCount).map((image) => {
              const material = findMaterial(image.materialIds[0]);
              const card = (
                <>
                  <Image source={fabricAssets[image.assetId]} accessibilityLabel={image.alt} style={{ width: '100%', height: 128 }} resizeMode="cover" />
                  <View className="gap-0.5 px-3 py-2">
                    {material ? <Text className="text-sm font-semibold text-foreground">{material.name}</Text> : null}
                    <Text className="text-xs text-subtle">{image.alt}</Text>
                  </View>
                </>
              );
              return material ? (
                <Pressable key={image.id} accessibilityRole="link" accessibilityLabel={`${image.alt}. About ${material.name.toLowerCase()}`} className="w-[47%] overflow-hidden rounded-2xl border border-border bg-surface" onPress={() => router.push({ pathname: '/knowledge/material/[id]', params: { id: material.id } })}>
                  {card}
                </Pressable>
              ) : (
                <View key={image.id} className="w-[47%] overflow-hidden rounded-2xl border border-border bg-surface">{card}</View>
              );
            })}
          </View>
          {visibleImageCount < contextualImages.length ? <Pressable accessibilityRole="button" className="min-h-11 justify-center self-start rounded-full border border-border bg-surface px-5" onPress={() => setVisibleImageCount((count) => Math.min(count + 4, contextualImages.length))}><Text className="font-semibold text-foreground">Show more fabric images</Text></Pressable> : null}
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
