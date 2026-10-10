import { Redirect, Tabs, router } from 'expo-router';
import { FloatingMainNav } from '@/components/FloatingMainNav';

import { useAccount } from '@/features/account/AccountContext';
import { needsLaunchScreen, useSession } from '@/features/session/SessionContext';

export default function TabLayout() {
  const { isHydrated, onboardingCompletedAt } = useAccount();
  const { status } = useSession();
  // Sign in (or unlock) first, then onboarding, then the app.
  if (status === 'loading') return null;
  if (needsLaunchScreen(status)) return <Redirect href="/welcome" />;
  // Members finish onboarding (or reach its neutral stop) before using the app.
  if (isHydrated && !onboardingCompletedAt) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      tabBar={() => <FloatingMainNav />}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: 'rgb(151, 78, 44)',
        tabBarInactiveTintColor: 'rgb(105, 82, 69)',
        tabBarStyle: {
          backgroundColor: 'rgb(255, 252, 246)',
          borderTopColor: 'rgb(215, 197, 178)',
          minHeight: 68,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarAccessibilityLabel: 'Home' }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover', tabBarAccessibilityLabel: 'Discover' }} />
      <Tabs.Screen
        name="create"
        listeners={{ tabPress: (event) => { event.preventDefault(); router.push('/capture'); } }}
        options={{ title: 'Create', tabBarAccessibilityLabel: 'Create an outfit post' }}
      />
      <Tabs.Screen name="portfolio" options={{ title: 'Portfolio', tabBarAccessibilityLabel: 'Portfolio' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarAccessibilityLabel: 'Profile' }} />
    </Tabs>
  );
}

