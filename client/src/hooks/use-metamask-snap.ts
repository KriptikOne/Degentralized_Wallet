import { useState, useCallback, useEffect } from 'react';
import { snapService } from '@/lib/snap-service';

/**
 * Simplified hook for interacting with MetaMask Snap
 * - Uses snapService for all direct MetaMask interactions
 * - Manages local state for UI purposes
 */
export function useMetaMaskSnap() {
  const [isConnected, setIsConnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  // Check if MetaMask is available
  const isMetaMaskAvailable = typeof window !== 'undefined' && !!window.ethereum;

  /**
   * Clean up connection state
   */
  const cleanupState = useCallback(() => {
    setIsConnected(false);
    setIsInstalled(false);
    setError(null);
    setIsInitialized(false);
  }, []);

  /**
   * Check MetaMask and Snap status
   */
  const checkStatus = useCallback(async () => {
    if (!isMetaMaskAvailable) {
      setError('MetaMask is not installed');
      return { isConnected: false, isInstalled: false };
    }

    try {
      setIsInitializing(true);
      setError(null);

      // Use window.ethereum directly to check status
      const ethereum = window.ethereum;
      if (!ethereum) {
        // This should not happen as we checked isMetaMaskAvailable
        setIsInstalled(false);
        setIsConnected(false);
        return { isConnected: false, isInstalled: false };
      }
      
      try {
        // Basic check to see if it responds
        await ethereum.request({ method: 'eth_chainId' });
        
        // Get accounts to check if already connected
        const accounts = await ethereum.request({ 
          method: 'eth_accounts'
        });
        
        const hasAccounts = accounts && Array.isArray(accounts) && accounts.length > 0;
        
        if (hasAccounts) {
          // Check if our snap is installed
          try {
            const snaps = await ethereum.request({ 
              method: 'wallet_getSnaps' 
            }) as Record<string, unknown>;

            const snapId = 'npm:@doggyfi-official/kobosu';
            const isSnapInstalled = !!snaps && snapId in snaps;
            
            setIsInstalled(isSnapInstalled);
            setIsConnected(isSnapInstalled);
            setIsInitialized(true);
            
            return { isConnected: isSnapInstalled, isInstalled: isSnapInstalled };
          } catch (snapError) {
            console.warn('Error checking snap installation:', snapError);
            setIsInstalled(false);
            setIsConnected(false);
          }
        } else {
          setIsInstalled(false);
          setIsConnected(false);
        }
        
        setIsInitialized(true);
      } catch (err) {
        console.warn('Error checking MetaMask status:', err);
        setIsInstalled(false);
        setIsConnected(false);
      }
      
      return { isConnected: false, isInstalled: false };
    } catch (e) {
      console.error('Error checking status:', e);
      setError('Failed to check MetaMask status');
      return { isConnected: false, isInstalled: false };
    } finally {
      setIsInitializing(false);
    }
  }, [isMetaMaskAvailable]);

  // Check status on mount
  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  /**
   * Connect to MetaMask and install the Snap
   */
  const connectSnap = useCallback(async () => {
    if (!isMetaMaskAvailable) {
      setError('MetaMask is not installed');
      return;
    }

    try {
      setIsInitializing(true);
      setError(null);
      
      // Implement retry logic with exponential backoff
      let retries = 0;
      const maxRetries = 3;
      const baseDelay = 1000; // 1 second base delay
      
      while (retries < maxRetries) {
        try {
          // Use the snap service to connect
          await snapService.connectSnap();
          
          // If successful, update status and break out of the loop
          setIsConnected(true);
          setIsInstalled(true);
          setIsInitialized(true);
          console.log("Dogecoin snap connected successfully!");
          break;
        } catch (error: any) {
          // Check if this is a rate limiting error
          if (error?.message?.includes("maximum number of requests") || 
              error?.code === -32603) {
            retries++;
            if (retries < maxRetries) {
              // Calculate delay with exponential backoff
              const delay = baseDelay * Math.pow(2, retries);
              console.log(`Rate limit hit, retrying in ${delay}ms... (attempt ${retries}/${maxRetries})`);
              await new Promise(resolve => setTimeout(resolve, delay));
              continue;
            }
          }
          
          // If it's not a rate limiting error or we've hit max retries, throw the error
          throw error;
        }
      }
    } catch (e) {
      console.error('Error connecting to snap:', e);
      const errorMessage = e instanceof Error ? e.message : 'Failed to connect to Dogecoin snap';
      setError(errorMessage);
      setIsConnected(false);
      setIsInstalled(false);
      
      // Provide more specific error messages
      if (errorMessage.includes("maximum number of requests")) {
        setError("MetaMask is busy processing requests. Please wait a moment and try again.");
      } else if (errorMessage.includes("User rejected the request")) {
        setError("Connection rejected. Please allow access to MetaMask to continue.");
      }
    } finally {
      setIsInitializing(false);
    }
  }, [isMetaMaskAvailable]);

  /**
   * Disconnect from MetaMask and remove the Snap
   */
  const disconnectSnap = useCallback(async () => {
    if (!isMetaMaskAvailable) {
      cleanupState();
      return;
    }

    try {
      setIsInitializing(true);
      
      // Use window.ethereum directly for disconnection
      const ethereum = window.ethereum;
      if (!ethereum) {
        // This should not happen as we checked isMetaMaskAvailable
        cleanupState();
        return;
      }
      
      // First revoke site permissions
      try {
        await ethereum.request({
          method: 'wallet_revokePermissions',
          params: [{ eth_accounts: {} }],
        });
      } catch (permError) {
        console.warn('Error revoking permissions:', permError);
      }

      // Then remove the snap
      try {
        const snapId = 'npm:@doggyfi-official/kobosu';
        await ethereum.request({
          method: 'wallet_requestSnaps',
          params: {
            [snapId]: null,
          },
        });
      } catch (snapError) {
        console.warn('Error removing snap:', snapError);
      }
      
      // Clean up state
      cleanupState();
    } catch (e) {
      console.error('Error disconnecting snap:', e);
      setError('Failed to disconnect from Dogecoin snap');
    } finally {
      setIsInitializing(false);
    }
  }, [isMetaMaskAvailable, cleanupState]);

  return {
    isConnected,
    isInstalled,
    error,
    isInitializing,
    isInitialized,
    connectSnap,
    disconnectSnap,
    checkStatus
  };
}