import { useState, useEffect } from 'react';
import { MetaMaskSDK, MetaMaskSDKOptions } from '@metamask/sdk';

const SNAP_ID = 'npm:@doggyfi-official/kobosu';
const MMSDKOPTIONS: MetaMaskSDKOptions = {
  dappMetadata: {
    name: "DoggyFi Wallet",
    url: window.location.href,
  },
  shouldShimWeb3: false,
  connectWithMetaMask: true, // Force connection with MetaMask extension
  enableDebug: true // Enable debug logs
};

export function useMetaMaskSnap() {
  const [isConnected, setIsConnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ethereum, setEthereum] = useState<any>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initializeMetaMask = async () => {
      try {
        // Initialize MetaMask SDK
        const MMSDK = new MetaMaskSDK(MMSDKOPTIONS);
        await new Promise(resolve => setTimeout(resolve, 1000)); // Give SDK time to initialize
        const provider = MMSDK.getProvider();

        if (!provider) {
          setError('Please install MetaMask');
          setIsInitializing(false);
          return;
        }

        setEthereum(provider);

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
            setIsInstalled(!!snaps?.[SNAP_ID]);
            setIsConnected(!!snaps?.[SNAP_ID]);
          }
        } catch (err) {
          console.warn('Error checking initial connection:', err);
          // Don't set error here as the user might not be connected yet
        }

        setError(null);
      } catch (e) {
        console.error('Error initializing MetaMask:', e);
        setError('Failed to initialize MetaMask');
      } finally {
        setIsInitializing(false);
      }
    };

    initializeMetaMask();
  }, []);

  async function connectSnap() {
    try {
      if (!ethereum) {
        throw new Error('MetaMask not installed');
      }

      setError(null);

      // First ensure MetaMask is connected to the site
      const accounts = await ethereum.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || accounts.length === 0) {
        throw new Error('Please connect MetaMask first');
      }

      // Then request the snap installation
      await ethereum.request({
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
      if (!ethereum) {
        throw new Error('MetaMask not installed');
      }

      // First disconnect the snap
      await ethereum.request({
        method: 'wallet_removeSnaps',
        params: [[SNAP_ID]],
      });

      // Then disconnect from the site
      await ethereum.request({
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }],
      });

      setIsConnected(false);
      setIsInstalled(false);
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
    isInitializing,
    connectSnap,
    disconnectSnap,
  };
}