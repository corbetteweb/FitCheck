import { ChangeNotice } from '@/components/ChangeNotice';
import { FeatureCard } from '@/components/FeatureCard';
import { GuideCard } from '@/components/knowledge/GuideCard';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { PostCard } from '@/components/PostCard';
import { ScreenShell } from '@/components/ScreenShell';
import { FindStylists } from '@/components/stylists/FindStylists';
import { brand } from '@/config/brand';
import { byNewest, editorialPosts, type EditorialKind } from '@/features/feed/posts';
import { describeReason, rankPosts } from '@/features/feed/ranking';
import { findGuide, findMaterial, materials } from '@/features/knowledge/graph';
import { router } from 'expo-router';
import { useRankingSignals } from '@/features/preferences/PreferencesContext';
import { FlatList, Image, ScrollView, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { FABRIC_ASSETS } from '@/features/visual-content/assets';
import { contextualImages } from '@/features/visual-content/library';

const CARE_HIGHLIGHTS = ['wash-wool-by-hand', 'leather-shoe-care', 'darn-a-hole', 'resell-or-pass-on'];

const DISCOVER_KINDS: EditorialKind[] = ['collection', 'spotlight', 'garment_story', 'gallery'];

export default function DiscoverScreen() {
  const signals = useRankingSignals();
  const editorial = rankPosts(editorialPosts().filter((post) => (DISCOVER_KINDS as string[]).includes(post.kind)).sort(byNewest), signals);

  return (
    <ScreenShell title="Discover" description="Explore style through people, garments, materials, craft, care, and the stories behind what we wear.">
      <View className="gap-5">
        <ChangeNotice />
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Materials in context</Text>
          <FlatList horizontal data={contextualImages} keyExtractor={(image) => image.id} initialNumToRender={3} maxToRenderPerBatch={3} windowSize={3} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }} accessibilityLabel="Materials in context photos" renderItem={({ item: image }) => (
              <Pressable key={image.id} accessibilityRole="link" accessibilityLabel={`${image.alt}. ${image.materialIds[0] ? `About ${findMaterial(image.materialIds[0])?.name.toLowerCase()}` : 'Open materials and knowledge'}`} className="relative overflow-hidden rounded-2xl border border-border bg-surface" onPress={() => (image.materialIds[0] ? router.push({ pathname: '/knowledge/material/[id]', params: { id: image.materialIds[0] } }) : router.push('/knowledge'))}>
                {/* A size in style: on web a bundled image otherwise takes its file's own size. */}
                <Image source={FABRIC_ASSETS[image.assetId]} style={{ width: 144, height: 112 }} resizeMode="cover" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
                <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(33,29,28,0.9)', paddingHorizontal: 10, paddingVertical: 7 }}>
                  <Text style={{ color: '#FFF9F0', fontSize: 13, lineHeight: 18, fontWeight: '600' }}>
                    {image.materialIds.map((id) => findMaterial(id)?.name).filter(Boolean).join(' · ') || 'Materials & craft'}
                  </Text>
                </View>
              </Pressable>
            )} />
        </View>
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
        <FindStylists />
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
