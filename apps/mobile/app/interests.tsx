import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ScreenShell } from '@/components/ScreenShell';
import { InterestsPicker } from '@/components/onboarding/InterestsPicker';
import type { StyleTag } from '@/features/feed/styleTags';
import { usePreferences } from '@/features/preferences/PreferencesContext';

export default function InterestsScreen() {
  const { styleInterests, setStyleInterests, isHydrated } = usePreferences();
  const [selected, setSelected] = useState<StyleTag[]>(styleInterests);

  // Seed from saved interests once they have loaded.
  useEffect(() => {
    if (isHydrated) setSelected(styleInterests);
  }, [isHydrated, styleInterests]);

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
        <InterestsPicker selected={selected} onChange={setSelected} />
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
