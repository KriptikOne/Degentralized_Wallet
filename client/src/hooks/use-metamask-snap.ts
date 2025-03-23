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

      // First try using snapService to get wallet address as a simplified check
      // This benefits from our improved caching and retry mechanisms
      try {
        const address = await snapService.getAddress().catch(() => null);
        if (address) {
          setIsInstalled(true);
          setIsConnected(true);
          setIsInitialized(true);
          return { isConnected: true, isInstalled: true };
        }
      } catch (err) {
        console.log("Snap service not connected, trying direct check");
      }

      // Fallback to direct check if snap service fails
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
            
            // If snap is installed, ensure our keep-alive mechanism is running
            if (isSnapInstalled) {
              try {
                // This will ensure snapService internal connection state is updated
                await snapService.getAddress().catch(e => console.warn("Could not refresh address:", e));
              } catch (err) {
                console.warn("Failed to initialize snapService keep-alive:", err);
              }
            }
            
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

  // Check status on mount and set up periodic status check
  useEffect(() => {
    checkStatus();
    
    // Set up a periodic status check to recover from disconnections
    const statusCheckInterval = setInterval(() => {
      if (isConnected) {
        // Only perform lightweight checks if already connected
        // This will trigger the keep-alive in snapService
        snapService.getAddress().catch(err => {
          console.log("Connection check failed, running full status check");
          checkStatus();
        });
      } else if (isInitialized && !isConnected) {
        // If initialized but disconnected, check again occasionally
        // This helps recover from temporary disconnections
        checkStatus();
      }
    }, 30000); // Check every 30 seconds
    
    return () => {
      clearInterval(statusCheckInterval);
    };
  }, [checkStatus, isConnected, isInitialized]);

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
      
      // First use our snap service to handle disconnection properly
      try {
        await snapService.disconnectSnap();
      } catch (snapError) {
        console.warn('Error disconnecting via snap service:', snapError);
      }
      
      // As a backup, use window.ethereum directly for disconnection
      const ethereum = window.ethereum;
      if (ethereum) {
        // First revoke site permissions
        try {
          await ethereum.request({
            method: 'wallet_revokePermissions',
            params: [{ eth_accounts: {} }],
          });
        } catch (permError) {
          console.warn('Error revoking permissions:', permError);
        }
  
        // Then remove the snap if needed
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