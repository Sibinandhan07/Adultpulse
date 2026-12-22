import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { useEffect, useState } from 'react';

export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    const update = (state: NetInfoState) => {
      setIsConnected(state.isConnected !== false && state.isInternetReachable !== false);
    };
    const unsubscribe = NetInfo.addEventListener(update);
    void NetInfo.fetch().then(update);
    return unsubscribe;
  }, []);

  return { isConnected };
}
