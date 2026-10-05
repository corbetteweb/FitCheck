import { router } from 'expo-router';
import { Text } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { type Guide, TOPIC_LABELS } from '@/features/knowledge/graph';

export function GuideCard({ guide, context }: { guide: Guide; /** e.g. "For your wool coat" */ context?: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${TOPIC_LABELS[guide.topic]} guide: ${guide.title}. ${guide.summary}${context ? ` ${context}.` : ''}`}
      className="gap-1 rounded-card border border-border bg-surface p-4"
      onPress={() => router.push({ pathname: '/knowledge/guide/[id]', params: { id: guide.id } })}
    >
      <Text className="text-xs font-bold uppercase tracking-widest text-accent">{TOPIC_LABELS[guide.topic]}</Text>
      <Text className="font-semibold text-foreground">{guide.title}</Text>
      <Text className="text-sm leading-5 text-subtle">{guide.summary}</Text>
      {context ? <Text className="text-xs italic text-subtle">{context}</Text> : null}
    </Pressable>
  );
}
