import '../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { FitCheckProvider } from '@/features/fitcheck/FitCheckContext';
import { PreferencesProvider } from '@/features/preferences/PreferencesContext';
import { SocialProvider } from '@/features/social/SocialContext';

export default function RootLayout() {
  return (
    <FitCheckProvider>
      <SocialProvider>
        <PreferencesProvider>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="capture" options={{ presentation: 'modal' }} />
            <Stack.Screen name="review" />
            <Stack.Screen name="categorize" />
            <Stack.Screen name="post-preview" />
            <Stack.Screen name="fit/[id]" />
            <Stack.Screen name="creator/[id]" />
            <Stack.Screen name="interests" />
          <Stack.Screen name="personalization" />
          </Stack>
        </PreferencesProvider>
      </SocialProvider>
    </FitCheckProvider>
  );
}
