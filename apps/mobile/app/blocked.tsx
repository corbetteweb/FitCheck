import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ScreenShell } from '@/components/ScreenShell';
import { findCreator } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';

export default function BlockedAccountsScreen() {
  const { blockedIds, unblockCreator } = useSocial();

  return (
    <ScreenShell eyebrow="Safety" title="Blocked accounts" description="Blocked accounts cannot follow you or interact with you, and you will not see their posts. They are not told when you block or unblock them.">
      <View className="gap-3">
        {blockedIds.length ? blockedIds.map((id) => {
          const creator = findCreator(id);
          const name = creator?.displayName ?? 'Unknown account';
          return (
            <View key={id} className="flex-row flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-4">
              <View className="flex-1">
                <Text className="font-semibold text-foreground">{name}</Text>
                {creator ? <Text className="text-sm text-subtle">@{creator.handle}</Text> : null}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={`Unblock ${name}`} className="min-h-11 justify-center rounded-full border border-control-border bg-background px-4 py-2" onPress={() => unblockCreator(id)}>
                <Text className="text-sm font-semibold text-foreground">Unblock</Text>
              </Pressable>
            </View>
          );
        }) : <Text className="text-sm text-subtle">You have not blocked anyone.</Text>}
        <Text className="text-xs leading-5 text-subtle">Unblocking does not restore follows. Either of you can follow again.</Text>
      </View>
    </ScreenShell>
  );
}
