import { useState, useEffect } from 'react';
import { MetaMaskSDK, MetaMaskSDKOptions } from '@metamask/sdk';

const SNAP_ID = 'npm:@doggyfi-official/kobosu';
const MMSDKOPTIONS: MetaMaskSDKOptions = {
  dappMetadata: {
    name: "DoggyFi Wallet",
    url: window.location.href,
  },
  shouldShimWeb3: false,
  enableAnalytics: true
};

export function useMetaMaskSnap() {
  const [isConnected, setIsConnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ethereum, setEthereum] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [MMSDK, setMMSDK] = useState<MetaMaskSDK | null>(null);

  const initializeMetaMask = async () => {
    try {
      // Initialize MetaMask SDK
      const sdk = new MetaMaskSDK(MMSDKOPTIONS);
      setMMSDK(sdk);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Give SDK time to initialize
      const provider = sdk.getProvider();

      if (!provider) {
        throw new Error('Please install MetaMask');
      }

      setEthereum(provider);
      setError(null);

      try {
        // Check if MetaMask is already connected
        const accounts = await provider.request({ 
          method: 'eth_accounts'
        });

        if (accounts && accounts.length > 0) {
          // Check if snap is installed
          const snaps = await provider.request({ 
            method: 'wallet_getSnaps' 
          });
          const isSnapInstalled = !!snaps?.[SNAP_ID];
          setIsInstalled(isSnapInstalled);
          setIsConnected(isSnapInstalled);
        }
      } catch (err) {
        console.warn('Error checking initial connection:', err);
      }
    } catch (e) {
      console.error('Error initializing MetaMask:', e);
      setError('Failed to initialize MetaMask');
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    initializeMetaMask();
  }, []);

  async function connectSnap() {
    try {
      // Re-initialize if needed
      if (!ethereum) {
        await initializeMetaMask();
      }

      const provider = MMSDK?.getProvider();
      if (!provider) {
        throw new Error('MetaMask not installed');
      }

      setError(null);

      // First ensure MetaMask is connected to the site
      const accounts = await provider.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('Please connect MetaMask first');
      }

      // Then request the snap installation
      await provider.request({
        method: 'wallet_requestSnaps',
        params: {
          [SNAP_ID]: {}
        },
      });

      setIsConnected(true);
      setIsInstalled(true);
    } catch (e) {
      console.error('Error connecting to snap:', e);
      let errorMessage = 'Failed to connect to Dogecoin snap. ';
      if (e instanceof Error) {
        if (e.message.includes('Already processing eth_requestAccounts')) {
          errorMessage = 'Please check MetaMask extension popup';
        } else {
          errorMessage += e.message;
        }
      }
      setError(errorMessage);
      setIsConnected(false);
    }
  }

  async function disconnectSnap() {
    try {
      const provider = MMSDK?.getProvider();
      if (!provider) {
        throw new Error('MetaMask not installed');
      }

      // First remove the snap
      try {
        await provider.request({
          method: 'wallet_requestSnaps',
          params: {
            [SNAP_ID]: null, // Setting to null removes the snap
          },
        });
      } catch (snapError) {
        console.warn('Error removing snap:', snapError);
      }

      // Then disconnect the site connection
      try {
        await provider.request({
          method: 'wallet_revokePermissions',
          params: [{ eth_accounts: {} }],
        });
      } catch (permError) {
        console.warn('Error revoking permissions:', permError);
      }

      // Clear all local state
      setIsConnected(false);
      setIsInstalled(false);
      setError(null);
      setEthereum(null);
      setMMSDK(null);

      // Re-initialize the SDK after disconnection
      await initializeMetaMask();
    } catch (e) {
      console.error('Error disconnecting snap:', e);
      setError('Failed to disconnect from Dogecoin snap.');
    }
  }

  return {
    isConnected,
    isInstalled,
    error,
    isInitializing,
    connectSnap,
    disconnectSnap,
  };
}