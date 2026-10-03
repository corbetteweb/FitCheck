import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { FeatureCard } from '@/components/FeatureCard';
import { PostCard } from '@/components/PostCard';
import { ScreenShell } from '@/components/ScreenShell';
import { FollowButton } from '@/components/social/FollowButton';
import { byNewest, postsByCreator } from '@/features/feed/posts';
import { styleTagLabel } from '@/features/feed/styleTags';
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
  const { statusFor, followerCountFor, followingCountFor } = useSocial();

  if (!creator) {
    return (
      <ScreenShell eyebrow="Profile" title="Profile not found" description="This member may have left or changed their profile.">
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
      </View>
    </ScreenShell>
  );
}
