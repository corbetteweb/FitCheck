import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import type { CreatorProfile } from '@/features/social/creators';

import { FollowButton } from './FollowButton';

export function CreatorRow({ creator }: { creator: CreatorProfile }) {
  return (
    <View className="flex-row items-center gap-3 rounded-card border border-border bg-surface p-4">
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`View ${creator.displayName}'s profile`}
        className="min-h-11 flex-1 justify-center"
        onPress={() => router.push({ pathname: '/creator/[id]', params: { id: creator.id } })}
      >
        <Text className="font-semibold text-foreground">{creator.displayName}{creator.isOfficial ? ' · Official' : ''}</Text>
        <Text className="text-sm text-subtle">@{creator.handle} · {creator.location}{creator.visibility === 'private' ? ' · Private' : ''}</Text>
      </Pressable>
      <FollowButton creator={creator} compact />
    </View>
  );
}
