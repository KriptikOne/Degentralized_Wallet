/**
 * Connection Checker Module
 * 
 * This module provides functionality to detect and verify MetaMask connections,
 * particularly for mobile devices where the connection state can be lost or 
 * require additional verification after returning from the MetaMask app.
 */

import { snapService } from './snap-service';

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
    console.log('Verifying MetaMask connection...');
    
    // Increment verification attempts
    const attempts = parseInt(localStorage.getItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS) || '0', 10) + 1;
    localStorage.setItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS, attempts.toString());
    
    // Try to get MetaMask state - this will throw if not connected
    // We'll use a simple check for now - attempt to get state from MetaMask
    try {
      // Check if MetaMask is connected by attempting to get state
      const state = await snapService.getState();
      
      console.log('Connection verification result:', { state });
      
      if (state) {
        markConnectionSuccessful();
        return true;
      }
    } catch (e) {
      console.warn('State check failed:', e);
    }
    
    // If on 3rd attempt and still not connected, consider it failed
    if (attempts >= 3) {
      markConnectionFailed('Connection verification failed after multiple attempts');
      return false;
    }
    
    return false;
  } catch (error) {
    console.error('Error verifying connection:', error);
    
    // Only mark as failed after multiple attempts
    const attempts = parseInt(localStorage.getItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS) || '0', 10);
    if (attempts >= 3) {
      markConnectionFailed('Connection verification threw an error');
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
      const connectionState = getConnectionState();
      
      console.log('Page became visible, pending connection:', pendingConnection, 'state:', connectionState);
      
      // Only verify if we have a pending connection
      if (pendingConnection || connectionState === 'pending') {
        // Wait a moment for everything to initialize after return
        if (verificationTimer) {
          clearTimeout(verificationTimer);
        }
        
        // Multiple verification attempts with increasing delays
        verificationTimer = window.setTimeout(async () => {
          console.log('Attempting to verify connection after return from MetaMask');
          await verifyConnection();
          
          // Try again in 2 seconds if first attempt fails
          setTimeout(async () => {
            if (getConnectionState() !== 'connected') {
              console.log('Retry verification after delay');
              await verifyConnection();
            }
          }, 2000);
        }, 500);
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
  
  // Set up visibility change handlers
  const cleanup = setupConnectionVerificationHandlers();
  
  // Return cleanup function
  return cleanup;
}