import { useNetworkState } from 'expo-network';

export type NetworkStatus = {
  /** True only when the device reports no connection or no internet; unknown counts as online. */
  isOffline: boolean;
};

export function useNetworkStatus(): NetworkStatus {
  const { isConnected, isInternetReachable } = useNetworkState();
  return { isOffline: isConnected === false || isInternetReachable === false };
}
