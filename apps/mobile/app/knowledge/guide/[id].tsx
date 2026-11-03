import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { GuideTutorial } from '@/components/knowledge/GuideTutorial';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { ScreenShell } from '@/components/ScreenShell';
import { filterForCategories } from '@/features/care/links';
import { findGuide, materialsForGuide, TOPIC_LABELS } from '@/features/knowledge/graph';

export default function GuideScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const guide = findGuide(id);
  const [asList, setAsList] = useState(false);

  if (!guide) {
    return (
      <ScreenShell eyebrow="Guides" title="Guide not found" description="This guide is not in the knowledge library yet.">
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/knowledge')}>
          <Text className="font-semibold text-primary-foreground">Browse guides</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const linked = materialsForGuide(guide);

  return (
    <ScreenShell eyebrow={TOPIC_LABELS[guide.topic]} title={guide.title} description={guide.summary}>
      <View className="gap-6">
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: asList }} className="min-h-11 justify-center self-start" onPress={() => setAsList(!asList)}>
          <Text className="text-sm font-semibold text-foreground underline">{asList ? 'Show step by step' : 'Show all steps as a list'}</Text>
        </Pressable>
        {!asList ? <GuideTutorial guide={guide} /> : <>
        {guide.tools?.length ? <Text className="text-sm leading-5 text-foreground"><Text className="font-semibold">You will need: </Text>{guide.tools.join(', ')}</Text> : null}
        {guide.warnings?.length ? <Text className="text-sm leading-5 text-foreground"><Text className="font-semibold">Take care: </Text>{guide.warnings.join(' ')}</Text> : null}
        <View role="list" aria-label="Steps" className="gap-3">
          {guide.steps.map((step, index) => (
            <View key={step} role="listitem" className="flex-row gap-3">
              <Text accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="w-7 text-lg font-bold text-accent">{index + 1}</Text>
              <Text accessibilityLabel={`Step ${index + 1}: ${step}`} className="flex-1 text-base leading-6 text-foreground">{step}</Text>
            </View>
          ))}
        </View>
        {guide.seeASpecialist ? (
          <View className="gap-1 rounded-card border border-border bg-muted p-4">
            <Text className="text-xs font-bold uppercase tracking-widest text-foreground">When to see a specialist</Text>
            <Text className="text-sm leading-5 text-foreground">{guide.seeASpecialist}</Text>
            {guide.specialists?.length ? (
              <Pressable accessibilityRole="link" accessibilityLabel="Find a specialist near you" className="min-h-11 justify-center self-start" onPress={() => router.push({ pathname: '/care', params: { filter: filterForCategories(guide.specialists ?? []).id } })}>
                <Text className="text-sm font-semibold text-foreground underline">Find a specialist near you</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        </>}
        {linked.length ? (
          <View className="gap-3">
            <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Materials</Text>
            <View className="flex-row flex-wrap gap-3">{linked.map((material) => <MaterialTile key={material.id} material={material} />)}</View>
          </View>
        ) : null}
        <Text className="text-xs leading-5 text-subtle">General guidance only. Follow the garment's care label, and ask a specialist about valuable or delicate pieces.</Text>
      </View>
    </ScreenShell>
  );
}
