import { router } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Image, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Pressable } from '@/components/Pressable';
import { brand } from '@/config/brand';

const CREAM = '#F5F1E6';
const PLUM = '#38202F';
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

/** One branded header for every screen, including modal and settings views. */
export function AppHeader({ isSettings, canGoBack = false, contentNavigation = false }: { isSettings: boolean; canGoBack?: boolean; contentNavigation?: boolean }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  const wide = width >= 640;
  const closeSettings = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile');
  }, []);

  useEffect(() => {
    if (!isSettings || Platform.OS !== 'web') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeSettings();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSettings, closeSettings]);

  return (
    <View style={[styles.header, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Image
          source={require('../../assets/fabric/header-bg.png')}
          resizeMode="cover"
          style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}
        />
      </View>
      <View style={[styles.row, { paddingHorizontal: narrow ? 12 : 20, paddingVertical: wide ? 18 : 14 }]}>
        <Image
          source={require('../../assets/branding/wearence-app-icon.png')}
          resizeMode="contain"
          style={{ width: wide ? 60 : narrow ? 40 : 48, height: wide ? 60 : narrow ? 40 : 48, borderRadius: wide ? 14 : 11 }}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
        <View style={styles.identity}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={[styles.wordmark, { fontFamily: SERIF, fontSize: wide ? 42 : narrow ? 28 : 34 }]}>
            {brand.name}
          </Text>
          <Text style={[styles.tagline, { fontSize: wide ? 10 : 8, letterSpacing: wide ? 2 : 1.2 }]}>
            {brand.tagline.toUpperCase()}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isSettings ? 'Close settings menu' : 'Open settings menu'}
          accessibilityHint={isSettings ? 'Return to the previous view' : 'Open your profile and account settings'}
          style={styles.menuAction}
          onPress={isSettings ? closeSettings : () => router.push('/profile-settings')}
        >
          {isSettings ? (
            <Text style={styles.closeLabel}>× Close</Text>
          ) : (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ gap: 5 }}>
              {[0, 1, 2].map((line) => <View key={line} style={styles.menuLine} />)}
            </View>
          )}
        </Pressable>
      </View>
      {canGoBack && !isSettings && !contentNavigation ? (
        <View style={styles.backRow}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" style={styles.backAction} onPress={() => router.back()}>
            <Text style={styles.backLabel}>‹ Back</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: CREAM, shadowColor: '#211D1C', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3, zIndex: 20 },
  row: { width: '100%', maxWidth: 1200, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 12 },
  identity: { flex: 1, minWidth: 0 },
  wordmark: { color: PLUM, letterSpacing: -1, fontWeight: '600' },
  tagline: { color: PLUM, marginTop: 2, fontWeight: '500' },
  menuAction: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  menuLine: { width: 24, height: 2, borderRadius: 1, backgroundColor: PLUM },
  closeLabel: { color: PLUM, fontSize: 15, fontWeight: '600' },
  backRow: { width: '100%', maxWidth: 1200, alignSelf: 'center', paddingHorizontal: 12 },
  backAction: { minHeight: 44, paddingHorizontal: 8, alignSelf: 'flex-start', justifyContent: 'center' },
  backLabel: { color: PLUM, fontSize: 16, fontWeight: '500' },
});
