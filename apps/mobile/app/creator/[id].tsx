import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { FeatureCard } from '@/components/FeatureCard';
import { PostCard } from '@/components/PostCard';
import { ScreenShell } from '@/components/ScreenShell';
import { FollowButton } from '@/components/social/FollowButton';
import { byNewest, postsByCreator } from '@/features/feed/posts';
import { styleTagLabel } from '@/features/feed/styleTags';
import { useEnforcement } from '@/features/safety/EnforcementContext';
import { findCreator } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View accessible accessibilityLabel={`${value.toLocaleString()} ${label}`} className="gap-0.5">
      <Text className="text-xl font-bold text-foreground">{value.toLocaleString()}</Text>
      <Text className="text-xs uppercase tracking-widest text-subtle">{label}</Text>
    </View>
  );
}

export default function CreatorProfileScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const creator = findCreator(id);
  const { statusFor, followerCountFor, followingCountFor, blockedIds, blockCreator, unblockCreator } = useSocial();
  const { isUnavailable } = useEnforcement();
  const [confirmingBlock, setConfirmingBlock] = useState(false);

  if (!creator) {
    return (
      <ScreenShell eyebrow="Profile" title="Profile not found" description="This member may have left or changed their profile.">
        <Pressable accessibilityRole="button" className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/')}>
          <Text className="font-semibold text-primary-foreground">Back to Home</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  if (blockedIds.includes(creator.id)) {
    return (
      <ScreenShell eyebrow="Blocked" title={creator.displayName} description={`You blocked ${creator.displayName}. You will not see their posts, and they cannot follow or interact with you. They were not notified.`}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Unblock ${creator.displayName}`} className="min-h-11 items-center justify-center self-start rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => unblockCreator(creator.id)}>
          <Text className="font-semibold text-foreground">Unblock</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  if (isUnavailable(creator.id)) {
    return (
      <ScreenShell eyebrow="Profile" title="Account unavailable" description="This account is not available right now. Its posts are hidden.">
        <Pressable accessibilityRole="button" className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/')}>
          <Text className="font-semibold text-primary-foreground">Back to Home</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const status = statusFor(creator.id);
  const canSeeLooks = creator.visibility === 'public' || status === 'active';
  const creatorPosts = postsByCreator(creator.id).sort(byNewest);

  return (
    <ScreenShell eyebrow={creator.isOfficial ? 'Official account' : 'Style creator'} title={creator.displayName} description={creator.bio}>
      <View className="gap-5">
        <Text className="text-sm text-subtle">@{creator.handle} · {creator.location}{creator.visibility === 'private' ? ' · Private profile' : ''}</Text>
        <View className="flex-row gap-8">
          <Stat value={followerCountFor(creator)} label="Followers" />
          <Stat value={followingCountFor(creator)} label="Following" />
        </View>
        <FollowButton creator={creator} />
        {status === 'pending' ? (
          <Text accessibilityLiveRegion="polite" className="text-sm text-subtle">Request sent. You will see {creator.displayName}'s outfits once they approve it.</Text>
        ) : null}
        <Text className="text-sm text-subtle">{creator.styleTags.map(styleTagLabel).join(' · ')}</Text>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">{creator.isOfficial ? 'Stories' : 'Outfits'}</Text>
          {!canSeeLooks ? (
            <FeatureCard
              title="This profile is private"
              description={status === 'pending' ? `Your request is waiting for ${creator.displayName}'s approval.` : `Request to follow ${creator.displayName} to see their outfits once they approve.`}
            />
          ) : creatorPosts.length ? (
            creatorPosts.map((post) => <PostCard key={post.id} post={post} showAuthor={false} />)
          ) : (
            <FeatureCard title="No outfits yet" description={`${creator.displayName} has not shared an outfit yet.`} />
          )}
        </View>
        {!creator.isOfficial ? (
          <View className="gap-3 border-t border-border pt-5">
            <Text accessibilityRole="header" className="font-semibold text-foreground">Safety</Text>
            <View className="flex-row flex-wrap gap-2">
              <Pressable accessibilityRole="button" accessibilityLabel={`Report ${creator.displayName}'s account`} className="min-h-11 justify-center rounded-full border border-control-border bg-surface px-4 py-2" onPress={() => router.push({ pathname: '/report', params: { type: 'user', id: creator.id } })}>
                <Text className="text-sm font-semibold text-foreground">Report account</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Block ${creator.displayName}`} accessibilityState={{ expanded: confirmingBlock }} className="min-h-11 justify-center rounded-full border border-danger bg-surface px-4 py-2" onPress={() => setConfirmingBlock(true)}>
                <Text className="text-sm font-semibold text-danger">Block</Text>
              </Pressable>
            </View>
            {confirmingBlock ? (
              <View accessibilityRole="alert" className="gap-2 rounded-card border border-danger bg-surface p-4">
                <Text className="text-sm leading-5 text-foreground">Block {creator.displayName}? You will unfollow each other, they cannot interact with you, and you will not see their posts. They will not be notified. You can unblock from Profile.</Text>
                <View className="flex-row flex-wrap gap-2">
                  <Pressable accessibilityRole="button" accessibilityLabel={`Confirm block ${creator.displayName}`} className="min-h-11 justify-center rounded-full bg-primary px-4 py-2" onPress={() => { blockCreator(creator.id); setConfirmingBlock(false); }}>
                    <Text className="text-sm font-semibold text-primary-foreground">Block</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Cancel block" className="min-h-11 justify-center rounded-full border border-control-border bg-background px-4 py-2" onPress={() => setConfirmingBlock(false)}>
                    <Text className="text-sm font-semibold text-foreground">Cancel</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </ScreenShell>
  );
}
