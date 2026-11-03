import { router } from 'expo-router';
import { Image, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { styleTagLabel, type StyleTag } from '@/features/feed/styleTags';
import { useEnforcement } from '@/features/safety/EnforcementContext';
import type { CreatorProfile } from '@/features/social/creators';
import { suggestionReason, suggestionSamples } from '@/features/social/suggestions';
import { useGarmentAssets } from '@/features/visual-content/assets';

import { FollowButton } from './FollowButton';

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
}

/**
 * A suggested creator with enough to decide whether to follow: who they are, the styles they
 * post, why they are suggested, and a few photos from their public posts. Private profiles
 * show no photos until a follow request is approved.
 */
export function SuggestedCreatorCard({ creator, interests }: { creator: CreatorProfile; interests: StyleTag[] }) {
  const { removedPostIds } = useEnforcement();
  const assets = useGarmentAssets();
  const samples = suggestionSamples(creator, removedPostIds).filter((id) => assets[id]);
  const reason = suggestionReason(creator, interests);
  const open = () => router.push({ pathname: '/creator/[id]', params: { id: creator.id } });
  return (
    <View className="gap-3 rounded-card border border-border bg-surface p-4">
      <View className="flex-row items-center gap-3">
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="h-12 w-12 items-center justify-center rounded-full bg-primary">
          <Text className="text-base font-semibold text-primary-foreground">{initials(creator.displayName)}</Text>
        </View>
        <Pressable accessibilityRole="link" accessibilityLabel={`View ${creator.displayName}'s profile. ${reason}`} className="min-h-11 flex-1 justify-center" onPress={open}>
          <Text className="font-semibold text-foreground">{creator.displayName}{creator.isOfficial ? ' · Official' : ''}</Text>
          <Text className="text-sm text-subtle">@{creator.handle} · {creator.location}{creator.role ? ` · ${creator.role}` : ''}</Text>
        </Pressable>
        <FollowButton creator={creator} compact />
      </View>
      <Text className="text-sm font-medium text-foreground">{reason}</Text>
      {creator.styleTags.length ? (
        <View className="flex-row flex-wrap gap-2" accessibilityLabel={`Styles: ${creator.styleTags.map(styleTagLabel).join(', ')}`}>
          {creator.styleTags.map((tag) => (
            <View key={tag} className={`rounded-full border px-3 py-1 ${interests.includes(tag) ? 'border-primary' : 'border-border'}`}>
              <Text className="text-xs font-semibold text-foreground">{styleTagLabel(tag)}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {samples.length ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`See ${creator.displayName}'s public posts`} className="flex-row gap-2" onPress={open}>
          {samples.map((id) => (
            <View key={id} className="overflow-hidden rounded-lg bg-muted">
              {/* A fixed size in style: on web a bundled image otherwise takes its file's own size. */}
              <Image source={assets[id]} resizeMode="cover" style={{ width: 96, height: 120 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
            </View>
          ))}
        </Pressable>
      ) : creator.visibility === 'private' ? (
        <Text className="text-xs text-subtle">Private profile. Their looks are visible once they approve your follow request.</Text>
      ) : null}
    </View>
  );
}
