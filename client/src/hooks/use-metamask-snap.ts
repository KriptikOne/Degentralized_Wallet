import { useState, useCallback, useEffect } from 'react';
import { snapService } from '@/lib/snap-service';
import { 
  isMobileDevice, 
  hasMetaMaskExtension, 
  isInAppBrowser,
  openMetaMaskMobile
} from '@/lib/mobile-wallet-connector';

/**
 * Simplified hook for interacting with MetaMask Snap
 * - Uses snapService for all direct MetaMask interactions
 * - Manages local state for UI purposes
 * - Handles mobile devices with MetaMask deep linking
 */
export function useMetaMaskSnap() {
  const [isConnected, setIsConnected] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isInAppBrowserState, setIsInAppBrowserState] = useState(false);

  // Initialize device detection on mount
  useEffect(() => {
    setIsMobile(isMobileDevice());
    setIsInAppBrowserState(isInAppBrowser());
  }, []);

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
    
    // Clear any cached connection state in localStorage
    localStorage.removeItem('doge_cached_address');
    localStorage.setItem('doge_metamask_connected', 'false');
    
    // Reset the direct connection flag
    localStorage.removeItem('doge_metamask_direct');
    
    // Also dispatch a disconnection event for any listeners
    window.dispatchEvent(new CustomEvent('metamaskDisconnected'));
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
    // Instead of checking status immediately on mount, just set initialized status
    // This prevents the unwanted auto-connection attempts
    setIsInitialized(true);
    
    // Set up a controlled periodic status check to recover only from verified disconnections
    // But only if previously connected and now initialized
    const statusCheckInterval = setInterval(() => {
      // Only perform checks if user has explicitly connected before
      if (isConnected) {
        // Use a passive check - don't trigger any MetaMask popups or errors
        const checkCurrentStatus = async () => {
          try {
            // Use a cached address if available (this won't trigger MetaMask popup)
            const cachedAddress = localStorage.getItem('doge_cached_address');
            if (cachedAddress) {
              // We have a cached address, assume connection is still valid
              return;
            }
            
            // Only do a lightweight check if needed
            await snapService.getAddress().catch(() => {
              // Only log this, don't trigger a full checkStatus which can cause UI disruption
              console.log("Connection check failed, but not triggering reconnection");
            });
          } catch (err) {
            // Ignore errors to prevent excessive reconnection attempts
            console.warn("Connection check error:", err);
          }
        };
        
        // Run the passive check
        checkCurrentStatus();
      }
    }, 60000); // Check less frequently - every 60 seconds
    
    return () => {
      clearInterval(statusCheckInterval);
    };
  }, [checkStatus, isConnected, isInitialized]);

  /**
   * Connect to MetaMask and install the Snap
   */
  const connectSnap = useCallback(async () => {
    // Check for mobile device first
    if (isMobile && !isMetaMaskAvailable) {
      console.log("Mobile device detected without MetaMask, trying deep linking...");
      
      // If we're in an in-app browser on mobile, show a different error
      if (isInAppBrowserState) {
        setError('Please open this page in your device\'s web browser (Chrome, Safari, etc.) to connect to MetaMask.');
        return;
      }
      
      // Set connecting state
      setIsInitializing(true);
      
      try {
        // Get the current URL to use as return URL after connecting in MetaMask app
        const currentUrl = window.location.href;
        
        console.log("Attempting to open MetaMask mobile for URL:", currentUrl);
        console.log("Mobile detected:", isMobile);
        console.log("In-app browser:", isInAppBrowserState);
        
        // Attempt to open MetaMask mobile app via deep link
        const opened = openMetaMaskMobile(currentUrl);
        console.log("MetaMask mobile open attempt result:", opened);
        
        if (opened) {
          setError('Redirecting to MetaMask app. Please approve the connection request.');
          // We need to keep the initializing state since we're redirecting away
          // The user will come back to this page after connecting in MetaMask
          return;
        } else {
          // If deep linking failed, suggest installing MetaMask
          setError('MetaMask mobile app not detected. Please install MetaMask from your app store.');
        }
      } catch (e) {
        console.error('Error opening MetaMask mobile:', e);
        setError('Failed to open MetaMask. Please install the MetaMask app from your app store.');
      } finally {
        setIsInitializing(false);
      }
      return;
    }
    
    // Standard browser extension flow for desktop or mobile with MetaMask extension
    if (!isMetaMaskAvailable) {
      setError('MetaMask is not installed. Please install the MetaMask extension for your browser.');
      return;
    }
    
    // Set direct connection flag - this will be used to determine indicator color
    localStorage.setItem('doge_metamask_direct', 'true');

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
  }, [isMetaMaskAvailable, isMobile, isInAppBrowserState]);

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
  
        // Attempt to disconnect the snap
        try {
          const snapId = 'npm:@doggyfi-official/kobosu';
          
          // First check if the snap is installed
          const snaps = await ethereum.request({
            method: 'wallet_getSnaps',
          }) as Record<string, unknown>;
          
          const isSnapInstalled = snaps && snapId in snaps;
          
          if (isSnapInstalled) {
            try {
              // Try modern method for removing a snap if available
              await ethereum.request({
                method: 'wallet_requestSnaps',
                params: { [snapId]: null }
              });
              console.log("Snap successfully disconnected");
            } catch (e) {
              console.warn("Could not use wallet_requestSnaps to disconnect, falling back to other methods");
              
              // Fall back to snap-specific disconnect method if available
              try {
                await ethereum.request({
                  method: 'wallet_invokeSnap',
                  params: { 
                    snapId,
                    request: { method: 'disconnect' }
                  }
                });
                console.log("Used snap's disconnect method");
              } catch (specificError) {
                console.warn("Could not invoke snap's disconnect method:", specificError);
              }
            }
          }
        } catch (snapError) {
          console.warn('Error disconnecting snap:', snapError);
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
    isMobile,
    isInAppBrowser: isInAppBrowserState,
    connectSnap,
    disconnectSnap,
    checkStatus
  };
}