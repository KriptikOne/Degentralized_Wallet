import { useState, useEffect } from 'react';
import { MetaMaskSDK } from '@metamask/sdk';

const SNAP_ID = 'npm:@doggyfi-official/kobosu';

export function useMetaMaskSnap() {
  const [isConnected, setIsConnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ethereum, setEthereum] = useState<any>(null);

  useEffect(() => {
    const MMSDK = new MetaMaskSDK({
      dappMetadata: {
        name: "DogeWallet",
        url: window.location.href,
      }
    });
    setEthereum(MMSDK.getProvider());
    checkSnapInstallation();
  }, []);

  async function checkSnapInstallation() {
    try {
      if (!ethereum) {
        setError('MetaMask not installed');
        return;
      }
      const result = await ethereum.request({
        method: 'wallet_getSnaps',
      });
      setIsInstalled(!!result?.[SNAP_ID]);
      setError(null);
    } catch (e) {
      console.error('Error checking snap installation:', e);
      setIsInstalled(false);
      setError('Failed to check MetaMask Snap installation');
    }
  }

  async function connectSnap() {
    try {
      if (!ethereum) {
        throw new Error('MetaMask not installed');
      }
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
      if (!ethereum) {
        throw new Error('MetaMask not installed');
      }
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