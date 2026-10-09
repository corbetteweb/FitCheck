import '../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AccountProvider } from '@/features/account/AccountContext';
import { DeviceSessionProvider } from '@/features/device/DeviceSession';
import { FitCheckProvider } from '@/features/fitcheck/FitCheckContext';
import { PreferencesProvider } from '@/features/preferences/PreferencesContext';
import { EnforcementProvider } from '@/features/safety/EnforcementContext';
import { ReportsProvider } from '@/features/safety/ReportsContext';
import { SocialProvider } from '@/features/social/SocialContext';

export default function RootLayout() {
  return (
    <DeviceSessionProvider>
    <AccountProvider>
      <EnforcementProvider>
      <FitCheckProvider>
        <SocialProvider>
          <ReportsProvider>
            <PreferencesProvider>
              <StatusBar style="auto" />
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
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
    </AccountProvider>
    </DeviceSessionProvider>
  );
}
