import { Tabs, router } from 'expo-router';
import { Pressable, Text } from 'react-native';

function TabMark({ children }: { children: string }) {
  return <Text className="text-base font-semibold text-ink dark:text-ink-dark">{children}</Text>;
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: () => <TabMark>H</TabMark>,
        }}
      />
      <Tabs.Screen
        name="discover"
        options={{
          title: 'Discover',
          tabBarIcon: () => <TabMark>D</TabMark>,
        }}
      />
      <Tabs.Screen
        name="create"
        listeners={{
          tabPress: (event) => {
            event.preventDefault();
            router.push('/capture');
          },
        }}
        options={{
          title: 'FitCheck',
          tabBarButton: (props) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Create a FitCheck"
              {...props}
            />
          ),
          tabBarIcon: () => <TabMark>+</TabMark>,
        }}
      />
      <Tabs.Screen
        name="portfolio"
        options={{
          title: 'Portfolio',
          tabBarIcon: () => <TabMark>P</TabMark>,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: () => <TabMark>Me</TabMark>,
        }}
      />
    </Tabs>
  );
}
