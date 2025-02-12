import { useState, useEffect } from 'react';
import { MetaMaskSDK } from '@metamask/sdk';

const SNAP_ID = 'npm:dogecoin-snap-public';

export function useMetaMaskSnap() {
  const [isConnected, setIsConnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const MMSDK = new MetaMaskSDK({
    dappMetadata: {
      name: "DogeWallet",
      url: window.location.href,
    }
  });

  const ethereum = MMSDK.getProvider();

  useEffect(() => {
    checkSnapInstallation();
  }, []);

  async function checkSnapInstallation() {
    try {
      const result = await ethereum.request({
        method: 'wallet_getSnaps',
      });
      setIsInstalled(!!result[SNAP_ID]);
    } catch (e) {
      console.error('Error checking snap installation:', e);
      setIsInstalled(false);
    }
  }

  async function connectSnap() {
    try {
      await ethereum.request({
        method: 'wallet_requestSnaps',
        params: {
          [SNAP_ID]: {}
        },
      });
      setIsConnected(true);
      setError(null);
    } catch (e) {
      console.error('Error connecting to snap:', e);
      setError('Failed to connect to Dogecoin snap. Make sure MetaMask is installed.');
    }
  }

  async function disconnectSnap() {
    try {
      await ethereum.request({
        method: 'wallet_removeSnaps',
        params: [SNAP_ID],
      });
      setIsConnected(false);
      setError(null);
    } catch (e) {
      console.error('Error disconnecting snap:', e);
      setError('Failed to disconnect from Dogecoin snap.');
    }
  }

  return {
    isConnected,
    isInstalled,
    error,
    connectSnap,
    disconnectSnap,
  };
}
