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
 * @param mobileConnection Optional parameter to indicate if this is from a mobile connection
 * @param address Optional wallet address from the mobile connection
 */
export function markConnectionSuccessful(mobileConnection = false, address?: string): void {
  localStorage.removeItem(STORAGE_KEYS.PENDING_CONNECTION);
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'connected');
  localStorage.removeItem(STORAGE_KEYS.CONNECTION_ERROR);
  
  // Set the flag used by nav-header for the connection indicator
  localStorage.setItem('doge_metamask_connected', 'true');
  
  // If we have an address from a mobile connection, save it and notify
  if (mobileConnection && address) {
    localStorage.setItem('doge_cached_address', address);
    localStorage.removeItem('doge_using_cached_address');
    
    // Dispatch an event to notify other components about the mobile connection
    window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
      detail: {
        address: address,
        message: 'Successfully connected to MetaMask Mobile'
      }
    }));
    console.log('Mobile connection successful with address:', address);
  }
  
  // CRITICAL: Set a last successful connection timestamp to prevent excessive verification
  localStorage.setItem('doge_last_successful_connection', Date.now().toString());
  
  // IMPORTANT: Add explicit flag to skip only ADDRESS verification attempts for a while
  // We still want to get balance and transactions, but don't need to re-verify the address repeatedly
  localStorage.setItem('doge_skip_address_verification', 'true');
  setTimeout(() => {
    localStorage.removeItem('doge_skip_address_verification');
  }, 30000); // Block address verification for 30 seconds
  
  // Set a special flag to indicate that we should fetch full wallet data
  // This ensures we get balance and transactions after address verification
  localStorage.setItem('doge_fetch_wallet_data_after_verification', 'true');
  
  // Don't reset the cache or fetch address immediately - this is causing the throttling loop
  // We'll use any cached data we have for immediate UI updates
  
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
    
    // CRITICAL FIX: Skip redundant address and balance fetches if we just got a successful connection
    // Only do a single balance fetch after a much longer delay (15 seconds)
    if (!localStorage.getItem('doge_balance_update_scheduled')) {
      localStorage.setItem('doge_balance_update_scheduled', 'true');
      
      // Schedule a single balance update with significant delay
      setTimeout(() => {
        snapService.getBalance(0).catch(err => {
          console.warn('Scheduled balance fetch failed:', err);
        }).finally(() => {
          localStorage.removeItem('doge_balance_update_scheduled');
        });
      }, 15000); // Much longer delay (15 seconds) to prevent throttling
    }
  } else {
    // No cached address available, try to fetch one but with a significant delay
    if (!localStorage.getItem('doge_address_update_scheduled')) {
      localStorage.setItem('doge_address_update_scheduled', 'true');
      
      // Schedule a single address fetch with significant delay
      setTimeout(() => {
        snapService.getAddress(0).then(address => {
          notifyMobileConnectionSuccess('Connection confirmed with address fetch', address);
          console.log('Enhanced UI updates applied via notifyMobileConnectionSuccess with fresh address');
        }).catch(addressErr => {
          console.warn('Address fetch failed after connection:', addressErr);
          notifyMobileConnectionSuccess('Connection confirmed, but address fetch failed');
        }).finally(() => {
          localStorage.removeItem('doge_address_update_scheduled');
        });
      }, 10000); // Much longer delay (10 seconds) to prevent throttling
    }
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
    
    // CRITICAL FIX: Check for explicit skip address verification flag
    // This is for skipping only the address verification, not all verification
    if (localStorage.getItem('doge_skip_address_verification') === 'true') {
      console.log('Address verification explicitly skipped due to recent success');
      
      // Set flag to ensure we still fetch wallet data (balance and transactions)
      if (localStorage.getItem('doge_fetch_wallet_data_after_verification') !== 'true') {
        localStorage.setItem('doge_fetch_wallet_data_after_verification', 'true');
        console.log('Wallet data fetch flag set to ensure we get full wallet data');
      }
      
      return true; // Optimistically return true to avoid redundant address checks
    }
    
    // Check if we had a successful connection very recently (within 15 seconds)
    const lastSuccessful = localStorage.getItem('doge_last_successful_connection');
    if (lastSuccessful) {
      const lastSuccessTime = parseInt(lastSuccessful, 10);
      const now = Date.now();
      if (now - lastSuccessTime < 15000) { // 15 second cooldown
        console.log('Verification skipped - successful connection in the last 15 seconds');
        return true; // Optimistically return true to avoid redundant checks
      }
    }
    
    // Check if we're in the reconnection cooldown period after a disconnect
    if (isInReconnectCooldown()) {
      console.log('Connection check failed, but not triggering reconnection');
      return false;
    }
    
    // Update the verification attempt counter
    const currentAttempts = localStorage.getItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
    const attempts = currentAttempts ? parseInt(currentAttempts, 10) + 1 : 1;
    
    // CRITICAL FIX: If we have too many attempts in a short period, back off
    if (attempts > 5) {
      console.log('Too many verification attempts, forcing cooldown period');
      localStorage.setItem('doge_skip_verification', 'true');
      setTimeout(() => {
        localStorage.removeItem('doge_skip_verification');
      }, 30000); // Force 30 second cooldown
      return false;
    }
    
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
        markConnectionSuccessful(false); // not a mobile connection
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
      await snapService.connectSnap();
      console.log('Method 4: Direct snap connection succeeded!');
      markConnectionSuccessful(true); // flag as mobile connection
      
      // No need for separate event dispatch as it's now handled in markConnectionSuccessful
      // when the mobileConnection flag is true
      
      // Reset attempt counter on success
      localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
      
      return true;
    } catch (connectError) {
      console.warn('Method 4 failed - trying alternative approach:', connectError);
      
      // If the first connectSnap fails, try again with a small delay
      // This helps in mobile environments where the wallet might need a moment
      try {
        console.log('Method 4b: Retrying direct snap connection after delay');
        await new Promise(resolve => setTimeout(resolve, 500));
        await snapService.connectSnap();
        console.log('Method 4b: Direct snap connection succeeded on retry!');
        markConnectionSuccessful(true); // flag as mobile connection
        
        // No need for separate event dispatch as it's handled in markConnectionSuccessful
        // when the mobileConnection flag is true
        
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
      // CRITICAL FIX: Check for explicit skip address verification flag
      if (localStorage.getItem('doge_skip_address_verification') === 'true') {
        console.log('Visibility handler - address verification explicitly skipped due to recent success');
        
        // Set flag to ensure we still fetch wallet data (balance and transactions)
        if (localStorage.getItem('doge_fetch_wallet_data_after_verification') !== 'true') {
          localStorage.setItem('doge_fetch_wallet_data_after_verification', 'true');
          console.log('Wallet data fetch flag set via visibility handler');
        }
        
        return;
      }
      
      // CRITICAL FIX: Check if we had a successful connection very recently
      const lastSuccessful = localStorage.getItem('doge_last_successful_connection');
      if (lastSuccessful) {
        const lastSuccessTime = parseInt(lastSuccessful, 10);
        const now = Date.now();
        if (now - lastSuccessTime < 15000) { // 15 second cooldown
          console.log('Visibility handler skipped - successful connection in the last 15 seconds');
          return;
        }
      }
      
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
            // First try direct connection which is most important for mobile
            await snapService.connectSnap();
            console.log('Direct snap connection on return succeeded!');
            markConnectionSuccessful(true); // Flag as mobile connection
            
            // No need for separate event dispatch as it's now handled in markConnectionSuccessful
            // when the mobileConnection flag is true
          } catch (error) {
            console.warn('Direct connection failed, trying standard verification:', error);
            
            // Fall back to standard verification
            const verified = await verifyConnection();
            
            if (verified) {
              console.log('Verification successful after return');
              // No need for separate event dispatch as it's now handled in markConnectionSuccessful
              // when the verified flag is set to true in verifyConnection()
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