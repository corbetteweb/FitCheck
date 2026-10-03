import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { STYLE_TAGS, type StyleTag } from '@/features/feed/styleTags';
import { usePreferences } from '@/features/preferences/PreferencesContext';

const TAGS = Object.keys(STYLE_TAGS) as StyleTag[];

export default function InterestsScreen() {
  const { styleInterests, setStyleInterests, isHydrated } = usePreferences();
  const [selected, setSelected] = useState<StyleTag[]>(styleInterests);

  // Seed from saved interests once they have loaded.
  useEffect(() => {
    if (isHydrated) setSelected(styleInterests);
  }, [isHydrated, styleInterests]);

  const toggle = (tag: StyleTag) => setSelected((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]));
  const save = () => {
    setStyleInterests(selected);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <ScreenShell
      eyebrow="Your feed"
      title="What styles do you like?"
      description="Pick as many as you want. Home and Discover will show more of these first. You will still see other styles now and then, and you can change this any time from Profile."
    >
      <View className="gap-5">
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
        <Text className="text-xs leading-5 text-subtle">
          We only use the styles you choose here and the people you follow. We do not guess anything about you, such as your gender, religion or body, from what you pick or view.
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Save style interests" disabled={!isHydrated} accessibilityState={{ disabled: !isHydrated }} className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={save}>
          <Text className="font-semibold text-primary-foreground">Save</Text>
        </Pressable>
        {selected.length ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear all style interests" className="min-h-11 items-center justify-center px-5 py-3" onPress={() => setSelected([])}>
            <Text className="font-medium text-subtle">Clear all</Text>
          </Pressable>
        ) : null}
      </View>
    </ScreenShell>
  );
}
