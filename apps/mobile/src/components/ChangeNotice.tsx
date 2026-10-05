import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { usePreferences } from '@/features/preferences/PreferencesContext';

/**
 * Confirms the last personalization change with Undo. It stays until dismissed or replaced
 * (no timeout), so there is time to read and act on it.
 */
export function ChangeNotice() {
  const { lastChange, undoLastChange, dismissLastChange } = usePreferences();
  if (!lastChange) return null;

  return (
    <View role="status" accessibilityLiveRegion="polite" className="gap-3 rounded-card border border-primary bg-surface p-4">
      <Text className="text-sm leading-5 text-foreground">{lastChange.message}</Text>
      <View className="flex-row flex-wrap gap-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Undo last change" className="min-h-11 justify-center rounded-full bg-primary px-5 py-2" onPress={undoLastChange}>
          <Text className="font-semibold text-primary-foreground">Undo</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" className="min-h-11 justify-center rounded-full border border-control-border bg-background px-5 py-2" onPress={dismissLastChange}>
          <Text className="font-semibold text-foreground">Dismiss</Text>
        </Pressable>
      </View>
    </View>
  );
}
