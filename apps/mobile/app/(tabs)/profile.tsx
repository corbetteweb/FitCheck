import Head from 'expo-router/head';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/Pressable';
import { OutfitPhoto } from '@/components/OutfitPhoto';
import { useMainNavClearance } from '@/components/FloatingMainNav';
import { brand } from '@/config/brand';
import { ROLE_INFO } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { coverOf, garmentName, imageLabel, type PublishedFitCheck } from '@/features/fitcheck/outfits';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { findMaterial } from '@/features/knowledge/graph';
import { resolvePhoto } from '@/features/photos/photoStore';
import { usePreferences } from '@/features/preferences/PreferencesContext';

type ProfileSection = 'looks' | 'wardrobe' | 'saved';

const PAPER = '#fbf6eb';
const PAPER_DEEP = '#f1e7d7';
const INK = '#1d1919';
const PLUM = '#7b4d66';
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', web: 'Georgia, serif' });
const TABS_HEIGHT = 64;

const PROFILE_TABS: { key: ProfileSection; label: string }[] = [
  { key: 'looks', label: 'Looks' },
  { key: 'wardrobe', label: 'Wardrobe' },
  { key: 'saved', label: 'Saved' },
];

function lookTitle(fit: PublishedFitCheck) {
  const garment = fit.garments[0];
  return garment ? garmentName(garment) : 'Outfit';
}

function ProfileTabs({ active, onChange }: { active: ProfileSection; onChange: (section: ProfileSection) => void }) {
  return (
    <View style={styles.tabs} role="tablist" aria-label="Profile sections">
      {PROFILE_TABS.map((tab) => {
        const selected = active === tab.key;
        return (
          <Pressable
            key={tab.key}
            role="tab"
            aria-selected={selected}
            accessibilityLabel={tab.label}
            style={[styles.tab, selected && styles.activeTab]}
            onPress={() => onChange(tab.key)}
          >
            <Text style={[styles.tabLabel, selected && styles.activeTabLabel]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function GalleryTile({
  fit,
  index,
  width,
  title,
  onEdit,
}: {
  fit: PublishedFitCheck;
  index: number;
  width: number;
  title: string;
  onEdit: () => void;
}) {
  const cover = coverOf(fit);
  const compact = index < 3;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'View ' + title + ' outfit details'}
      style={[styles.tile, { width, height: compact ? 210 : 310 }]}
      onPress={() => router.push({ pathname: '/fit/[id]', params: { id: fit.id } })}
    >
      <OutfitPhoto
        uri={cover?.uri}
        resizeMode="cover"
        className="h-full w-full"
        style={StyleSheet.absoluteFill}
        accessibilityRole="image"
        accessibilityLabel={cover ? imageLabel(cover, 0, fit.images.length) : title}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'Edit ' + title}
        accessibilityHint="Opens the photos and garment details for this outfit"
        hitSlop={8}
        style={styles.tileMenu}
        onPress={onEdit}
      >
        <View style={styles.menuLine} />
        <View style={styles.menuLine} />
        <View style={styles.menuLine} />
      </Pressable>
      <View style={styles.tileCaption}>
        <Text numberOfLines={3} style={styles.tileTitle}>{title}</Text>
      </View>
    </Pressable>
  );
}

function EmptyGallery({ title, description, action }: { title: string; description: string; action?: string }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={[styles.emptyTitle, { fontFamily: SERIF }]}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          style={styles.emptyAction}
          onPress={() => router.push('/capture')}
        >
          <Text style={styles.emptyActionText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function ProfileScreen() {
  const account = useAccount();
  const { isHydrated, closetOutfits, storageError, editPublished } = useFitCheck();
  const { savedMaterialIds } = usePreferences();
  const savedMaterials = savedMaterialIds.map(findMaterial).filter((material) => material !== undefined);
  const [section, setSection] = useState<ProfileSection>('looks');
  const scrollY = useRef(new Animated.Value(0)).current;
  const { height: viewportHeight, width: viewportWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const navClearance = useMainNavClearance();

  // The portrait itself occupies about a third of a typical phone view. Profile details
  // extend the full expanded header to roughly half the view, then collapse to one row.
  const portraitHeight = Math.min(360, Math.max(260, viewportHeight * 0.4));
  const expandedHeader = Math.min(542, Math.max(442, portraitHeight + 182));
  const compactHeader = insets.top + 92;
  const collapseDistance = Math.max(1, expandedHeader - compactHeader);
  const headerHeight = scrollY.interpolate({
    inputRange: [0, collapseDistance],
    outputRange: [expandedHeader, compactHeader],
    extrapolate: 'clamp',
  });
  const expandedOpacity = scrollY.interpolate({
    inputRange: [0, collapseDistance * 0.55, collapseDistance * 0.78],
    outputRange: [1, 0.45, 0],
    extrapolate: 'clamp',
  });
  const collapsedOpacity = scrollY.interpolate({
    inputRange: [collapseDistance * 0.62, collapseDistance],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const portraitOpacity = scrollY.interpolate({
    inputRange: [0, collapseDistance * 0.42, collapseDistance * 0.72],
    outputRange: [1, 0.72, 0],
    extrapolate: 'clamp',
  });

  const wardrobeItems = useMemo(
    () => closetOutfits.flatMap((fit) => fit.garments.map((garment) => ({ fit, garment }))),
    [closetOutfits],
  );
  const firstRowWidth = Math.max(96, (viewportWidth - 56) / 3);
  const gridWidth = Math.max(150, (viewportWidth - 44) / 2);
  const profilePhoto = account.profilePhotoUri ? resolvePhoto(account.profilePhotoUri) : undefined;
  const displayName = account.displayName?.trim() || 'Your name';
  const featuredRole = account.roles.find((membership) => membership.status === 'verified');
  const role = featuredRole ? ROLE_INFO[featuredRole.role].label : 'Style enthusiast';
  const wardrobeCount = wardrobeItems.length;

  return (
    <SafeAreaView edges={['left', 'right']} style={styles.screen}>
      <Head>
        <title>{'Profile · ' + brand.name}</title>
      </Head>

      <Animated.ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingTop: expandedHeader + TABS_HEIGHT + 24,
          paddingHorizontal: 16,
          paddingBottom: navClearance,
        }}
        contentInsetAdjustmentBehavior="never"
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false },
        )}
      >
        {storageError ? (
          <View accessibilityRole="alert" style={styles.notice}>
            <Text style={styles.noticeText}>Your saved profile content could not be loaded completely.</Text>
          </View>
        ) : null}

        {!isHydrated ? (
          <EmptyGallery title="Loading your style" description="Restoring the outfits saved on this device." />
        ) : section === 'looks' ? (
          closetOutfits.length ? (
            <View style={styles.gallery} role="list" aria-label="Your looks">
              {closetOutfits.map((fit, index) => (
                <GalleryTile
                  key={fit.id}
                  fit={fit}
                  index={index}
                  width={index < 3 ? firstRowWidth : gridWidth}
                  title={lookTitle(fit)}
                  onEdit={() => {
                    editPublished(fit.id);
                    router.push('/categorize');
                  }}
                />
              ))}
            </View>
          ) : (
            <EmptyGallery
              title="Your first look belongs here"
              description="Capture an outfit to begin your visual style history."
              action="Capture a look"
            />
          )
        ) : section === 'wardrobe' ? (
          wardrobeItems.length ? (
            <View style={styles.gallery} role="list" aria-label="Your wardrobe">
              {wardrobeItems.map(({ fit, garment }, index) => (
                <GalleryTile
                  key={fit.id + '-' + garment.id}
                  fit={fit}
                  index={index}
                  width={index < 3 ? firstRowWidth : gridWidth}
                  title={garmentName(garment)}
                  onEdit={() => {
                    editPublished(fit.id);
                    router.push('/categorize');
                  }}
                />
              ))}
            </View>
          ) : (
            <EmptyGallery
              title="Build your wardrobe"
              description="Garments tagged in your outfits will collect here automatically."
              action="Add an outfit"
            />
          )
        ) : savedMaterials.length ? (
          <View style={styles.gallery} role="list" aria-label="Saved materials">
            {savedMaterials.map((material) => <MaterialTile key={material.id} material={material} />)}
          </View>
        ) : (
          <EmptyGallery
            title="Saved inspiration"
            description="Materials you save from the knowledge library appear here."
          />
        )}
      </Animated.ScrollView>

      <Animated.View pointerEvents="box-none" style={[styles.hero, { height: headerHeight }]}> 
        <Animated.View pointerEvents="none" style={[styles.portrait, { height: portraitHeight, opacity: portraitOpacity }]}> 
          {profilePhoto ? (
            <Image
              source={{ uri: profilePhoto }}
              resizeMode="cover"
              style={StyleSheet.absoluteFill}
              accessibilityRole="image"
              accessibilityLabel="Your profile photo"
            />
          ) : (
            <View style={styles.photoFallback} accessibilityRole="image" accessibilityLabel="No profile photo yet">
              <Text style={[styles.fallbackLetter, { fontFamily: SERIF }]}>W</Text>
              <Text style={styles.fallbackText}>Add a portrait in Settings</Text>
            </View>
          )}
          <LinearGradient
            colors={['rgba(251,246,235,0)', 'rgba(251,246,235,0.14)', 'rgba(251,246,235,0.58)', PAPER]}
            locations={[0, 0.28, 0.68, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            dither
            style={styles.portraitGradient}
          />
        </Animated.View>

        <Animated.View style={[styles.expandedIdentity, { opacity: expandedOpacity }]}>
          <Text numberOfLines={1} style={[styles.displayName, { fontFamily: SERIF }]}>
            {displayName.toUpperCase()}
          </Text>
          <Text style={styles.bio}>Worcester, Massachusetts · {role}</Text>
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{closetOutfits.length}</Text>
              <Text style={styles.statLabel}>Outfit Count</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{wardrobeCount}</Text>
              <Text style={styles.statLabel}>Wardrobe Count</Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          pointerEvents="none"
          style={[styles.collapsedIdentity, { top: insets.top + 14, opacity: collapsedOpacity }]}
        >
          {profilePhoto ? (
            <Image
              source={{ uri: profilePhoto }}
              resizeMode="cover"
              style={styles.avatar}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            />
          ) : (
            <View style={styles.avatarFallback} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Text style={[styles.avatarLetter, { fontFamily: SERIF }]}>W</Text>
            </View>
          )}
          <Text numberOfLines={1} style={[styles.collapsedName, { fontFamily: SERIF }]}>
            {displayName.toUpperCase()}
          </Text>
        </Animated.View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open profile menu"
          style={[styles.settingsAction, { top: insets.top + 12 }]}
          onPress={() => router.push('/profile-settings')}
        >
          <Animated.View style={[styles.headerMenuLines, { opacity: expandedOpacity }]}> 
            <View style={[styles.headerMenuLine, styles.headerMenuLineLight]} />
            <View style={[styles.headerMenuLine, styles.headerMenuLineLight]} />
            <View style={[styles.headerMenuLine, styles.headerMenuLineLight]} />
          </Animated.View>
          <Animated.View style={[styles.headerMenuLines, { opacity: collapsedOpacity }]}> 
            <View style={styles.headerMenuLine} />
            <View style={styles.headerMenuLine} />
            <View style={styles.headerMenuLine} />
          </Animated.View>
        </Pressable>
      </Animated.View>

      <Animated.View style={[styles.tabsLayer, { top: Animated.add(headerHeight, 8) }]}>
        <ProfileTabs active={section} onChange={setSection} />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: PAPER },
  scroll: { flex: 1, backgroundColor: PAPER },
  hero: {
    position: 'absolute',
    zIndex: 10,
    left: 0,
    right: 0,
    top: 0,
    overflow: 'hidden',
    backgroundColor: PAPER,
  },
  portrait: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    overflow: 'hidden',
    backgroundColor: '#8d7567',
  },
  photoFallback: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8d7567',
  },
  fallbackLetter: { color: '#f7ead3', fontSize: 92, lineHeight: 100 },
  fallbackText: { marginTop: 8, color: '#fff8ed', fontSize: 14, fontWeight: '600' },
  portraitGradient: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    height: '52%',
  },
  expandedIdentity: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    left: 16,
  },
  displayName: { color: INK, fontSize: 36, lineHeight: 42, letterSpacing: -1.1 },
  bio: { marginTop: 3, color: INK, fontSize: 14, lineHeight: 20 },
  stats: { marginTop: 12, flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1 },
  statNumber: { color: PLUM, fontSize: 25, lineHeight: 28, fontWeight: '600' },
  statLabel: { color: INK, fontSize: 13, lineHeight: 18 },
  statDivider: { width: 1, height: 42, marginHorizontal: 16, backgroundColor: '#d7cbbb' },
  collapsedIdentity: {
    position: 'absolute',
    right: 72,
    left: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8d7567',
  },
  avatarLetter: { color: '#fff8ed', fontSize: 24 },
  collapsedName: { flex: 1, color: INK, fontSize: 25, lineHeight: 30 },
  settingsAction: {
    position: 'absolute',
    right: 12,
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMenuLines: { position: 'absolute', alignItems: 'flex-end', justifyContent: 'center', gap: 5 },
  headerMenuLine: { width: 24, height: 2.5, borderRadius: 2, backgroundColor: INK },
  headerMenuLineLight: { backgroundColor: '#fffaf2' },
  tabsLayer: {
    position: 'absolute',
    zIndex: 11,
    right: 16,
    left: 16,
    height: TABS_HEIGHT,
    justifyContent: 'center',
    backgroundColor: PAPER,
  },
  tabs: {
    height: 46,
    flexDirection: 'row',
    borderRadius: 24,
    padding: 3,
    backgroundColor: PAPER_DEEP,
  },
  tab: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 21 },
  activeTab: { backgroundColor: PLUM },
  tabLabel: { color: INK, fontSize: 16, fontWeight: '500' },
  activeTabLabel: { color: '#fffaf5' },
  gallery: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { overflow: 'hidden', borderRadius: 18, backgroundColor: '#d6c8b6' },
  tileMenu: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 22,
    backgroundColor: 'rgba(29,25,25,0.72)',
  },
  menuLine: { width: 18, height: 2, borderRadius: 1, backgroundColor: '#fffaf5' },
  tileCaption: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    minHeight: 66,
    justifyContent: 'flex-end',
    padding: 10,
    backgroundColor: 'rgba(20,17,18,0.48)',
  },
  tileTitle: { color: '#fffdf8', fontSize: 15, lineHeight: 18, fontWeight: '500' },
  notice: { marginBottom: 12, borderRadius: 16, padding: 14, backgroundColor: '#f4ddd6' },
  noticeText: { color: '#642d26', fontSize: 14, fontWeight: '600' },
  emptyCard: {
    minHeight: 280,
    alignItems: 'flex-start',
    justifyContent: 'center',
    borderRadius: 24,
    padding: 28,
    backgroundColor: PAPER_DEEP,
  },
  emptyTitle: { color: INK, fontSize: 30, lineHeight: 36 },
  emptyDescription: { marginTop: 10, maxWidth: 330, color: '#5f5350', fontSize: 15, lineHeight: 22 },
  emptyAction: {
    minHeight: 46,
    marginTop: 20,
    justifyContent: 'center',
    borderRadius: 23,
    paddingHorizontal: 20,
    backgroundColor: PLUM,
  },
  emptyActionText: { color: '#fffaf5', fontSize: 15, fontWeight: '700' },
});

