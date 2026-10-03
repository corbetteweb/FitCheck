import { Text, View } from 'react-native';

import { FeatureCard } from '@/components/FeatureCard';
import { PostCard } from '@/components/PostCard';
import { ScreenShell } from '@/components/ScreenShell';
import { CreatorRow } from '@/components/social/CreatorRow';
import { brand } from '@/config/brand';
import { byNewest, editorialPosts, posts } from '@/features/feed/posts';
import { creators } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';

const EDITORS_PICKS = 3;

export default function HomeScreen() {
  const { followingIds, statusFor, isHydrated } = useSocial();
  const feed = posts.filter((post) => followingIds.includes(post.creatorId)).sort(byNewest);
  // Never leave Home empty: without followed posts, show the editors' latest picks instead.
  const picks = feed.length ? [] : editorialPosts().sort(byNewest).slice(0, EDITORS_PICKS);
  const suggestions = creators.filter((creator) => statusFor(creator.id) === 'none');

  return (
    <ScreenShell
      eyebrow={brand.home.eyebrow}
      title={brand.home.title}
      description={brand.home.description}
    >
      <View className="gap-5">
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">{feed.length || !isHydrated ? 'Following' : "Editors' picks"}</Text>
          {!isHydrated ? (
            <FeatureCard title="Loading your feed" description="Restoring who you follow on this device." />
          ) : feed.length ? feed.map((post) => <PostCard key={post.id} post={post} />) : (
            <>
              <Text className="text-sm leading-5 text-subtle">You are not following anyone with posts yet, so here is the latest from the {brand.name} editors. Follow creators below to make this feed your own.</Text>
              {picks.map((post) => <PostCard key={post.id} post={post} />)}
            </>
          )}
        </View>
        {suggestions.length ? (
          <View className="gap-3">
            <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Creators to follow</Text>
            {suggestions.map((creator) => <CreatorRow key={creator.id} creator={creator} />)}
          </View>
        ) : null}
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Trending now</Text>
          <FeatureCard title="Repair, then rewear" description="See how the community is extending the life of denim, knitwear, shoes, and bags." />
          <FeatureCard title="Natural texture" description="Linen, wool, cotton, leather, and the stories materials tell as they age." />
        </View>
      </View>
    </ScreenShell>
  );
}
