import * as Network from 'expo-network';

/** Normalises an Expo NetworkState into a single "can we reach the server" flag. */
function isOnlineFromState(state: Network.NetworkState): boolean {
  // `isInternetReachable` can be undefined right after launch; fall back to
  // `isConnected` so we never block the very first sync attempt.
  const reachable = state.isInternetReachable ?? state.isConnected ?? false;
  return Boolean(state.isConnected) && Boolean(reachable);
}

/** One-shot connectivity check. */
export async function getIsOnline(): Promise<boolean> {
  try {
    const state = await Network.getNetworkStateAsync();
    return isOnlineFromState(state);
  } catch {
    return false;
  }
}

/**
 * Subscribes to OS-level network changes. The callback fires whenever the
 * device gains or loses connectivity — this is what drives automatic syncing
 * the moment WiFi comes back.
 */
export function subscribeToConnectivity(onChange: (online: boolean) => void): () => void {
  const subscription = Network.addNetworkStateListener((state) => {
    onChange(isOnlineFromState(state));
  });
  return () => subscription.remove();
}
