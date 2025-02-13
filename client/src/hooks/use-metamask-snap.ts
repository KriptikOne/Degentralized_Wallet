import { useState, useEffect } from 'react';
import { MetaMaskSDK, MetaMaskSDKOptions } from '@metamask/sdk';

const SNAP_ID = 'npm:@doggyfi-official/kobosu';
const MMSDKOPTIONS: MetaMaskSDKOptions = {
  dappMetadata: {
    name: "DoggyFi Wallet",
    url: window.location.href,
  },
  shouldShimWeb3: false,
};

export function useMetaMaskSnap() {
  const [isConnected, setIsConnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ethereum, setEthereum] = useState<any>(null);

  useEffect(() => {
    const initializeMetaMask = async () => {
      try {
        const MMSDK = new MetaMaskSDK(MMSDKOPTIONS);
        const provider = MMSDK.getProvider();
        setEthereum(provider);

        if (provider) {
          // Check if the user is already connected
          const snaps = await provider.request({ method: 'wallet_getSnaps' });
          setIsInstalled(!!snaps?.[SNAP_ID]);
          setIsConnected(!!snaps?.[SNAP_ID]);
          setError(null);
        } else {
          setError('Please install MetaMask');
        }
      } catch (e) {
        console.error('Error initializing MetaMask:', e);
        setError('Failed to initialize MetaMask');
      }
    };

    initializeMetaMask();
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

      // First ensure MetaMask is connected to the site
      await ethereum.request({
        method: 'eth_requestAccounts'
      });

      // Then request the snap installation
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
      setError('Failed to connect to Dogecoin snap. Make sure MetaMask is installed and you have approved the connection.');
    }
  }

  async function disconnectSnap() {
    try {
      if (!ethereum) {
        throw new Error('MetaMask not installed');
      }
      await ethereum.request({
        method: 'wallet_removeSnaps',
        params: [[SNAP_ID]],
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