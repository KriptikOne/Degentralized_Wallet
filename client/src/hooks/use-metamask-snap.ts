import { useState, useEffect, useCallback } from 'react';
import { MetaMaskSDK, MetaMaskSDKOptions } from '@metamask/sdk';

const SNAP_ID = 'npm:@doggyfi-official/kobosu';
// SDK options for MetaMask initialization
const MMSDKOPTIONS: MetaMaskSDKOptions = {
  dappMetadata: {
    name: "DoggyFi Wallet",
    url: window.location.href,
  },
  shouldShimWeb3: false,
  enableAnalytics: true,
  checkInstallationImmediately: false, // Don't check immediately - lazy load instead
  // Other options removed as they're not supported in the type definitions
};

/**
 * Hook for interacting with MetaMask Snap
 * Lazy loading - only initializes when explicitly requested
 */
export function useMetaMaskSnap() {
  const [isConnected, setIsConnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ethereum, setEthereum] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [MMSDK, setMMSDK] = useState<MetaMaskSDK | null>(null);

  const cleanupState = useCallback(() => {
    setIsConnected(false);
    setIsInstalled(false);
    setError(null);
    setEthereum(null);
    setMMSDK(null);
    setIsInitialized(false);
  }, []);

  const initializeMetaMask = useCallback(async () => {
    // If already initialized or initializing, don't do it again
    if (isInitialized || isInitializing) return;

    try {
      setIsInitializing(true);
      setError(null);

      console.log("Initializing MetaMask SDK...");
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
      setIsInitialized(true);
    } catch (e) {
      console.error('Error initializing MetaMask:', e);
      cleanupState();
      setError('Failed to initialize MetaMask');
    } finally {
      setIsInitializing(false);
    }
  }, [isInitialized, isInitializing, cleanupState]);

  async function connectSnap() {
    try {
      setError(null);

      // Make sure MetaMask is initialized
      if (!isInitialized) {
        await initializeMetaMask();
      }

      const provider = MMSDK?.getProvider();
      if (!provider) {
        throw new Error('Please install MetaMask from metamask.io');
      }

      // Request account access - this will trigger the MetaMask popup/deeplink
      // Request permissions explicitly
      await provider.request({
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }]
      });

      const accounts = await provider.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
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
      // Make sure MetaMask is initialized
      if (!isInitialized) {
        await initializeMetaMask();
      }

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

  // Function to check status without initializing
  async function checkStatus() {
    // Only initialize if explicitly asked to check status
    if (!isInitialized) {
      await initializeMetaMask();
    }
    return { isConnected, isInstalled };
  }

  return {
    isConnected,
    isInstalled,
    error,
    isInitializing,
    isInitialized,
    connectSnap,
    disconnectSnap,
    checkStatus,
    initializeMetaMask
  };
}