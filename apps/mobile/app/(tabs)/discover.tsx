import { FeatureCard } from '@/components/FeatureCard';
import { PostCard } from '@/components/PostCard';
import { ScreenShell } from '@/components/ScreenShell';
import { brand } from '@/config/brand';
import { byNewest, editorialPosts, type EditorialKind } from '@/features/feed/posts';
import { Text, View } from 'react-native';

const DISCOVER_KINDS: EditorialKind[] = ['collection', 'spotlight', 'garment_story', 'gallery'];

export default function DiscoverScreen() {
  return (
    <ScreenShell title="Discover" description="Explore style through people, garments, materials, craft, care, and the stories behind what we wear.">
      <View className="gap-5">
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">From the {brand.name} editors</Text>
          {editorialPosts().filter((post) => (DISCOVER_KINDS as string[]).includes(post.kind)).sort(byNewest).map((post) => <PostCard key={post.id} post={post} />)}
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Explore</Text>
          <FeatureCard title="Everyday style" description="Real outfits built for work, weekends, weather, movement, and repeat wear." />
          <FeatureCard title="Materials" description="Learn why linen wrinkles, how wool regulates temperature, and how different textiles age." />
          <FeatureCard title="Care & repair" description="Cleaning, alterations, shoe care, mending, and community-recommended specialists." />
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Community collections</Text>
          <FeatureCard title="Made to last" description="Garments chosen for construction quality, repairability, and years of use." />
          <FeatureCard title="Passed down" description="Heirlooms and garments carrying family, cultural, and personal history." />
        </View>
      </View>
    </ScreenShell>
  );
}
