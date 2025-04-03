/**
 * Connection Checker Module
 * 
 * This module provides functionality to detect and verify MetaMask connections,
 * particularly for mobile devices where the connection state can be lost or 
 * require additional verification after returning from the MetaMask app.
 */

import { snapService } from './snap-service';
import { wasRecentConnectionAttempt } from '../utils/connection-utils';

// Event types for connection events
export type ConnectionEvent = 'connected' | 'pending' | 'failed' | 'verified';

// Storage keys for connection state
const STORAGE_KEYS = {
  PENDING_CONNECTION: 'doge_pending_connection',
  CONNECTION_TIMESTAMP: 'doge_connection_timestamp',
  VERIFICATION_ATTEMPTS: 'doge_verification_attempts',
  CONNECTION_STATE: 'doge_connection_state',
  LAST_ERROR: 'doge_connection_error'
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
  localStorage.removeItem(STORAGE_KEYS.LAST_ERROR);
  
  // Dispatch event for UI updates
  window.dispatchEvent(new CustomEvent('metamask_connection_pending', {
    detail: { timestamp: Date.now() }
  }));
}

/**
 * Clear the pending connection state
 */
export function clearPendingConnection(): void {
  localStorage.removeItem(STORAGE_KEYS.PENDING_CONNECTION);
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'idle');
}

/**
 * Mark the connection as failed with an optional error message
 */
export function markConnectionFailed(errorMessage?: string): void {
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'failed');
  if (errorMessage) {
    localStorage.setItem(STORAGE_KEYS.LAST_ERROR, errorMessage);
  }
  
  // Clear pending state
  localStorage.removeItem(STORAGE_KEYS.PENDING_CONNECTION);
  
  // Dispatch event for UI updates
  window.dispatchEvent(new CustomEvent('metamask_connection_failed', {
    detail: { 
      timestamp: Date.now(),
      error: errorMessage
    }
  }));
}

/**
 * Mark the connection as successful
 */
export function markConnectionSuccessful(): void {
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'connected');
  localStorage.removeItem(STORAGE_KEYS.PENDING_CONNECTION);
  
  // Dispatch event for UI updates
  window.dispatchEvent(new CustomEvent('metamask_connection_success', {
    detail: { timestamp: Date.now() }
  }));
}

/**
 * Get the current connection state
 */
export function getConnectionState(): string {
  return localStorage.getItem(STORAGE_KEYS.CONNECTION_STATE) || 'idle';
}

/**
 * Get the last connection error if any
 */
export function getLastConnectionError(): string | null {
  return localStorage.getItem(STORAGE_KEYS.LAST_ERROR);
}

/**
 * Verify the MetaMask connection by checking if the snap is accessible
 * This is useful after returning from the MetaMask app on mobile
 * 
 * @returns Promise resolving to true if connection is verified
 */
export async function verifyConnection(): Promise<boolean> {
  try {
    // Get and increment verification attempt counter
    let attempts = 1;
    const storedAttempts = localStorage.getItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
    if (storedAttempts) {
      attempts = parseInt(storedAttempts, 10) + 1;
    }
    localStorage.setItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS, attempts.toString());
    
    // Try multiple verification methods in sequence
    console.log(`Starting connection verification check (attempt ${attempts})...`);
    
    // Method 1: Check if window.ethereum exists (desktop/extension case)
    const hasEthereum = typeof window.ethereum !== 'undefined';
    console.log(`Method 1: window.ethereum ${hasEthereum ? 'is' : 'is not'} available`);
    
    // Method 2: Try to get accounts from window.ethereum
    if (hasEthereum) {
      try {
        console.log('Method 2: Requesting accounts from window.ethereum');
        // Safely handle the window.ethereum check
        if (window.ethereum && typeof window.ethereum.request === 'function') {
          const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' }) as string[];
          if (accounts && Array.isArray(accounts) && accounts.length > 0) {
            console.log('Connected account found:', accounts[0]);
          }
        } else {
          console.warn('Method 2: window.ethereum.request not available');
        }
      } catch (ethError) {
        console.warn('Method 2 failed:', ethError);
      }
    }
    
    // Method 3: Try to use the snap service to get state
    try {
      console.log('Method 3: Checking snap state through snapService');
      const state = await snapService.getState();
      console.log('Snap state retrieved:', state);
      
      if (state) {
        console.log('Connection verified through snap state!');
        markConnectionSuccessful();
        
        // Notify UI of successful connection with event
        window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
          detail: { message: 'Successfully connected to MetaMask' }
        }));
        
        // Also dispatch the camelCase version for compatibility
        window.dispatchEvent(new CustomEvent('metamaskMobileConnected', {
          detail: { message: 'Successfully connected to MetaMask' }
        }));
        
        // Reset attempt counter on success
        localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
        
        return true;
      } else {
        console.warn('Method 3: State exists but is empty or invalid');
      }
    } catch (stateError) {
      console.warn('Method 3 failed:', stateError);
    }
    
    // Method 4: Try connecting the snap directly as a last resort
    if (attempts >= 2) {
      try {
        console.log('Method 4: Attempting direct snap connection as last resort');
        await snapService.connectSnap();
        console.log('Method 4: Direct snap connection succeeded!');
        markConnectionSuccessful();
        
        // Notify UI of successful connection with event
        window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
          detail: { message: 'Successfully connected to MetaMask' }
        }));
        
        // Reset attempt counter on success
        localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
        
        return true;
      } catch (connectError) {
        console.warn('Method 4 failed:', connectError);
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
  
  // Handler for when page becomes visible again (user returning from MetaMask)
  const visibilityHandler = async () => {
    if (document.visibilityState === 'visible') {
      const pendingConnection = hasPendingConnection();
      const recentConnectionAttempt = wasRecentConnectionAttempt();
      const connectionState = getConnectionState();
      
      console.log('Page became visible:', {
        pendingConnection,
        recentConnectionAttempt,
        connectionState
      });
      
      // Check for either explicit pending connection or recent connection attempt
      // This handles both the manual flagging approach and timestamp-based detection
      if (pendingConnection || connectionState === 'pending' || recentConnectionAttempt) {
        // If there was a recent connection attempt but no pending flag,
        // explicitly mark it as pending for UI state consistency
        if (recentConnectionAttempt && !pendingConnection) {
          markConnectionPending();
        }
        
        // Wait a moment for everything to initialize after return
        if (verificationTimer) {
          clearTimeout(verificationTimer);
        }
        
        // Multiple verification attempts with increasing delays
        verificationTimer = window.setTimeout(async () => {
          console.log('Attempting to verify connection after return from MetaMask');
          const verified = await verifyConnection();
          
          if (verified) {
            console.log('Initial verification successful');
            // Dispatch event for UI updates
            window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
              detail: {
                message: 'Successfully connected to MetaMask'
              }
            }));
          } else {
            // Try again in 1.5 seconds if first attempt fails
            setTimeout(async () => {
              if (getConnectionState() !== 'connected') {
                console.log('Retry verification after delay');
                const retryVerified = await verifyConnection();
                
                if (retryVerified) {
                  console.log('Retry verification successful');
                  window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
                    detail: {
                      message: 'Successfully connected to MetaMask'
                    }
                  }));
                } else {
                  // Final attempt after another delay
                  setTimeout(async () => {
                    if (getConnectionState() !== 'connected') {
                      console.log('Final verification attempt');
                      const finalVerified = await verifyConnection();
                      
                      if (finalVerified) {
                        console.log('Final verification successful');
                        window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
                          detail: {
                            message: 'Successfully connected to MetaMask'
                          }
                        }));
                      }
                    }
                  }, 2500);
                }
              }
            }, 1500);
          }
        }, 800);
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
  
  // Check if there was a recent connection attempt on page load
  if (wasRecentConnectionAttempt()) {
    console.log('Detected recent connection attempt on page load');
    
    // If there is no pending connection flag but we have a recent attempt
    // timestamp, set the pending flag to ensure the UI shows proper status
    if (!hasPendingConnection()) {
      console.log('Setting pending connection flag for recent attempt');
      markConnectionPending();
    }
    
    // Attempt automatic verification after a short delay
    setTimeout(async () => {
      console.log('Auto-verifying connection after recent attempt');
      await verifyConnection();
    }, 1000);
  }
  
  // Set up visibility change handlers
  const cleanup = setupConnectionVerificationHandlers();
  
  // Return cleanup function
  return cleanup;
}