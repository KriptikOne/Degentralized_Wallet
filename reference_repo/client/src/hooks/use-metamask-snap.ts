import { useState, useEffect } from 'react';
import { MetaMaskSDK, MetaMaskSDKOptions } from '@metamask/sdk';

const SNAP_ID = 'npm:@doggyfi-official/kobosu';
const MMSDKOPTIONS: MetaMaskSDKOptions = {
  dappMetadata: {
    name: "DoggyFi Wallet",
    url: window.location.href,
  },
  shouldShimWeb3: false,
  enableAnalytics: true,
  checkInstallationImmediately: true, // Immediately check for MetaMask
  preferredNetwork: 'mainnet',
  _sdkOptions: {
    openDeeplink: (link: string) => {
      // Force open MetaMask
      window.location.href = link;
    },
  },
  // TypeScript error fix: remove unsupported option
  // defaultReadOnlyChainId: "0x1", // Default to mainnet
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

  const initializeMetaMask = async () => {
    try {
      setIsInitializing(true);
      setError(null);

      const sdk = new MetaMaskSDK(MMSDKOPTIONS);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Give SDK time to initialize

      const provider = sdk.getProvider();
      if (!provider) {
        throw new Error('Please install MetaMask');
      }

      setMMSDK(sdk);
      setEthereum(provider);

      // Check if MetaMask is already connected
      const accounts = await provider.request({ 
        method: 'eth_accounts'
      });

      if (accounts && Array.isArray(accounts) && accounts.length > 0) {
        try {
          const snaps = await provider.request({ 
            method: 'wallet_getSnaps' 
          }) as Record<string, unknown>;

          const isSnapInstalled = !!snaps && SNAP_ID in snaps;
          setIsInstalled(isSnapInstalled);
          setIsConnected(isSnapInstalled);
        } catch (err) {
          console.warn('Error checking snap installation:', err);
          setIsInstalled(false);
          setIsConnected(false);
        }
      } else {
        setIsInstalled(false);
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

      const provider = MMSDK?.getProvider();
      if (!provider) {
        await initializeMetaMask();
        if (!MMSDK?.getProvider()) {
          throw new Error('Please install MetaMask from metamask.io');
        }
      }

      // Request account access - this will trigger the MetaMask popup/deeplink
      const accounts = await MMSDK?.getProvider()?.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
        throw new Error('Please connect MetaMask first');
      }

      // Install the snap
      await MMSDK?.getProvider()?.request({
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
          errorMessage = 'Please open MetaMask to continue';
        } else if (e.message.includes('Please install MetaMask')) {
          errorMessage = 'Please install MetaMask from metamask.io';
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