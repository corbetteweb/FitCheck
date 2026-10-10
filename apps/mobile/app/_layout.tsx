import '../global.css';

import { router, Stack, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { AppHeader } from '@/components/AppHeader';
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
              <Stack screenOptions={{
                headerShown: true,
                header: ({ route, back }) => <AppHeader isSettings={route.name === 'profile-settings'} canGoBack={Boolean(back) && route.name !== '(tabs)'} contentNavigation={route.name === 'knowledge/material/[id]' || route.name === 'fit/[id]'} />,
              }}>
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
