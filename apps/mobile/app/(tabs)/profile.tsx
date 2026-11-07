import Head from 'expo-router/head';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  TextInput,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Pressable } from '@/components/Pressable';
import { OutfitPhoto } from '@/components/OutfitPhoto';
import { useMainNavClearance } from '@/components/FloatingMainNav';
import { brand } from '@/config/brand';
import { ROLE_INFO } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { featuredLooks, lookTitle, MAX_LOOK_TITLE } from '@/features/fitcheck/looks';
import { coverOf, garmentName, imageLabel, type PublishedFitCheck } from '@/features/fitcheck/outfits';
import { MaterialTile } from '@/components/knowledge/MaterialTile';
import { findMaterial } from '@/features/knowledge/graph';
import { ProfilePortrait } from '@/components/ProfilePortrait';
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

function GalleryTile({ fit, itemImageId, width, height, title, active, labels = [], onFocusCard, onBlurCard, onEdit, onTitleEdit }: {
  fit: PublishedFitCheck; itemImageId?: string; width: number; height: number; title: string; active: boolean; labels?: string[];
  onFocusCard: () => void; onBlurCard: () => void; onEdit: () => void; onTitleEdit?: () => void;
}) {
  const cover = itemImageId ? fit.images.find(image => image.id === itemImageId) : coverOf(fit);
  const keyboardFocus = useRef(false);
  const touchPointer = useRef(Platform.OS !== 'web');
  const blurTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(blurTimer.current), []);
  const focus = () => { clearTimeout(blurTimer.current); keyboardFocus.current = true; onFocusCard(); };
  const blur = () => {
    keyboardFocus.current = false;
    blurTimer.current = setTimeout(() => { if (!keyboardFocus.current) onBlurCard(); }, 0);
  };
  return (
    <View role="listitem" style={[styles.tile, { width, height }]}
      onPointerDown={(event) => { touchPointer.current = event.nativeEvent.pointerType === 'touch'; }}
      onPointerEnter={(event) => { if (Platform.OS === 'web' && event.nativeEvent.pointerType !== 'touch') onFocusCard(); }}
      onPointerLeave={() => { if (Platform.OS === 'web' && !keyboardFocus.current) onBlurCard(); }}
    >
      <Pressable accessibilityRole="button" accessibilityLabel={'View ' + title + ' outfit details'}
        accessibilityHint={Platform.OS === 'web' ? 'Open look details' : 'Tap once to focus this look, then tap again to open it'}
        style={StyleSheet.absoluteFill} onFocus={focus} onBlur={blur}
        onPress={() => {
          if (touchPointer.current && !active) { onFocusCard(); return; }
          router.push({ pathname: '/fit/[id]', params: { id: fit.id } });
        }}
      >
        <OutfitPhoto uri={cover?.uri} resizeMode={itemImageId ? "contain" : "cover"} className="h-full w-full" style={{ position: 'absolute', width: '100%', height: '100%' }}
          accessibilityRole="image" accessibilityLabel={cover ? imageLabel(cover, 0, fit.images.length) : title} />
      </Pressable>
      {active ? <>
        <LinearGradient pointerEvents="box-none" colors={['rgba(20,17,18,0.65)', 'rgba(20,17,18,0)']} style={styles.tileEditGradient}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Edit ' + title} accessibilityHint="Change the look title, favorite selection, or outfit details"
            onFocus={focus} onBlur={blur} style={styles.tileMenu} onPress={onEdit}>
            <Text accessibilityElementsHidden importantForAccessibility="no" style={{ color: '#fffaf5', fontSize: 28 }}>✎</Text>
          </Pressable>
        </LinearGradient>
        <LinearGradient colors={['rgba(20,17,18,0)', 'rgba(20,17,18,0.45)', 'rgba(20,17,18,0.9)']} locations={[0, 0.42, 1]} style={styles.tileCaption}>
          {labels.length ? <Text style={styles.featureLabel}>{labels.join(' · ')}</Text> : null}
          {onTitleEdit ? <Pressable accessibilityRole="button" accessibilityLabel={'Edit look title: ' + title} accessibilityHint="Enter a custom title for this look"
            style={{ minHeight: 44, justifyContent: 'center' }} onFocus={focus} onBlur={blur} onPress={onTitleEdit}>
            <Text numberOfLines={3} style={[styles.tileTitle, { textDecorationLine: 'underline' }]}>{title}</Text>
          </Pressable> : <Text numberOfLines={3} style={styles.tileTitle}>{title}</Text>}
        </LinearGradient>
      </> : null}
    </View>
  );
}

function LookEditor({ fit, onClose, onSave, onEditPhotos }: {
  fit: PublishedFitCheck; onClose: () => void; onSave: (title: string, favorite: boolean) => void; onEditPhotos: () => void;
}) {
  const [title, setTitle] = useState(fit.title || '');
  const [favorite, setFavorite] = useState(Boolean(fit.isFavorite));
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={styles.editorBackdrop}>
        <ScrollView keyboardShouldPersistTaps="handled" style={{ width: '100%', maxWidth: 420 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <View accessibilityViewIsModal role="dialog" aria-label="Edit look" style={styles.editor}>
          <Text accessibilityRole="header" style={[styles.emptyTitle, { fontFamily: SERIF }]}>Edit look</Text>
          <Text style={{ color: INK, fontSize: 15, fontWeight: '600' }}>Look title</Text>
          <TextInput accessibilityLabel="Look title" value={title} onChangeText={setTitle} maxLength={MAX_LOOK_TITLE} placeholder={lookTitle({ ...fit, title: undefined })}
            placeholderTextColor="#756862" autoFocus returnKeyType="done" style={styles.titleInput}
            onSubmitEditing={() => onSave(title, favorite)} />
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: favorite }} accessibilityLabel="Make this my favorite look"
            style={styles.editorChoice} onPress={() => setFavorite(!favorite)}>
            <Text style={{ color: PLUM, fontSize: 24 }}>{favorite ? '★' : '☆'}</Text>
            <Text style={{ color: INK, flex: 1 }}>My favorite look</Text>
          </Pressable>
          <Text style={{ color: '#5f5350', fontSize: 12, lineHeight: 18 }}>One favorite per closet. Leave the title empty to use the garment name.</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Save look title and favorite" style={[styles.emptyAction, { marginTop: 0 }]} onPress={() => onSave(title, favorite)}><Text style={styles.emptyActionText}>Save</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancel look changes" style={{ minHeight: 46, paddingHorizontal: 16, justifyContent: 'center' }} onPress={onClose}><Text style={{ color: INK }}>Cancel</Text></Pressable>
          </View>
          <Pressable accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }} onPress={onEditPhotos}><Text style={{ color: PLUM, fontWeight: '600' }}>Edit photos and garment details →</Text></Pressable>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function EmptyGallery({ title, description, action, examples, destination = '/capture' }: { title: string; description: string; action?: string; examples?: string[]; destination?: '/capture' | '/wardrobe-items' }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={[styles.emptyTitle, { fontFamily: SERIF }]}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
      {examples ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 20 }}>
        {examples.map((label) => <View key={label} style={{ width: 140, minHeight: 140, padding: 16, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: '#9b827b', justifyContent: 'center', gap: 8 }}>
          <Text style={{ color: PLUM, fontSize: 12, fontWeight: '700' }}>EXAMPLE</Text>
          <Text style={{ color: INK, fontSize: 16 }}>{label}</Text>
        </View>)}
      </View> : null}
      {action ? (
        <Pressable
          accessibilityRole="button"
          style={styles.emptyAction}
          onPress={() => router.push(destination)}
        >
          <Text style={styles.emptyActionText}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export default function ProfileScreen() {
  const account = useAccount();
  const { isHydrated, inventory, closetOutfits, storageError, editPublished, renameLook, setFavoriteLook } = useFitCheck();
  const { savedMaterialIds, styleInterests } = usePreferences();
  const savedMaterials = savedMaterialIds.map(findMaterial).filter((material) => material !== undefined);
  const [focusedTile, setFocusedTile] = useState<string>();
  const [editingLook, setEditingLook] = useState<string>();
  const editorFit = closetOutfits.find((fit) => fit.id === editingLook);
  const [section, setSection] = useState<ProfileSection>('looks');
  const scrollY = useRef(new Animated.Value(0)).current;
  const { height: viewportHeight, width: viewportWidth } = useWindowDimensions();
  const navClearance = useMainNavClearance();

  // The portrait itself occupies about a third of a typical phone view. Profile details
  // extend the full expanded header to roughly half the view, then collapse to one row.
  const wideProfile = viewportWidth >= 768;
  const heroInset = Math.max(24, (viewportWidth - 1000) / 2);
  const portraitWidth = Math.min(360, viewportWidth * 0.36);
  const portraitHeight = Math.min(360, Math.max(260, viewportHeight * 0.4));
  const expandedHeader = wideProfile ? portraitHeight + 32 : Math.min(542, Math.max(442, portraitHeight + 182));
  const compactHeader = 92;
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

  const wardrobeItems = inventory;
  const contentWidth = Math.min(900, viewportWidth - 32);
  const firstRowWidth = (contentWidth - 24) / 3;
  const gridWidth = (contentWidth - 12) / 2;
  const featured = useMemo(() => featuredLooks(closetOutfits, styleInterests), [closetOutfits, styleInterests]);
  const featuredIds = new Set(featured.map(({ fit }) => fit.id));
  const otherLooks = closetOutfits.filter((fit) => !featuredIds.has(fit.id));
  const focusTile = (key: string) => setFocusedTile(key);
  const blurTile = (key: string) => setFocusedTile((current) => current === key ? undefined : current);
  const [portraitFailed, setPortraitFailed] = useState(false);
  useEffect(() => setPortraitFailed(false), [account.profilePortrait?.uri]);
  const [sidePhotoFailed, setSidePhotoFailed] = useState(false);
  useEffect(() => setSidePhotoFailed(false), [account.sideProfilePhotoUri]);
  const sidePhoto = wideProfile && !sidePhotoFailed ? resolvePhoto(account.sideProfilePhotoUri) : undefined;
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
          { useNativeDriver: false, listener: () => { if (Platform.OS !== 'web') setFocusedTile(undefined); } },
        )}
      >
        {section === 'wardrobe' && inventory.length > 0 ? <Pressable accessibilityRole="button" onPress={() => router.push('/wardrobe-items')} style={styles.emptyAction}><Text style={styles.emptyActionText}>Add or manage wardrobe items</Text></Pressable> : null}
        {storageError ? (
          <View accessibilityRole="alert" style={styles.notice}>
            <Text style={styles.noticeText}>Your saved profile content could not be loaded completely.</Text>
          </View>
        ) : null}

        {!isHydrated ? (
          <EmptyGallery title="Loading your style" description="Restoring the outfits saved on this device." />
        ) : storageError && !closetOutfits.length ? (
          <EmptyGallery title="Your wardrobe is unavailable" description="Your saved content could not be loaded. Try again from storage settings before adding new content." />
        ) : section === 'looks' ? (
          closetOutfits.length ? (
            <View style={{ width: contentWidth, alignSelf: 'center', gap: 12 }}>
              <View style={styles.gallery} role="list" aria-label="Featured looks">
                {featured.map(({ fit, labels }, index) => <GalleryTile key={fit.id} fit={fit}
                  width={index === 0 ? contentWidth : gridWidth} height={index === 0 ? Math.min(420, contentWidth) : Math.min(360, gridWidth * 1.65)}
                  title={lookTitle(fit)} labels={labels} active={focusedTile === fit.id}
                  onFocusCard={() => focusTile(fit.id)} onBlurCard={() => blurTile(fit.id)}
                  onEdit={() => setEditingLook(fit.id)} onTitleEdit={() => setEditingLook(fit.id)} />)}
              </View>
              {otherLooks.length ? <View style={styles.gallery} role="list" aria-label="More looks">
                {otherLooks.map((fit) => <GalleryTile key={fit.id} fit={fit} width={firstRowWidth} height={Math.min(240, firstRowWidth * 1.65)}
                  title={lookTitle(fit)} active={focusedTile === fit.id}
                  onFocusCard={() => focusTile(fit.id)} onBlurCard={() => blurTile(fit.id)}
                  onEdit={() => setEditingLook(fit.id)} onTitleEdit={() => setEditingLook(fit.id)} />)}
              </View> : null}
            </View>
          ) : (
            <EmptyGallery
              title="Your first look belongs here"
              description="Capture an outfit to begin your visual style history."
              action="Capture your first look"
              examples={["Everyday outfit", "Favorite layers", "Special occasion"]}
            />
          )
        ) : section === 'wardrobe' ? (
          wardrobeItems.length ? (
            <View style={[styles.gallery, { width: contentWidth, alignSelf: 'center' }]} role="list" aria-label="Your wardrobe">
              {wardrobeItems.map(item => (
                <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={'View item ' + garmentName(item.garment)}
                  onPress={() => router.push({ pathname: '/wardrobe-items', params: { itemId: item.id } })}
                  style={[styles.tile, { width: gridWidth, padding: 12, gap: 8 }]}>
                  <OutfitPhoto uri={item.photo.uri} resizeMode="contain" style={{ width: '100%', height: Math.min(260, gridWidth) }} accessibilityLabel={garmentName(item.garment)} />
                  <Text style={{ color: INK, fontSize: 16 }}>{garmentName(item.garment)}</Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <EmptyGallery
              title="Build your wardrobe"
              description="Start with a flat-lay photo of one piece of clothing or an accessory."
              action="Add your first item"
              destination="/wardrobe-items"
              examples={["Clothing", "Shoes", "Accessories"]}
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
        <View pointerEvents="none" style={wideProfile ? [styles.wideHeaderRow, { height: expandedHeader, paddingLeft: heroInset }] : StyleSheet.absoluteFill}>
          <Animated.View pointerEvents="none" testID="profile-portrait" style={[wideProfile ? styles.widePortrait : styles.portrait, { height: portraitHeight, opacity: portraitOpacity }, wideProfile && { width: portraitWidth, height: expandedHeader }]}>
            {sidePhoto ? <Image source={{ uri: sidePhoto }} resizeMode="cover" style={StyleSheet.absoluteFill} accessibilityRole="image" accessibilityLabel="Your side-profile portrait" onError={() => setSidePhotoFailed(true)} /> : account.profilePortrait && !portraitFailed ? <ProfilePortrait uri={account.profilePortrait.uri} frame={account.profilePortrait} onError={() => setPortraitFailed(true)} /> : profilePhoto ? (
              <Image
                source={{ uri: profilePhoto }}
                resizeMode={wideProfile ? "contain" : "cover"}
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
            {!wideProfile && (!account.profilePortrait || portraitFailed) ? <LinearGradient
              colors={['rgba(251,246,235,0)', 'rgba(251,246,235,0.14)', 'rgba(251,246,235,0.58)', PAPER]}
              locations={[0, 0.28, 0.68, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              dither
              style={styles.portraitGradient}
            /> : null}
          </Animated.View>

          {wideProfile ? <LinearGradient
            testID="profile-header-gradient"
            pointerEvents="none"
            colors={['rgba(141,117,103,0.22)', 'rgba(141,117,103,0.06)', 'rgba(251,246,235,0)', PAPER]}
            locations={[0, 0.4, 0.72, 1]}
            dither
            style={StyleSheet.absoluteFill}
          /> : null}
          <Animated.View testID="profile-identity" style={[wideProfile ? styles.wideIdentity : styles.expandedIdentity, { opacity: expandedOpacity }]}>
            <Text numberOfLines={wideProfile ? 3 : 1} style={[styles.displayName, { fontFamily: SERIF }]}>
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
        </View>

        <Animated.View
          pointerEvents="none"
          style={[styles.collapsedIdentity, { top: 14, opacity: collapsedOpacity }]}
        >
          {account.profilePortrait && !portraitFailed ? <View style={[styles.avatar, { overflow: 'hidden' }]}><ProfilePortrait uri={account.profilePortrait.uri} frame={account.profilePortrait} onError={() => setPortraitFailed(true)} /></View> : profilePhoto ? (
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


      </Animated.View>

      <Animated.View style={[styles.tabsLayer, { top: Animated.add(headerHeight, 8) }]}>
        <ProfileTabs active={section} onChange={(next) => { setFocusedTile(undefined); setSection(next); }} />
      </Animated.View>
      {editorFit ? <LookEditor key={editorFit.id} fit={editorFit} onClose={() => setEditingLook(undefined)}
        onSave={(title, favorite) => { renameLook(editorFit.id, title); setFavoriteLook(editorFit.id, favorite); setEditingLook(undefined); }}
        onEditPhotos={() => { editPublished(editorFit.id); setEditingLook(undefined); router.push('/categorize'); }} /> : null}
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
  wideHeaderRow: { width: '100%', flexDirection: 'row-reverse', alignItems: 'center', gap: 32 },
  wideIdentity: { flex: 1, minWidth: 0 },
  widePortrait: { flexShrink: 0, overflow: 'hidden', backgroundColor: PAPER_DEEP },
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
  tileEditGradient: { position: 'absolute', top: 0, right: 0, width: 92, height: 90, alignItems: 'flex-end' },
  tileMenu: { width: 44, height: 44, marginTop: 4, marginRight: 4, alignItems: 'center', justifyContent: 'center' },
  tileCaption: { position: 'absolute', right: 0, bottom: 0, left: 0, minHeight: 100, justifyContent: 'flex-end', padding: 10, paddingTop: 26 },
  featureLabel: { color: '#fff5d4', fontSize: 11, lineHeight: 16, fontWeight: '700' },
  editorBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: 'rgba(29,25,25,0.5)' },
  editor: { width: '100%', maxWidth: 420, borderRadius: 20, padding: 20, gap: 14, backgroundColor: PAPER },
  titleInput: { minHeight: 48, borderWidth: 1, borderColor: '#9b827b', borderRadius: 8, paddingHorizontal: 12, color: INK, fontSize: 16 },
  editorChoice: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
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

