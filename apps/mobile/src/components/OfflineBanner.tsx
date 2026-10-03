import { Text, View } from 'react-native';

import { useNetworkStatus } from '@/features/network/useNetworkStatus';

/** Persistent notice while the device is offline; work in progress stays on the device. */
export function OfflineBanner() {
  const { isOffline } = useNetworkStatus();
  if (!isOffline) return null;

  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" className="gap-1 rounded-card border border-border bg-muted p-4">
      <Text className="text-xs font-bold uppercase tracking-widest text-foreground">Offline</Text>
      <Text className="text-sm leading-5 text-foreground">
        You are offline. Drafts and outfits are saved on this device, and suggestions come from the built-in catalog.
      </Text>
    </View>
  );
}
