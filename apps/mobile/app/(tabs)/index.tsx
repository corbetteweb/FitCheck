import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { CreatorRow } from '@/components/social/CreatorRow';
import { brand } from '@/config/brand';
import { creators } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';

export default function HomeScreen() {
  const { followingIds, statusFor } = useSocial();
  const followed = creators.filter((creator) => followingIds.includes(creator.id));
  const feed = followed.flatMap((creator) => creator.looks.map((look) => ({ creator, look })));
  const suggestions = creators.filter((creator) => statusFor(creator.id) === 'none');

  return (
    <ScreenShell
      eyebrow={brand.home.eyebrow}
      title={brand.home.title}
      description={brand.home.description}
    >
      <View className="gap-5">
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Following</Text>
          {feed.length ? feed.map(({ creator, look }) => (
            <Pressable
              key={look.id}
              accessibilityRole="link"
              accessibilityLabel={`${look.title}, by ${creator.displayName}. View profile.`}
              onPress={() => router.push({ pathname: '/creator/[id]', params: { id: creator.id } })}
            >
              <FeatureCard title={look.title} description={`${creator.displayName} · ${creator.location}\n${look.description}\n${look.reaction}`} />
            </Pressable>
          )) : (
            <FeatureCard
              title={followed.length ? 'No new outfits yet' : 'Follow creators to fill your feed'}
              description={followed.length ? 'Outfits from people you follow will appear here.' : 'Follow people whose style interests you and their outfits will show up here.'}
            />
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
