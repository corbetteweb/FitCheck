import { router, usePathname } from 'expo-router';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

const links = [
  { label: 'Home', symbol: '⌂', href: '/' },
  { label: 'Discover', symbol: '⌕', href: '/discover' },
  { label: 'Create', symbol: '◎', href: '/capture' },
  { label: 'Portfolio', symbol: '▦', href: '/portfolio' },
  { label: 'Profile', symbol: '○', href: '/profile' },
] as const;

/** Shared floating primary navigation. Keep all five existing destinations. */
export function FloatingMainNav() {
  const pathname = usePathname();
  return (
    <View pointerEvents="box-none" style={{ paddingHorizontal: 20, paddingBottom: 8, paddingTop: 4, alignItems: 'center' }}>
      <View accessibilityRole="tablist" style={{ width: '100%', maxWidth: 430, minHeight: 66, flexDirection: 'row', alignItems: 'center', borderRadius: 40, backgroundColor: '#211D1C', paddingHorizontal: 8, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 14, elevation: 10 }}>
        {links.map((link) => {
          const create = link.label === 'Create';
          const selected = pathname === link.href || (link.href === '/' && pathname === '/');
          return (
            <Pressable key={link.label} accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={create ? 'Create or capture an outfit' : link.label}
              onPress={() => router.navigate(link.href)}
              style={{ flex: 1, minHeight: create ? 72 : 54, justifyContent: 'center', alignItems: 'center' }}>
              <View style={{ width: create ? 62 : 36, height: create ? 62 : 36, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: create ? '#F1DFAF' : selected ? '#433431' : 'transparent', borderWidth: create ? 3 : 0, borderColor: '#211D1C', marginTop: create ? -18 : 0 }}>
                <Text style={{ fontSize: create ? 30 : 23, color: create ? '#251B1A' : selected ? '#F1DFAF' : '#E5DAD0' }}>{link.symbol}</Text>
              </View>
              {!create ? <Text style={{ color: selected ? '#F1DFAF' : '#D7CCC4', fontSize: 10, fontWeight: '600' }}>{link.label}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
