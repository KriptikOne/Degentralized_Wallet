import { useState, useCallback, useEffect, useMemo } from 'react';
import { snapService } from '@/lib/snap-service';
import { 
  isMobileDevice, 
  hasMetaMaskExtension, 
  isInAppBrowser,
  openMetaMaskMobile,
  openMetaMaskMobileForSnap,
  hasActiveConnectionAttempt,
  notifyMobileConnectionSuccess,
  notifyMobileConnectionFailed,
  notifyMobileOpening,
  createSnapDeepLink
} from '@/lib/mobile-wallet-connector';

// Import shared connection utilities
import {
  setConnectionAttemptTimestamp,
  clearConnectionAttemptState
} from '@/utils/connection-utils';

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
  
  // Add state to track if directly connected from MetaMask (not using cached data)
  // This helps differentiate real active connections from cached wallet states
  const [isConnectedFromMetaMask, setIsConnectedFromMetaMask] = useState(
    typeof window !== 'undefined' ? 
    localStorage.getItem('doge_metamask_connected') === 'true' : false
  );
  
  // Track if we have ever attempted to connect - this is used to show connection status appropriately
  const [hasAttemptedConnection, setHasAttemptedConnection] = useState(
    typeof window !== 'undefined' ?
    localStorage.getItem('doge_connection_state') === 'attempted' ||
    localStorage.getItem('doge_connection_state') === 'connected' : false
  );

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
    // Update React state
    setIsConnected(false);
    setIsInstalled(false);
    setError(null);
    setIsInitialized(false);
    // Also update direct connection status
    setIsConnectedFromMetaMask(false);
    
    // Check if we have a user profile or saved wallet before clearing address
    const hasProfile = localStorage.getItem('doge_logged_in') === 'true';
    const hasWallets = localStorage.getItem('doge_has_wallets') === 'true';
    
    if (!hasProfile && !hasWallets) {
      // If no profile or wallets, do a complete reset to blank state
      console.log('No profile or wallets - clearing all cached wallet data');
      localStorage.removeItem('doge_cached_address');
      localStorage.removeItem('doge_using_cached_address');
    } else {
      // Keep the cached address since user has a profile/wallet
      console.log('Profile or wallets exist - keeping cached address for later use');
      // Mark as using cached instead of active connection
      localStorage.setItem('doge_using_cached_address', 'true');
    }
    
    // Mark as disconnected - this is important for the connection indicator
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

  /**
   * Connect to MetaMask and install the Snap
   */
  const connectSnap = useCallback(async () => {
    // Check for mobile device first
    if (isMobile && !isMetaMaskAvailable) {
      console.log("Mobile device detected without MetaMask, trying deep linking...");
      
      // Set connecting state
      setIsInitializing(true);
      
      try {
        // Get the current URL to use as return URL after connecting in MetaMask app
        const currentUrl = window.location.href;
        
        console.log("Attempting to open MetaMask mobile for URL:", currentUrl);
        console.log("Mobile detected:", isMobile);
        console.log("In-app browser:", isInAppBrowserState);
        
        // Before attempting to open MetaMask, set a flag in localStorage to detect return from app
        setConnectionAttemptTimestamp();
        
        // Attempt to open MetaMask mobile app via deep link with our multi-method approach
        const opened = openMetaMaskMobile(currentUrl);
        console.log("MetaMask mobile open attempt result:", opened);
        
        if (opened) {
          // We'll show a message but not an error, as this isn't an error condition
          setError(null); 
          
          // Display a toast or message via a custom event that the wallet page can listen for
          notifyMobileOpening('Launching MetaMask app. Please approve the connection request and return to this app.');
          
          // We're not setting isInitializing to false because we want to show the loading state
          // when the user comes back from the MetaMask app
          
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
          // Update direct connection status
          setIsConnectedFromMetaMask(true);
          localStorage.setItem('doge_metamask_connected', 'true');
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

  // Check status on mount and set up periodic status check
  useEffect(() => {
    // Instead of checking status immediately on mount, just set initialized status
    // This prevents the unwanted auto-connection attempts
    setIsInitialized(true);
    
    // Check if we're returning from a mobile MetaMask connection attempt
    if (hasActiveConnectionAttempt() && isMobile) {
      console.log("Detected possible return from MetaMask mobile app, checking status...");
      
      // Don't remove the timestamp immediately, we'll do it after successful connection
      // This allows for multiple reconnection attempts if the first fails
      
      // Mark that we're actively trying to reconnect
      localStorage.setItem('doge_reconnecting_from_mobile', 'true');
      
      // Set a timeout to check connection status after a short delay
      // This gives time for any pending MetaMask operations to complete
      setTimeout(() => {
        // Check if MetaMask extension is now available (some mobile browsers add it after deep linking)
        const isNowAvailable = typeof window !== 'undefined' && !!window.ethereum;
        
        if (isNowAvailable) {
          console.log("MetaMask is now available after deep linking, attempting to connect...");
          
          // Add null check to ensure ethereum is available
          if (!window.ethereum) {
            throw new Error("MetaMask not available");
          }
          
          console.log("Directly connecting to snap from mobile return...");
          
          // IMPORTANT: Focus directly on connecting the SNAP, not just requesting accounts
          // This is essential for mobile return flow where we need to prompt for snap installation
          window.ethereum.request({
            method: 'wallet_requestSnaps',
            params: {
              'npm:@doggyfi-official/kobosu': {}
            }
          })
          .then(() => {
            console.log("Successfully connected snap directly using wallet_requestSnaps");
            
            // Update our internal state
            setIsConnected(true);
            setIsInstalled(true);
            setIsInitialized(true);
            // Update direct connection status
            setIsConnectedFromMetaMask(true);
            localStorage.setItem('doge_metamask_connected', 'true');
            
            // On successful connection, remove the timestamp and reconnecting flag
            clearConnectionAttemptState();
            
            // Dispatch success event that UI can listen for
            notifyMobileConnectionSuccess('Successfully connected to Dogecoin snap!');
            
            // Get additional wallet info after successful connection
            // Get ALL wallet info after successful connection
            snapService.getAddress()
              .then(address => {
                if (address) {
                  localStorage.setItem('doge_cached_address', address);
                  console.log(`Successfully retrieved address: ${address}`);
                  
                  // Now get the balance
                  return snapService.getBalance()
                    .then(balance => {
                      if (balance) {
                        console.log(`Retrieved balance: ${balance} DOGE`);
                        localStorage.setItem('doge_cached_balance', balance);
                        window.dispatchEvent(new CustomEvent('balance_retrieved', {
                          detail: { balance, address }
                        }));
                      }
                      
                      // Finally get transactions
                      return snapService.getTransactions()
                        .then(transactions => {
                          if (transactions && Array.isArray(transactions)) {
                            console.log(`Retrieved ${transactions.length} transactions`);
                            localStorage.setItem('doge_cached_transactions', JSON.stringify(transactions));
                            localStorage.setItem('doge_cached_transactions_timestamp', Date.now().toString());
                            
                            // Now fetch DRC-20 tokens
                            snapService.getDrc20Balance()
                              .then(tokenData => {
                                if (tokenData && tokenData.tokens) {
                                  console.log(`Retrieved ${tokenData.tokens.length} DRC-20 tokens`);
                                  localStorage.setItem('doge_cached_drc20', JSON.stringify(tokenData.tokens));
                                  localStorage.setItem('doge_cached_drc20_timestamp', Date.now().toString());
                                  
                                  // Dispatch event for UI updates
                                  window.dispatchEvent(new CustomEvent('drc20_tokens_retrieved', {
                                    detail: { tokens: tokenData.tokens }
                                  }));
                                }
                                
                                // Let the UI know we have complete wallet data (with or without tokens)
                                window.dispatchEvent(new CustomEvent('wallet_data_complete', {
                                  detail: { address, balance, transactions, tokens: tokenData?.tokens || [] }
                                }));
                              })
                              .catch(err => {
                                console.warn("Could not get DRC-20 tokens after connection:", err);
                                
                                // Still dispatch the complete event even if token fetch fails
                                window.dispatchEvent(new CustomEvent('wallet_data_complete', {
                                  detail: { address, balance, transactions, tokens: [] }
                                }));
                              });
                          } else {
                            // If no transactions, still try to get tokens and then complete
                            snapService.getDrc20Balance()
                              .then(tokenData => {
                                const tokens = tokenData?.tokens || [];
                                if (tokens.length > 0) {
                                  console.log(`Retrieved ${tokens.length} DRC-20 tokens`);
                                  localStorage.setItem('doge_cached_drc20', JSON.stringify(tokens));
                                  localStorage.setItem('doge_cached_drc20_timestamp', Date.now().toString());
                                  
                                  window.dispatchEvent(new CustomEvent('drc20_tokens_retrieved', {
                                    detail: { tokens }
                                  }));
                                }
                                
                                // Complete wallet data event
                                window.dispatchEvent(new CustomEvent('wallet_data_complete', {
                                  detail: { address, balance, transactions: [], tokens }
                                }));
                              })
                              .catch(err => {
                                console.warn("Could not get DRC-20 tokens:", err);
                                window.dispatchEvent(new CustomEvent('wallet_data_complete', {
                                  detail: { address, balance, transactions: [], tokens: [] }
                                }));
                              });
                          }
                        })
                        .catch(err => console.warn("Could not get transactions after connection:", err));
                    })
                    .catch(err => console.warn("Could not get balance after connection:", err));
                }
              })
              .catch((err: unknown) => console.warn("Could not get wallet address after connection:", err));
          })
          .catch((err: unknown) => {
            console.warn("Direct snap connection failed, trying regular connectSnap flow:", err);
            
            // Fall back to the regular connectSnap method
            snapService.connectSnap()
              .then(() => {
                console.log("Successfully connected snap using fallback method");
                
                // Update our internal state
                setIsConnected(true);
                setIsInstalled(true);
                setIsInitialized(true);
                
                // On successful connection, remove the timestamp and reconnecting flag
                clearConnectionAttemptState();
                
                // Dispatch success event that UI can listen for
                notifyMobileConnectionSuccess('Successfully connected to MetaMask mobile app.');
              })
              .catch(err => {
                console.warn("All auto-connection attempts after MetaMask mobile return failed:", err);
                // Keep the timestamp but mark the last failure time
                localStorage.setItem('doge_mm_last_failure', Date.now().toString());
                
                // If this is a rejection error, remove the timestamp to prevent further auto-reconnection attempts
                if (err.message?.includes('rejected') || err.message?.includes('denied')) {
                  clearConnectionAttemptState();
                }
                
                // Dispatch failure event
                notifyMobileConnectionFailed('Failed to connect with MetaMask. Please try again.', err.message);
              });
          });
        } else {
          console.log("Returned from MetaMask mobile but extension still not available");
          
          // Keep the connection attempt timestamp for a while longer
          // We'll remove it after a successful connection or after the full timeout
          
          // Dispatch an event to update UI with failure message
          notifyMobileConnectionFailed('Returned from MetaMask, but connection not established. Please try again.');
        }
      }, 1500); // Increased delay to give more time for initialization
    } else {
      // If the attempt is too old, clean it up
      clearConnectionAttemptState();
    }
    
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
    
    // Handle browser visibility changes which may indicate user returned from MetaMask
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && isMobile) {
        // Check if we have a pending mobile connection attempt
        if (hasActiveConnectionAttempt()) {
          console.log("Detected return from MetaMask app via visibility change");
          
          // Mark that we're actively trying to reconnect
          localStorage.setItem('doge_reconnecting_from_mobile', 'true');
          
          // Check if we now have MetaMask available
          setTimeout(() => {
            const isNowAvailable = typeof window !== 'undefined' && !!window.ethereum;
            
            if (isNowAvailable) {
              console.log("MetaMask is now available after visibility change, attempting to connect...");
              
              // Add null check to ensure ethereum is available
              if (!window.ethereum) {
                throw new Error("MetaMask not available");
              }
              
              // IMPORTANT: Focus directly on connecting the SNAP, not just requesting accounts
              // This is essential for mobile return flow where we need to prompt for snap installation
              console.log("Directly connecting to snap from mobile return after visibility change...");
              
              window.ethereum.request({
                method: 'wallet_requestSnaps',
                params: {
                  'npm:@doggyfi-official/kobosu': {}
                }
              })
              .then(() => {
                console.log("Successfully connected snap directly using wallet_requestSnaps after visibility change");
                
                // Update our internal state
                setIsConnected(true);
                setIsInstalled(true);
                setIsInitialized(true);
                
                // On successful connection, remove the timestamp and reconnecting flag
                clearConnectionAttemptState();
                
                // Dispatch success event
                notifyMobileConnectionSuccess('Successfully connected to Dogecoin snap!');
                
                // Get ALL wallet info after successful connection
                snapService.getAddress()
                  .then(address => {
                    if (address) {
                      localStorage.setItem('doge_cached_address', address);
                      console.log(`Successfully retrieved address: ${address}`);
                      
                      // Now get the balance
                      return snapService.getBalance()
                        .then(balance => {
                          if (balance) {
                            console.log(`Retrieved balance: ${balance} DOGE`);
                            localStorage.setItem('doge_cached_balance', balance);
                            window.dispatchEvent(new CustomEvent('balance_retrieved', {
                              detail: { balance, address }
                            }));
                          }
                          
                          // Finally get transactions
                          return snapService.getTransactions()
                            .then(transactions => {
                              if (transactions && Array.isArray(transactions)) {
                                console.log(`Retrieved ${transactions.length} transactions`);
                                localStorage.setItem('doge_cached_transactions', JSON.stringify(transactions));
                                localStorage.setItem('doge_cached_transactions_timestamp', Date.now().toString());
                                
                                // Now fetch DRC-20 tokens
                                snapService.getDrc20Balance()
                                  .then(tokenData => {
                                    if (tokenData && tokenData.tokens) {
                                      console.log(`Retrieved ${tokenData.tokens.length} DRC-20 tokens`);
                                      localStorage.setItem('doge_cached_drc20', JSON.stringify(tokenData.tokens));
                                      localStorage.setItem('doge_cached_drc20_timestamp', Date.now().toString());
                                      
                                      // Dispatch event for UI updates
                                      window.dispatchEvent(new CustomEvent('drc20_tokens_retrieved', {
                                        detail: { tokens: tokenData.tokens }
                                      }));
                                    }
                                    
                                    // Let the UI know we have complete wallet data (with or without tokens)
                                    window.dispatchEvent(new CustomEvent('wallet_data_complete', {
                                      detail: { address, balance, transactions, tokens: tokenData?.tokens || [] }
                                    }));
                                  })
                                  .catch(err => {
                                    console.warn("Could not get DRC-20 tokens after connection:", err);
                                    
                                    // Still dispatch the complete event even if token fetch fails
                                    window.dispatchEvent(new CustomEvent('wallet_data_complete', {
                                      detail: { address, balance, transactions, tokens: [] }
                                    }));
                                  });
                              }
                            })
                            .catch(err => console.warn("Could not get transactions after connection:", err));
                        })
                        .catch(err => console.warn("Could not get balance after connection:", err));
                    }
                  })
                  .catch((err: unknown) => console.warn("Could not get wallet address after connection:", err));
              })
              .catch((err: unknown) => {
                console.warn("Direct snap connection after visibility change failed, trying regular connectSnap flow:", err);
                
                // Fall back to the regular connectSnap method
                snapService.connectSnap()
                  .then(() => {
                    console.log("Successfully connected snap using fallback method after visibility change");
                    
                    // Update our internal state
                    setIsConnected(true);
                    setIsInstalled(true);
                    setIsInitialized(true);
                    
                    // On successful connection, remove the timestamp and reconnecting flag
                    clearConnectionAttemptState();
                    
                    // Dispatch success event
                    notifyMobileConnectionSuccess('Successfully connected to MetaMask via visibility change.');
                  })
                  .catch(err => {
                    console.warn("All auto-connection attempts after visibility change failed:", err);
                    
                    // If this is a rejection error, remove the timestamp to prevent further auto-reconnection attempts
                    if (err.message?.includes('rejected') || err.message?.includes('denied')) {
                      clearConnectionAttemptState();
                    }
                    
                    // Dispatch failure event that UI can listen for
                    notifyMobileConnectionFailed('Failed to connect via visibility change. Please try again.', err.message);
                  });
              });
            } else {
              console.log("MetaMask still not available after visibility change");
              // Keep the timestamp for now, we might get another visibility change when it actually becomes available
            }
          }, 1500); // Increased delay to give more time for initialization
        } else {
          // If no active connection attempt, clean it up just to be safe
          clearConnectionAttemptState();
        }
      }
    };
    
    // Register visibility change listener
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      clearInterval(statusCheckInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [checkStatus, isConnected, isInitialized, isMobile, connectSnap]);

  /**
   * Disconnect from MetaMask and remove the Snap
   */
  const disconnectSnap = useCallback(async () => {
    // Update the React state first to ensure UI updates immediately
    setIsConnectedFromMetaMask(false);
    
    // Check if we have a user profile or saved wallets before proceeding
    const hasProfile = localStorage.getItem('doge_logged_in') === 'true';
    const hasWallets = localStorage.getItem('doge_has_wallets') === 'true';
    
    // Different disconnection behavior based on profile/wallet state
    if (!hasProfile && !hasWallets) {
      // If no profile or wallets, do a complete reset
      localStorage.removeItem('doge_metamask_connected');
      localStorage.removeItem('doge_cached_address');
      localStorage.removeItem('doge_using_cached_address');
    } else {
      // If user has profile/wallets, preserve the cached address
      // but mark as using cached state instead of active connection
      localStorage.setItem('doge_metamask_connected', 'false');
      localStorage.setItem('doge_using_cached_address', 'true');
    }
    
    // Mark the connection state as explicitly disconnected
    localStorage.setItem('doge_connection_state', 'disconnected');
    
    // Dispatch event to notify components of disconnection
    try {
      window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
        detail: { connected: false }
      }));
    } catch (e) {
      console.warn('Error dispatching disconnection event:', e);
    }
    
    if (!isMetaMaskAvailable) {
      cleanupState();
      return;
    }

    try {
      setIsInitializing(true);
      
      // First use our snap service to handle disconnection properly
      try {
        await snapService.disconnectSnap();
        console.log('Successfully disconnected via snap service');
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
          console.log('Successfully revoked site permissions');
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

  // Check connection state from localStorage
  useEffect(() => {
    function checkConnectionState() {
      const connectionState = localStorage.getItem('doge_connection_state');
      const isMetaMaskConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      setHasAttemptedConnection(
        connectionState === 'attempted' || 
        connectionState === 'connected' || 
        isMetaMaskConnected
      );
      
      // Also update the direct connection status for indicator
      setIsConnectedFromMetaMask(isMetaMaskConnected);
    }
    
    // Check state immediately
    checkConnectionState();
    
    // Listen for storage events
    window.addEventListener('storage', checkConnectionState);
    
    // Also listen for custom events
    const handleConnectionUpdate = () => {
      setTimeout(checkConnectionState, 50);
    };
    window.addEventListener('metamask_connection_updated', handleConnectionUpdate);
    
    return () => {
      window.removeEventListener('storage', checkConnectionState);
      window.removeEventListener('metamask_connection_updated', handleConnectionUpdate);
    };
  }, [isConnected]);

  return {
    isConnected,
    isInstalled,
    error,
    isInitializing,
    isInitialized,
    isMobile,
    isInAppBrowser: isInAppBrowserState,
    isConnectedFromMetaMask,
    hasAttemptedConnection,
    connectSnap,
    disconnectSnap,
    checkStatus
  };
}