import '../global.css';

import { router, Stack, useSegments } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Platform, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { brand } from '@/config/brand';
import { StatusBar } from 'expo-status-bar';

import { AccountProvider } from '@/features/account/AccountContext';
import { DeviceSessionProvider } from '@/features/device/DeviceSession';
import { FitCheckProvider } from '@/features/fitcheck/FitCheckContext';
import { PreferencesProvider } from '@/features/preferences/PreferencesContext';
import { EnforcementProvider } from '@/features/safety/EnforcementContext';
import { ReportsProvider } from '@/features/safety/ReportsContext';
import { needsLaunchScreen, SessionProvider, useSession } from '@/features/session/SessionContext';
import { SocialProvider } from '@/features/social/SocialContext';

/** Screens open before signing in; everything else waits for the launch screen (docs/accounts.md). */
const LAUNCH_SCREENS = ['welcome', 'sign-in', 'create-account'];

function SessionGate() {
  const { status } = useSession();
  const first = useSegments()[0] as string | undefined;
  useEffect(() => {
    if (needsLaunchScreen(status) && !LAUNCH_SCREENS.includes(first ?? '')) router.replace('/welcome');
  }, [status, first]);
  return null;
}


/** Shared by every stack screen, including capture and settings. */
function SettingsMenuAction({ isSettings }: { isSettings: boolean }) {
  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/profile');
  }, []);

  useEffect(() => {
    if (!isSettings || Platform.OS !== 'web') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSettings, close]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={isSettings ? 'Close settings menu' : 'Open settings menu'}
      accessibilityHint={isSettings ? 'Return to the previous view' : 'Open your profile and account settings'}
      style={{ minWidth: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}
      onPress={isSettings ? close : () => router.push('/profile-settings')}
    >
      {isSettings ? (
        <Text style={{ color: '#211D1C', fontSize: 16, fontWeight: '600' }}>× Close</Text>
      ) : (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ gap: 5 }}>
          {[0, 1, 2].map((line) => <View key={line} style={{ width: 24, height: 2, borderRadius: 1, backgroundColor: '#211D1C' }} />)}
        </View>
      )}
    </Pressable>
  );
}

export default function RootLayout() {
  return (
    <DeviceSessionProvider>
    <AccountProvider>
    <SessionProvider>
      <EnforcementProvider>
      <FitCheckProvider>
        <SocialProvider>
          <ReportsProvider>
            <PreferencesProvider>
              <StatusBar style="auto" />
              <SessionGate />
              <Stack screenOptions={({ route }) => ({
                headerShown: true,
                headerTitle: route.name === 'profile-settings' ? 'Settings' : brand.name,
                headerStyle: { backgroundColor: '#F5F1E6' },
                headerTintColor: '#211D1C',
                headerBackVisible: route.name !== 'profile-settings',
                headerRight: () => <SettingsMenuAction isSettings={route.name === 'profile-settings'} />,
              })}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="welcome" options={{ gestureEnabled: false }} />
                <Stack.Screen name="sign-in" />
                <Stack.Screen name="create-account" />
            <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
            <Stack.Screen name="roles" />
            <Stack.Screen name="profile-settings" />
                <Stack.Screen name="capture" options={{ presentation: 'modal' }} />
                <Stack.Screen name="review" />
                <Stack.Screen name="categorize" />
                <Stack.Screen name="post-preview" />
                <Stack.Screen name="fit/[id]" />
                <Stack.Screen name="closets" />
                <Stack.Screen name="creator/[id]" />
                <Stack.Screen name="stylist/[id]" />
                <Stack.Screen name="interests" />
              <Stack.Screen name="personalization" />
              <Stack.Screen name="report" />
              <Stack.Screen name="blocked" />
              </Stack>
            </PreferencesProvider>
          </ReportsProvider>
        </SocialProvider>
      </FitCheckProvider>
      </EnforcementProvider>
    </SessionProvider>
    </AccountProvider>
    </DeviceSessionProvider>
  );
}
