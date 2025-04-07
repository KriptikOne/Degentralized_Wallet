/**
 * Connection Checker Module
 * 
 * This module provides functionality to detect and verify MetaMask connections,
 * particularly for mobile devices where the connection state can be lost or 
 * require additional verification after returning from the MetaMask app.
 */

import { snapService } from './snap-service';
import { wasRecentConnectionAttempt, isInReconnectCooldown } from '../utils/connection-utils';

// Event types for connection events
export type ConnectionEvent = 'connected' | 'pending' | 'failed' | 'verified';

// Storage keys for connection state
const STORAGE_KEYS = {
  PENDING_CONNECTION: 'doge_pending_connection',
  CONNECTION_TIMESTAMP: 'doge_connection_timestamp',
  VERIFICATION_ATTEMPTS: 'doge_verification_attempts',
  CONNECTION_STATE: 'doge_connection_state',
  CONNECTION_ERROR: 'doge_connection_error'
};

/**
 * Check if a connection is pending from a prior MetaMask app interaction
 * @returns true if a connection was initiated but not completed
 */
export function hasPendingConnection(): boolean {
  return localStorage.getItem(STORAGE_KEYS.PENDING_CONNECTION) === 'true';
}

/**
 * Set the connection as pending (e.g., before opening MetaMask)
 */
export function markConnectionPending(): void {
  localStorage.setItem(STORAGE_KEYS.PENDING_CONNECTION, 'true');
  localStorage.setItem(STORAGE_KEYS.CONNECTION_TIMESTAMP, Date.now().toString());
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'pending');
  localStorage.removeItem(STORAGE_KEYS.CONNECTION_ERROR);
}

/**
 * Clear the pending connection state
 */
export function clearPendingConnection(): void {
  localStorage.removeItem(STORAGE_KEYS.PENDING_CONNECTION);
  localStorage.removeItem(STORAGE_KEYS.CONNECTION_TIMESTAMP);
  // Don't clear the connection state here - it should be set to connected/failed explicitly
}

/**
 * Mark the connection as failed with an optional error message
 */
export function markConnectionFailed(errorMessage?: string): void {
  localStorage.removeItem(STORAGE_KEYS.PENDING_CONNECTION);
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'failed');
  
  // Clear all connection-related flags
  localStorage.removeItem('doge_metamask_connected');
  localStorage.removeItem('doge_using_cached_address');
  localStorage.removeItem('doge_cached_address');
  
  if (errorMessage) {
    localStorage.setItem(STORAGE_KEYS.CONNECTION_ERROR, errorMessage);
  }
  
  // Dispatch an event to notify UI components about the connection failure
  try {
    window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
      detail: { connected: false, error: errorMessage }
    }));
  } catch (e) {
    console.warn('Error dispatching connection event:', e);
  }
}

/**
 * Mark the connection as successful
 * Sets both the connection state and the metamask_connected flag for UI indicators
 */
export function markConnectionSuccessful(): void {
  localStorage.removeItem(STORAGE_KEYS.PENDING_CONNECTION);
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'connected');
  localStorage.removeItem(STORAGE_KEYS.CONNECTION_ERROR);
  
  // Set the flag used by nav-header for the connection indicator
  localStorage.setItem('doge_metamask_connected', 'true');
  
  // Clear any previous cached data but NOT address (important for reconnection)
  snapService.resetCache(true); // Keep address if available
  
  // Use a more reliable method for initial data fetching
  setTimeout(async () => {
    try {
      console.log('Fetching initial wallet data after successful connection...');
      
      // First, try to get the address directly using ethereum.request() if available
      if (window.ethereum) {
        try {
          const result = await window.ethereum.request({
            method: 'wallet_invokeSnap',
            params: {
              snapId: 'npm:@doggyfi-official/kobosu',
              request: {
                method: 'doge_getAddress',
                params: { addressIndex: 0 }
              }
            }
          });
          
          if (result && typeof result === 'string') {
            console.log(`Direct address fetch successful: ${result.substring(0, 10)}...`);
            
            // Store address in localStorage immediately (no direct cache access)
            localStorage.setItem('doge_cached_address', result);
            
            // Use snapService methods to update cache properly
            snapService.setCachedAddress(result);
            
            // Trigger balance fetch with delay to prevent throttling
            setTimeout(async () => {
              try {
                const balance = await window.ethereum.request({
                  method: 'wallet_invokeSnap',
                  params: {
                    snapId: 'npm:@doggyfi-official/kobosu',
                    request: {
                      method: 'doge_getBalance',
                      params: { addressIndex: 0 }
                    }
                  }
                });
                
                if (balance && typeof balance === 'string') {
                  console.log(`Direct balance fetch successful: ${balance} DOGE`);
                  localStorage.setItem('doge_cached_balance', balance);
                  
                  // Use snapService methods to update cache properly
                  snapService.setCachedBalance(balance);
                }
              } catch (balanceErr) {
                console.warn('Direct balance fetch failed:', balanceErr);
              }
            }, 1000);
            
            return; // Exit early if direct fetch worked
          }
        } catch (directErr) {
          console.warn('Direct ethereum.request address fetch failed, trying snapService:', directErr);
        }
      }
      
      // Fallback to snapService methods if direct ethereum.request fails
      const address = await snapService.getAddress(0);
      console.log(`Address fetch via snapService successful: ${address.substring(0, 10)}...`);
      
      // Wait before fetching balance to avoid throttling
      setTimeout(async () => {
        try {
          const balance = await snapService.getBalance(0);
          console.log(`Balance fetch successful: ${balance} DOGE`);
        } catch (balanceErr) {
          console.warn('Balance fetch via snapService failed:', balanceErr);
        }
      }, 1500);
      
    } catch (err) {
      console.warn('Initial wallet data fetch failed:', err);
      
      // Even if direct fetch fails, still attempt one last time with a longer timeout
      setTimeout(() => {
        snapService.getAddress(0).catch(finalErr => {
          console.warn('Final address fetch attempt failed:', finalErr);
        });
      }, 3000);
    }
  }, 500); // Short delay after connection before fetching data
  
  // MAJOR ENHANCEMENT: Use the aggressive notifyMobileConnectionSuccess function
  // This is critical to ensure the UI updates immediately and completely
  try {
    // First attempt to dynamically import the mobile wallet connector to avoid circular dependencies
    import('../lib/mobile-wallet-connector').then(({ notifyMobileConnectionSuccess }) => {
      // First immediately use any cached address we have
  const cachedAddress = localStorage.getItem('doge_cached_address');
  if (cachedAddress) {
    // Call the enhanced connection success function with cached address immediately
    notifyMobileConnectionSuccess('Connection confirmed with cached address', cachedAddress);
    console.log('Enhanced UI updates applied via notifyMobileConnectionSuccess with cached address');
    
    // Then schedule a delayed address fetch to update with the real address without throttling
    setTimeout(() => {
      // Try to fetch a fresh address after a delay to avoid throttling
      snapService.getAddress(0).then(freshAddress => {
        if (freshAddress !== cachedAddress) {
          console.log(`Updated address from ${cachedAddress.substring(0, 8)}... to ${freshAddress.substring(0, 8)}...`);
          notifyMobileConnectionSuccess('Connection confirmed with fresh address', freshAddress);
        }
        
        // Wait before trying to fetch balance to prevent throttling
        setTimeout(() => {
          snapService.getBalance(0).catch(err => {
            console.warn('Delayed balance fetch failed:', err);
          });
        }, 2000);
      }).catch(err => {
        console.warn('Delayed address fetch failed:', err);
      });
    }, 1500);
  } else {
    // No cached address available, try to fetch one but with a delay
    setTimeout(() => {
      snapService.getAddress(0).then(address => {
        notifyMobileConnectionSuccess('Connection confirmed with address fetch', address);
        console.log('Enhanced UI updates applied via notifyMobileConnectionSuccess with fresh address');
        
        // Wait before trying to fetch balance
        setTimeout(() => {
          snapService.getBalance(0).catch(err => {
            console.warn('Balance fetch failed:', err);
          });
        }, 2000);
      }).catch(addressErr => {
        console.warn('Address fetch failed after connection:', addressErr);
        notifyMobileConnectionSuccess('Connection confirmed, but address fetch failed');
      });
    }, 1000);
  }
    }).catch(err => {
      console.warn('Could not import notifyMobileConnectionSuccess, using fallback method:', err);
      
      // Fallback to direct DOM manipulation if import fails
      fallbackDomUpdate();
    });
  } catch (importErr) {
    console.warn('Error with dynamic import, using fallback DOM update:', importErr);
    fallbackDomUpdate();
  }
  
  // Fallback function for direct DOM manipulation if the enhanced method fails
  function fallbackDomUpdate() {
    try {
      // Try to use the global utility function first
      if (window.updateWalletIndicator) {
        window.updateWalletIndicator('connected');
        console.log('Successfully updated wallet indicators using global function');
        return;
      }
      
      // Otherwise, continue with direct DOM manipulation
      // Force all wallet connection indicators to update immediately
      const walletIndicators = document.querySelectorAll('[data-wallet-indicator]');
      walletIndicators.forEach(indicator => {
        // Update attributes to trigger re-render
        indicator.setAttribute('data-connection-state', 'connected');
        
        // If this is a direct indicator element, update its class
        if (indicator.classList.contains('wallet-indicator-dot')) {
          indicator.classList.remove('bg-yellow-500');
          indicator.classList.add('bg-green-500');
          
          // Directly modify style for immediate visibility
          if (indicator.id === 'wallet-indicator-main') {
            (indicator as HTMLElement).style.display = 'block';
          }
        }
      });
      
      // CRITICAL FIX: Try to directly grab the main indicator by ID to ensure it's visible
      const mainIndicator = document.getElementById('wallet-indicator-main');
      if (mainIndicator) {
        mainIndicator.classList.remove('bg-yellow-500');
        mainIndicator.classList.add('bg-green-500');
        mainIndicator.classList.remove('opacity-0');
        (mainIndicator as HTMLElement).style.display = 'block';
        console.log('Successfully updated main wallet indicator to green (connected)');
      }
      
      // CRITICAL FIX: Also look for any wallet section and disconnected message elements
      const walletSections = document.querySelectorAll('[data-connected-wallet-section]');
      walletSections.forEach(section => {
        (section as HTMLElement).style.display = 'block';
        section.classList.remove('hidden');
      });
      
      const disconnectedMsgs = document.querySelectorAll('[data-disconnected-wallet-message]');
      disconnectedMsgs.forEach(msg => {
        (msg as HTMLElement).style.display = 'none';
        msg.classList.add('hidden');
      });
    } catch (e) {
      console.warn('Error directly updating indicator elements:', e);
    }
  }
  
  // Dispatch an event to notify UI components about the connection
  try {
    window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
      detail: { connected: true }
    }));
  } catch (e) {
    console.warn('Error dispatching connection event:', e);
  }
}

/**
 * Get the current connection state
 */
export function getConnectionState(): string {
  return localStorage.getItem(STORAGE_KEYS.CONNECTION_STATE) || 'unknown';
}

/**
 * Get the last connection error if any
 */
export function getLastConnectionError(): string | null {
  return localStorage.getItem(STORAGE_KEYS.CONNECTION_ERROR);
}

/**
 * Verify the MetaMask connection by checking if the snap is accessible
 * This is useful after returning from the MetaMask app on mobile
 * 
 * @returns Promise resolving to true if connection is verified
 */
export async function verifyConnection(): Promise<boolean> {
  try {
    console.log('Starting connection verification process');
    
    // Check if we're in the reconnection cooldown period after a disconnect
    if (isInReconnectCooldown()) {
      console.log('Connection check failed, but not triggering reconnection');
      return false;
    }
    
    // Update the verification attempt counter
    const currentAttempts = localStorage.getItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
    const attempts = currentAttempts ? parseInt(currentAttempts, 10) + 1 : 1;
    localStorage.setItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS, attempts.toString());
    console.log(`Verification attempt #${attempts}`);
    
    // Method 1: Check for ethereum object
    if (!window.ethereum) {
      console.warn('Method 1 failed: No ethereum object found');
      if (attempts >= 3) {
        markConnectionFailed('MetaMask not detected. Please ensure MetaMask is installed.');
        localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
        return false;
      }
      return false;
    }
    
    // Method 2: Check if accounts are accessible
    try {
      console.log('Method 2: Checking accounts');
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      
      if (accounts && Array.isArray(accounts) && accounts.length > 0) {
        console.log(`Method 2: Accounts found: ${accounts.length}`);
      } else {
        console.warn('Method 2: No accounts found');
      }
    } catch (accountsError) {
      console.warn('Method 2 failed:', accountsError);
    }
    
    // Method 3: Check snap state from stored state
    try {
      console.log('Method 3: Verifying snap state');
      const state = await snapService.getState();
      
      if (state) {
        console.log('Method 3: Snap state successfully retrieved');
        markConnectionSuccessful();
        localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
        return true;
      } else {
        console.warn('Method 3: Snap state not found');
      }
    } catch (stateError) {
      console.warn('Method 3 failed:', stateError);
    }
    
    // Method 4: Connect the snap directly - this is the most important step for mobile
    // We do this earlier in the process, even on the first attempt
    try {
      console.log('Method 4: Attempting direct snap connection - essential for mobile');
      
      // First try the wallet_requestSnaps method which is more reliable for mobile
      if (window.ethereum) {
        try {
          // Try requestSnaps first which works more reliably on mobile
          await window.ethereum.request({
            method: 'wallet_requestSnaps',
            params: {
              'npm:@doggyfi-official/kobosu': {}
            }
          });
          console.log('Method 4: Direct wallet_requestSnaps connection succeeded!');
          markConnectionSuccessful();
          return true;
        } catch (requestSnapsError) {
          console.warn('wallet_requestSnaps failed, falling back to connectSnap:', requestSnapsError);
          // Continue to connectSnap fallback
        }
      }
      
      // Fallback to snapService.connectSnap()
      await snapService.connectSnap();
      console.log('Method 4: Fallback direct connection with snapService succeeded!');
      markConnectionSuccessful();
      
      // Notify UI of successful connection with event
      window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
        detail: { message: 'Successfully connected to MetaMask' }
      }));
      
      // Reset attempt counter on success
      localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
      
      return true;
    } catch (connectError) {
      console.warn('Method 4 failed - trying alternative approach:', connectError);
      
      // If the first connectSnap fails, try again with a small delay
      // This helps in mobile environments where the wallet might need a moment
      try {
        console.log('Method 4b: Retrying direct snap connection after delay');
        await new Promise(resolve => setTimeout(resolve, 800)); // Increased delay for mobile
        
        // Try requestSnaps again after delay - this often helps on mobile
        if (window.ethereum) {
          try {
            await window.ethereum.request({
              method: 'wallet_requestSnaps',
              params: {
                'npm:@doggyfi-official/kobosu': {}
              }
            });
            console.log('Method 4b: Delayed wallet_requestSnaps succeeded!');
            markConnectionSuccessful();
            return true;
          } catch (delayedRequestError) {
            console.warn('Delayed wallet_requestSnaps failed, trying connectSnap:', delayedRequestError);
          }
        }
        
        // Final attempt with snapService.connectSnap()
        await snapService.connectSnap();
        console.log('Method 4b: Fallback direct connection succeeded on retry!');
        markConnectionSuccessful();
        
        // Notify UI of successful connection with event
        window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
          detail: { message: 'Successfully connected to MetaMask' }
        }));
        
        // Reset attempt counter on success
        localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
        
        return true;
      } catch (retryError) {
        console.warn('Method 4b failed:', retryError);
      }
    }
    
    // If on 3rd attempt and still not connected, consider it failed
    if (attempts >= 3) {
      console.error('Connection verification failed after multiple attempts');
      markConnectionFailed('Connection verification failed. Make sure MetaMask is connected and the Dogecoin Snap is installed.');
      
      // Reset attempt counter on final failure
      localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
      
      return false;
    }
    
    // Not verified yet, but not final failure
    console.log(`Verification attempt ${attempts} inconclusive. Will retry on next check.`);
    return false;
  } catch (error) {
    console.error('Unexpected error during connection verification:', error);
    
    // If there's a catastrophic error on 3rd try, mark as failed
    const storedAttempts = localStorage.getItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
    if (storedAttempts && parseInt(storedAttempts, 10) >= 3) {
      markConnectionFailed('Connection verification failed due to an unexpected error');
      localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
    }
    
    return false;
  }
}

/**
 * Set up visibility change handlers to detect when user returns from MetaMask app
 * and automatically verify the connection
 */
export function setupConnectionVerificationHandlers(): () => void {
  let verificationTimer: number | null = null;
  
  // Track the last verification time to prevent too frequent checks
  let lastVerificationTime = 0;
  const VERIFICATION_COOLDOWN = 5000; // 5 seconds between visibility checks
  
  // Handler for when page becomes visible again (user returning from MetaMask)
  const visibilityHandler = async () => {
    if (document.visibilityState === 'visible') {
      // Prevent too frequent checks - only allow once every 5 seconds
      const now = Date.now();
      if (now - lastVerificationTime < VERIFICATION_COOLDOWN) {
        console.log('Visibility handler cooldown - skipping check (too frequent)');
        return;
      }
      lastVerificationTime = now;
      
      // Check if we're in the reconnection cooldown period
      if (isInReconnectCooldown()) {
        console.log('In reconnect cooldown period - skipping auto-connection check');
        return;
      }
      
      // Check if we're already connected
      if (getConnectionState() === 'connected') {
        // If we're already connected, no need to verify again
        console.log('Already connected - skipping redundant connection check');
        return;
      }
      
      const pendingConnection = hasPendingConnection();
      const recentConnectionAttempt = wasRecentConnectionAttempt();
      const connectionState = getConnectionState();
      
      console.log('Page became visible:', {
        pendingConnection,
        recentConnectionAttempt,
        connectionState
      });
      
      // Only proceed with verification if we have an explicit reason to believe
      // a connection attempt is in progress or pending
      if (pendingConnection || connectionState === 'pending' || recentConnectionAttempt) {
        // If there was a recent connection attempt but no pending flag,
        // explicitly mark it as pending for UI state consistency
        if (recentConnectionAttempt && !pendingConnection) {
          markConnectionPending();
        }
        
        // Clear any existing timers to prevent multiple parallel verification attempts
        if (verificationTimer) {
          clearTimeout(verificationTimer);
          verificationTimer = null;
        }
        
        // On mobile, use a single attempt with a longer delay
        // This prevents multiple parallel connection attempts
        verificationTimer = window.setTimeout(async () => {
          console.log('Starting verification after return from MetaMask');
          try {
            // First try direct connection with wallet_requestSnaps - best for mobile
            if (window.ethereum) {
              try {
                await window.ethereum.request({
                  method: 'wallet_requestSnaps',
                  params: {
                    'npm:@doggyfi-official/kobosu': {}
                  }
                });
                console.log('Direct wallet_requestSnaps succeeded after visibility change!');
                markConnectionSuccessful();
                return;
              } catch (requestError) {
                console.warn('wallet_requestSnaps failed after visibility change, trying connectSnap:', requestError);
              }
            }
            
            // Fallback to snapService for compatibility
            await snapService.connectSnap();
            console.log('Fallback connectSnap succeeded after visibility change!');
            markConnectionSuccessful();
            
            // If direct connection succeeds, dispatch event for UI updates
            window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
              detail: { message: 'Successfully connected to MetaMask' }
            }));
          } catch (error) {
            console.warn('Direct connection failed, trying standard verification:', error);
            
            // Fall back to standard verification
            const verified = await verifyConnection();
            
            if (verified) {
              console.log('Verification successful after return');
              window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
                detail: { message: 'Successfully connected to MetaMask' }
              }));
            } else {
              console.log('Verification failed after return - will try again on next visibility change');
            }
          }
        }, 2000); // Single attempt with 2 second delay
      }
    }
  };
  
  // Add event listener for visibility changes
  document.addEventListener('visibilitychange', visibilityHandler);
  
  // Also handle custom visibility events for compatibility
  window.addEventListener('pageshow', visibilityHandler);
  
  // Clean up function
  return () => {
    if (verificationTimer) {
      clearTimeout(verificationTimer);
    }
    document.removeEventListener('visibilitychange', visibilityHandler);
    window.removeEventListener('pageshow', visibilityHandler);
  };
}

/**
 * Initialize the connection checker module
 * Call this during app startup to ensure connection state is properly detected
 */
export function initConnectionChecker(): () => void {
  console.log('Initializing connection checker');
  
  // Detect current connection state first
  const currentState = getConnectionState();
  console.log(`Current connection state: ${currentState}`);
  
  // Check if we're in the reconnection cooldown period after a disconnect
  if (isInReconnectCooldown()) {
    console.log('In reconnect cooldown period - skipping auto-connection');
    return setupConnectionVerificationHandlers();
  }
  
  // Check if we're already connected - no need to verify again
  if (currentState === 'connected') {
    console.log('Already connected - no need for initial verification');
    return setupConnectionVerificationHandlers();
  }
  
  // Check if we have cached data to use
  const hasCachedAddress = localStorage.getItem('doge_cached_address') !== null;
  
  // Check if there was a recent connection attempt on page load
  if (wasRecentConnectionAttempt()) {
    console.log('Detected recent connection attempt on page load');
    
    // If there is no pending connection flag but we have a recent attempt
    // timestamp, set the pending flag to ensure the UI shows proper status
    if (currentState !== 'pending' && !hasPendingConnection()) {
      console.log('Setting pending connection flag for recent attempt');
      markConnectionPending();
    }
    
    // Only attempt automatic verification if we have a good reason to
    // (recent attempt timestamp within last 2 minutes)
    const attemptTimestamp = localStorage.getItem('doge_mm_connection_attempt_timestamp');
    if (attemptTimestamp) {
      const attemptTime = parseInt(attemptTimestamp, 10);
      const now = Date.now();
      const timeSinceAttempt = now - attemptTime;
      
      if (timeSinceAttempt < 120000) { // Less than 2 minutes ago
        // Use longer delay for auto-verification to allow app to fully load first
        setTimeout(async () => {
          // Double-check we're still in a valid state for verification
          if (!isInReconnectCooldown() && getConnectionState() !== 'connected') {
            console.log('Auto-verifying connection after recent attempt');
            await verifyConnection();
          }
        }, 3000); // More generous delay for initial load
      } else {
        console.log('Connection attempt too old, not auto-verifying');
      }
    }
  } else if (hasCachedAddress && currentState !== 'disconnected') {
    // If we have cached data but no explicit connect/disconnect status
    // Just use the cached state without attempting automatic verification
    console.log('Using cached wallet data, not attempting verification');
  }
  
  // Set up visibility change handlers
  const cleanup = setupConnectionVerificationHandlers();
  
  // Return cleanup function
  return cleanup;
}