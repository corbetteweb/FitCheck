import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { STYLE_TAGS, type StyleTag } from '@/features/feed/styleTags';

const TAGS = Object.keys(STYLE_TAGS) as StyleTag[];

/** Accessible multi-select of style interests, shared by onboarding and the interests screen. */
export function InterestsPicker({ selected, onChange }: { selected: StyleTag[]; onChange: (next: StyleTag[]) => void }) {
  const toggle = (tag: StyleTag) => onChange(selected.includes(tag) ? selected.filter((item) => item !== tag) : [...selected, tag]);
  return (
    <View className="gap-3">
      <View role="group" aria-label="Style interests" className="flex-row flex-wrap gap-2">
        {TAGS.map((tag) => {
          const isSelected = selected.includes(tag);
          return (
            <Pressable
              key={tag}
              role="checkbox"
              aria-checked={isSelected}
              accessibilityLabel={STYLE_TAGS[tag]}
              className={`min-h-11 justify-center rounded-full border px-4 py-3 ${isSelected ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`}
              onPress={() => toggle(tag)}
            >
              <Text className={`font-semibold ${isSelected ? 'text-primary-foreground' : 'text-foreground'}`}>{isSelected ? '✓ ' : ''}{STYLE_TAGS[tag]}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text accessibilityLiveRegion="polite" className="text-sm text-subtle">
        {selected.length ? `${selected.length} selected.` : 'Nothing selected: your feed will be ordered by who you follow and what is new.'}
      </Text>
    </View>
  );
}
