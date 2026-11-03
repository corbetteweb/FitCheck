import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ChangeNotice } from '@/components/ChangeNotice';
import { FeatureCard } from '@/components/FeatureCard';
import { GuideCard } from '@/components/knowledge/GuideCard';
import { PostCard } from '@/components/PostCard';
import { ScreenShell } from '@/components/ScreenShell';
import { SuggestedCreatorCard } from '@/components/social/SuggestedCreatorCard';
import { brand } from '@/config/brand';
import { byNewest, editorialPosts, posts } from '@/features/feed/posts';
import { describeReason, rankPosts } from '@/features/feed/ranking';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { careTipFor } from '@/features/knowledge/garmentGuides';
import { usePreferences, useRankingSignals } from '@/features/preferences/PreferencesContext';
import { useEnforcement } from '@/features/safety/EnforcementContext';
import { creators, findCreator } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';
import { rankSuggestions } from '@/features/social/suggestions';

const EDITORS_PICKS = 3;

export default function HomeScreen() {
  const { followingIds, statusFor, isHydrated } = useSocial();
  const { interestsPromptDone, dismissInterestsPrompt, isHydrated: preferencesHydrated, styleInterests } = usePreferences();
  const signals = useRankingSignals();
  const feed = rankPosts(posts.filter((post) => followingIds.includes(post.creatorId)), signals);
  // Never leave Home empty: without followed posts, show the editors' picks instead.
  const picks = feed.length ? [] : rankPosts(editorialPosts().sort(byNewest), signals).slice(0, EDITORS_PICKS);
  const reasonFor = (item: (typeof feed)[number]) => describeReason(item.reason, findCreator(item.post.creatorId)?.displayName);
  const { isBlocked } = useSocial();
  const { isUnavailable } = useEnforcement();
  const suggestions = rankSuggestions(creators.filter((creator) => statusFor(creator.id) === 'none' && !isBlocked(creator.id) && !isUnavailable(creator.id)), styleInterests);
  const { closetOutfits } = useFitCheck();
  const careTip = careTipFor(closetOutfits.flatMap((fit) => fit.garments));

  return (
    <ScreenShell
      eyebrow={brand.home.eyebrow}
      title={brand.home.title}
      description={brand.home.description}
    >
      <View className="gap-5">
        <ChangeNotice />
        {preferencesHydrated && !interestsPromptDone ? (
          <View className="gap-3 rounded-card border border-border bg-surface p-5">
            <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">Make Home yours</Text>
            <Text className="text-sm leading-5 text-subtle">Tell us which styles you like and we will show those first. You will still see something different now and then.</Text>
            <View className="flex-row flex-wrap gap-2">
              <Pressable accessibilityRole="button" accessibilityLabel="Choose style interests" className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-3" onPress={() => router.push('/interests')}>
                <Text className="font-semibold text-primary-foreground">Choose styles</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Not now, dismiss style interests prompt" className="min-h-11 items-center justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={dismissInterestsPrompt}>
                <Text className="font-semibold text-foreground">Not now</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">{feed.length || !isHydrated ? 'Following' : "Editors' picks"}</Text>
          {!isHydrated ? (
            <FeatureCard title="Loading your feed" description="Restoring who you follow on this device." />
          ) : feed.length ? feed.map((item) => <PostCard key={item.post.id} post={item.post} reason={reasonFor(item)} showFeedback />) : (
            <>
              <Text className="text-sm leading-5 text-subtle">You are not following anyone with posts yet, so here is the latest from the {brand.name} editors. Follow creators below to make this feed your own.</Text>
              {picks.map((item) => <PostCard key={item.post.id} post={item.post} reason={reasonFor(item)} showFeedback />)}
            </>
          )}
        </View>
        {suggestions.length ? (
          <View className="gap-3">
            <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Creators to follow</Text>
            {suggestions.map((creator) => <SuggestedCreatorCard key={creator.id} creator={creator} interests={styleInterests} />)}
          </View>
        ) : null}
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Care tip</Text>
          <GuideCard guide={careTip.guide} context={careTip.context} />
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Trending now</Text>
          <FeatureCard title="Repair, then rewear" description="See how the community is extending the life of denim, knitwear, shoes, and bags." />
          <FeatureCard title="Natural texture" description="Linen, wool, cotton, leather, and the stories materials tell as they age." />
        </View>
      </View>
    </ScreenShell>
  );
}
