import { ChangeNotice } from '@/components/ChangeNotice';
import { FeatureCard } from '@/components/FeatureCard';
import { GuideCard } from '@/components/knowledge/GuideCard';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { PostCard } from '@/components/PostCard';
import { ScreenShell } from '@/components/ScreenShell';
import { brand } from '@/config/brand';
import { byNewest, editorialPosts, type EditorialKind } from '@/features/feed/posts';
import { describeReason, rankPosts } from '@/features/feed/ranking';
import { findGuide, materials } from '@/features/knowledge/graph';
import { router } from 'expo-router';
import { useRankingSignals } from '@/features/preferences/PreferencesContext';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { contextualImages } from '@/features/visual-content/library';

const CARE_HIGHLIGHTS = ['wash-wool-by-hand', 'leather-shoe-care', 'darn-a-hole', 'resell-or-pass-on'];

const FABRIC_ASSETS: Record<string, any> = {
  '114650906': require('../../assets/fabric/AdobeStock_114650906.jpeg'), '184276085': require('../../assets/fabric/AdobeStock_184276085.jpeg'),
  '231104620': require('../../assets/fabric/AdobeStock_231104620.jpeg'), '313382932': require('../../assets/fabric/AdobeStock_313382932.jpeg'),
  '379720537': require('../../assets/fabric/AdobeStock_379720537.jpeg'), '384939942': require('../../assets/fabric/AdobeStock_384939942.jpeg'),
  '394620694': require('../../assets/fabric/AdobeStock_394620694.jpeg'), '447348119': require('../../assets/fabric/AdobeStock_447348119.jpeg'),
  '456905390': require('../../assets/fabric/AdobeStock_456905390.jpeg'), '475083129': require('../../assets/fabric/AdobeStock_475083129.jpeg'),
  '501197689': require('../../assets/fabric/AdobeStock_501197689.jpeg'), '515516923': require('../../assets/fabric/AdobeStock_515516923.jpeg'),
  '559539715': require('../../assets/fabric/AdobeStock_559539715.jpeg'), '649133318': require('../../assets/fabric/AdobeStock_649133318.jpeg'),
};

const DISCOVER_KINDS: EditorialKind[] = ['collection', 'spotlight', 'garment_story', 'gallery'];

export default function DiscoverScreen() {
  const signals = useRankingSignals();
  const editorial = rankPosts(editorialPosts().filter((post) => (DISCOVER_KINDS as string[]).includes(post.kind)).sort(byNewest), signals);

  return (
    <ScreenShell title="Discover" description="Explore style through people, garments, materials, craft, care, and the stories behind what we wear.">
      <View className="gap-5">
        <ChangeNotice />
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">From the {brand.name} editors</Text>
          {editorial.map((item) => <PostCard key={item.post.id} post={item.post} reason={describeReason(item.reason, 'Wearence Editorial')} showFeedback />)}
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Know your materials</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3" accessibilityLabel="Materials">
            {materials.map((material) => <MaterialTile key={material.id} material={material} compact />)}
          </ScrollView>
          {CARE_HIGHLIGHTS.map((id) => findGuide(id)).filter((guide) => guide !== undefined).map((guide) => <GuideCard key={guide.id} guide={guide} />)}
          <Pressable accessibilityRole="link" accessibilityLabel="Find care and repair near you" className="min-h-11 justify-center self-start rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => router.push('/care')}>
            <Text className="font-semibold text-foreground">Care & repair near you</Text>
          </Pressable>
          <Pressable accessibilityRole="link" accessibilityLabel="All care and knowledge guides" className="min-h-11 justify-center self-start rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => router.push('/knowledge')}>
            <Text className="font-semibold text-foreground">All care & knowledge</Text>
          </Pressable>
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Explore</Text>
          <FeatureCard title="Everyday style" description="Real outfits built for work, weekends, weather, movement, and repeat wear." />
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
