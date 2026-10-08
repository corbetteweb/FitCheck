import { Redirect, Tabs, router } from 'expo-router';
import { Text, View } from 'react-native';

import { useAccount } from '@/features/account/AccountContext';

type TabIconProps = {
  symbol: string;
  focused: boolean;
};

function TabIcon({ symbol, focused }: TabIconProps) {
  return (
    <View
      className={`h-8 min-w-8 items-center justify-center rounded-full px-2 ${focused ? 'bg-muted' : ''}`}
      accessible={false}
    >
      <Text className={`text-lg ${focused ? 'font-bold text-accent' : 'text-subtle'}`}>{symbol}</Text>
    </View>
  );
}

export default function TabLayout() {
  const { isHydrated, onboardingCompletedAt } = useAccount();
  // Members finish onboarding (or reach its neutral stop) before using the app.
  if (isHydrated && !onboardingCompletedAt) return <Redirect href="/onboarding" />;

  return (
    <Tabs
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
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarAccessibilityLabel: 'Home', tabBarIcon: ({ focused }) => <TabIcon symbol="⌂" focused={focused} /> }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover', tabBarAccessibilityLabel: 'Discover', tabBarIcon: ({ focused }) => <TabIcon symbol="⌕" focused={focused} /> }} />
      <Tabs.Screen
        name="create"
        listeners={{ tabPress: (event) => { event.preventDefault(); router.push('/capture'); } }}
        options={{ title: 'Create', tabBarAccessibilityLabel: 'Create an outfit post', tabBarIcon: ({ focused }) => <TabIcon symbol="＋" focused={focused} /> }}
      />
      <Tabs.Screen name="portfolio" options={{ title: 'Portfolio', tabBarAccessibilityLabel: 'Portfolio', tabBarIcon: ({ focused }) => <TabIcon symbol="▦" focused={focused} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarAccessibilityLabel: 'Profile', tabBarStyle: { display: 'none' }, tabBarIcon: ({ focused }) => <TabIcon symbol="○" focused={focused} /> }} />
    </Tabs>
  );
}
