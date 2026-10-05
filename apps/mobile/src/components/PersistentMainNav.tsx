import { router, usePathname } from 'expo-router';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { useAccount } from '@/features/account/AccountContext';

const ROOT_TABS = ['/', '/discover', '/create', '/portfolio', '/profile'];

const items = [
  { label: 'Home', symbol: '⌂', href: '/' },
  { label: 'Discover', symbol: '⌕', href: '/discover' },
  { label: 'Create', symbol: '＋', href: '/capture' },
  { label: 'Portfolio', symbol: '▦', href: '/portfolio' },
  { label: 'Profile', symbol: '○', href: '/profile' },
] as const;

/** Persistent primary navigation for stack screens. Root tab screens already render Expo Tabs. */
export function PersistentMainNav() {
  const pathname = usePathname();
  const { onboardingCompletedAt } = useAccount();
  // Not during onboarding: the app is only open once its age and safety steps are done.
  if (!onboardingCompletedAt || ROOT_TABS.includes(pathname)) return null;

  return (
    <View accessibilityRole="tablist" className="flex-row border-t border-border bg-background px-2 pb-2 pt-1">
      {items.map((item) => (
        <Pressable
          key={item.label}
          accessibilityRole="tab"
          accessibilityLabel={item.label}
          className="min-h-14 flex-1 items-center justify-center gap-1"
          onPress={() => router.navigate(item.href)}
        >
          <Text className="text-lg text-subtle">{item.symbol}</Text>
          <Text className="text-[11px] font-semibold text-subtle">{item.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
