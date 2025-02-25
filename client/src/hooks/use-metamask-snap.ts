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

  const cleanupState = () => {
    setIsConnected(false);
    setIsInstalled(false);
    setError(null);
    setEthereum(null);
    setMMSDK(null);
  };

  const checkMetaMaskInstalled = () => {
    return typeof window !== 'undefined' && 
           typeof window.ethereum !== 'undefined' && 
           window.ethereum.isMetaMask;
  };

  const initializeMetaMask = async () => {
    try {
      setIsInitializing(true);
      setError(null);

      // First check if MetaMask is installed
      if (!checkMetaMaskInstalled()) {
        setError('Please install MetaMask to continue');
        setIsInitializing(false);
        return;
      }

      const sdk = new MetaMaskSDK(MMSDKOPTIONS);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Give SDK time to initialize

      const provider = sdk.getProvider();
      if (!provider) {
        throw new Error('Please install MetaMask');
      }

      setMMSDK(sdk);
      setEthereum(provider);
      setIsInstalled(true);

      // Check if MetaMask is already connected
      const accounts = await provider.request({ 
        method: 'eth_accounts'
      });

      if (accounts && accounts.length > 0) {
        try {
          const snaps = await provider.request({ 
            method: 'wallet_getSnaps' 
          });
          const isSnapInstalled = !!snaps?.[SNAP_ID];
          setIsInstalled(isSnapInstalled);
          setIsConnected(isSnapInstalled);
        } catch (err) {
          console.warn('Error checking snap installation:', err);
          setIsInstalled(false);
          setIsConnected(false);
        }
      } else {
        setIsConnected(false);
      }

      setError(null);
    } catch (e) {
      console.error('Error initializing MetaMask:', e);
      cleanupState();
      setError('Failed to initialize MetaMask');
    } finally {
      setIsInitializing(false);
    }
  };

  useEffect(() => {
    initializeMetaMask();
    return () => {
      cleanupState();
    };
  }, []);

  async function connectSnap() {
    try {
      setError(null);

      if (!checkMetaMaskInstalled()) {
        window.open('https://metamask.io/download/', '_blank');
        throw new Error('Please install MetaMask first');
      }

      const provider = MMSDK?.getProvider();
      if (!provider) {
        await initializeMetaMask();
        if (!MMSDK?.getProvider()) {
          throw new Error('MetaMask not installed');
        }
      }

      // Request account access - this will show MetaMask popup if not signed in
      const accounts = await provider.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('Please connect MetaMask first');
      }

      // Install the snap
      await provider.request({
        method: 'wallet_requestSnaps',
        params: {
          [SNAP_ID]: {}
        },
      });

      setIsConnected(true);
      setIsInstalled(true);
      setError(null);

      // Force refresh state after successful connection
      await initializeMetaMask();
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

      // First revoke site permissions
      try {
        await provider.request({
          method: 'wallet_revokePermissions',
          params: [{ eth_accounts: {} }],
        });
      } catch (permError) {
        console.warn('Error revoking permissions:', permError);
      }

      // Then remove the snap
      try {
        await provider.request({
          method: 'wallet_requestSnaps',
          params: {
            [SNAP_ID]: null,
          },
        });
      } catch (snapError) {
        console.warn('Error removing snap:', snapError);
      }

      // Clean up state and reinitialize
      cleanupState();
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait before reinitializing
      await initializeMetaMask();
    } catch (e) {
      console.error('Error disconnecting snap:', e);
      setError('Failed to disconnect from Dogecoin snap.');
      // Still try to clean up local state
      cleanupState();
      await initializeMetaMask();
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