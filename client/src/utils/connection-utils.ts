/**
 * Connection utilities for handling wallet connections and disconnections
 * 
 * This file contains helper functions for managing wallet connection state
 */

// Local storage keys
export const STORAGE_KEYS = {
  CONNECTED: 'doge_metamask_connected',
  CACHED_ADDRESS: 'doge_cached_address',
  USING_CACHED_ADDRESS: 'doge_using_cached_address',
  CONNECTION_STATE: 'doge_connection_state',
  DISCONNECTED_ADDRESS: 'doge_disconnected_address',
  DISCONNECTED_AT: 'doge_disconnected_at',
  VERIFICATION_ATTEMPTS: 'doge_verification_attempts',
  VERIFICATION_TIMESTAMP: 'doge_verification_timestamp',
  LAST_FAILURE: 'doge_mm_last_failure',
};

// Event names
export const CONNECTION_EVENTS = {
  CONNECTED: 'metamaskConnected',
  DISCONNECTED: 'metamaskDisconnected',
  CONNECTION_UPDATED: 'metamask_connection_updated',
  WALLET_READY: 'wallet_ready',
  WALLET_DATA_READY: 'wallet_data_ready',
};

/**
 * Mark the wallet as disconnected by clearing relevant storage items
 */
export function markDisconnection(): void {
  // Store current state for potential reconnection
  const currentAddress = localStorage.getItem(STORAGE_KEYS.CACHED_ADDRESS);
  if (currentAddress) {
    localStorage.setItem(STORAGE_KEYS.DISCONNECTED_ADDRESS, currentAddress);
    localStorage.setItem(STORAGE_KEYS.DISCONNECTED_AT, Date.now().toString());
  }
  
  // Clear active connection state
  localStorage.removeItem(STORAGE_KEYS.CONNECTED);
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'disconnected');
  
  // Clear cached data but keep address for potential reconnection
  // Other code will choose whether to use or discard this address
  localStorage.removeItem(STORAGE_KEYS.USING_CACHED_ADDRESS);
  
  // For complete reset, you could uncomment the line below
  // localStorage.removeItem(STORAGE_KEYS.CACHED_ADDRESS);
  
  // Dispatch disconnection event
  window.dispatchEvent(new CustomEvent(CONNECTION_EVENTS.DISCONNECTED));
  window.dispatchEvent(
    new CustomEvent(CONNECTION_EVENTS.CONNECTION_UPDATED, {
      detail: { connected: false },
    }),
  );
}

/**
 * Check if the wallet connection exists and is valid
 * @returns Boolean indicating if there's a valid connection
 */
export function isValidConnection(): boolean {
  const isConnected = localStorage.getItem(STORAGE_KEYS.CONNECTED) === 'true';
  const hasAddress = !!localStorage.getItem(STORAGE_KEYS.CACHED_ADDRESS);
  
  return isConnected && hasAddress;
}

/**
 * Clear connection attempt state
 * This is used to reset connection attempt tracking after successful or failed connection
 */
export function clearConnectionAttemptState(): void {
  localStorage.removeItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
  localStorage.removeItem(STORAGE_KEYS.VERIFICATION_TIMESTAMP);
  localStorage.removeItem(STORAGE_KEYS.LAST_FAILURE);
}

/**
 * Mark a connection attempt as successful
 * This updates the connection state and dispatches relevant events
 */
export function markConnectionSuccessful(): void {
  localStorage.setItem(STORAGE_KEYS.CONNECTED, 'true');
  localStorage.setItem(STORAGE_KEYS.CONNECTION_STATE, 'connected');
  
  // Clear attempt tracking
  clearConnectionAttemptState();
  
  // Dispatch connection event
  window.dispatchEvent(new CustomEvent(CONNECTION_EVENTS.CONNECTED));
  window.dispatchEvent(
    new CustomEvent(CONNECTION_EVENTS.CONNECTION_UPDATED, {
      detail: { connected: true },
    }),
  );
}

/**
 * Get connection retry details
 * @returns Object with retry count and timestamp
 */
export function getConnectionAttemptDetails(): { 
  attempts: number; 
  timestamp: number;
  lastFailure: number;
} {
  const attemptsStr = localStorage.getItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS);
  const timestampStr = localStorage.getItem(STORAGE_KEYS.VERIFICATION_TIMESTAMP);
  const lastFailureStr = localStorage.getItem(STORAGE_KEYS.LAST_FAILURE);
  
  return {
    attempts: attemptsStr ? parseInt(attemptsStr, 10) : 0,
    timestamp: timestampStr ? parseInt(timestampStr, 10) : 0,
    lastFailure: lastFailureStr ? parseInt(lastFailureStr, 10) : 0,
  };
}

/**
 * Set connection retry details
 * @param attempts Number of connection attempts
 */
export function setConnectionAttempts(attempts: number): void {
  localStorage.setItem(STORAGE_KEYS.VERIFICATION_ATTEMPTS, attempts.toString());
  localStorage.setItem(STORAGE_KEYS.VERIFICATION_TIMESTAMP, Date.now().toString());
}

/**
 * Set connection attempt timestamp
 * @param timestamp Timestamp to set, or current time if not provided
 */
export function setConnectionAttemptTimestamp(timestamp: number = Date.now()): void {
  localStorage.setItem(STORAGE_KEYS.VERIFICATION_TIMESTAMP, timestamp.toString());
}

/**
 * Check if we're in a reconnect cooldown period
 * This prevents frequent reconnection attempts
 * @returns Boolean indicating if we're in a cooldown period
 */
export function isInReconnectCooldown(): boolean {
  const { timestamp, attempts, lastFailure } = getConnectionAttemptDetails();
  const now = Date.now();
  
  // If we've had a recent failure, enforce a longer cooldown
  if (lastFailure && now - lastFailure < 5000) {
    return true;
  }
  
  // If no attempts or timestamp, we're not in cooldown
  if (!attempts || !timestamp) {
    return false;
  }
  
  // Calculate cooldown time based on number of attempts (exponential backoff)
  const cooldownTime = Math.min(30000, 1000 * Math.pow(2, attempts));
  
  // Check if we're still in the cooldown window
  return now - timestamp < cooldownTime;
}

/**
 * Check if there was a recent connection attempt
 * This is used to prevent multiple automatic connection attempts in a short period
 * @param maxAgeMs Maximum age in milliseconds for an attempt to be considered "recent"
 * @returns Boolean indicating if there was a recent connection attempt
 */
export function wasRecentConnectionAttempt(maxAgeMs: number = 10000): boolean {
  const { timestamp } = getConnectionAttemptDetails();
  if (!timestamp) return false;
  
  const now = Date.now();
  return now - timestamp < maxAgeMs;
}