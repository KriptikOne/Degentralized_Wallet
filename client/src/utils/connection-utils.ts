/**
 * Shared utility functions for handling connection state
 * This file contains utilities used by both connection-checker.ts and mobile-wallet-connector.ts
 * to avoid circular dependencies
 */

// Connection attempt storage key
const CONNECTION_ATTEMPT_KEY = 'doge_mm_connection_attempt';

/**
 * Sets the connection attempt timestamp in localStorage
 * This is used to track when a mobile connection attempt was made
 */
export function setConnectionAttemptTimestamp(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CONNECTION_ATTEMPT_KEY, Date.now().toString());
}

/**
 * Gets the connection attempt timestamp from localStorage
 * @returns The timestamp as a number, or null if not found
 */
export function getConnectionAttemptTimestamp(): number | null {
  if (typeof window === 'undefined') return null;
  const timestamp = localStorage.getItem(CONNECTION_ATTEMPT_KEY);
  return timestamp ? parseInt(timestamp, 10) : null;
}

/**
 * Clears the connection attempt state from localStorage
 */
export function clearConnectionAttemptState(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(CONNECTION_ATTEMPT_KEY);
}

/**
 * Check if a connection attempt was made recently (within the last 5 minutes)
 * @returns true if a recent connection attempt was detected
 */
export function wasRecentConnectionAttempt(): boolean {
  const timestamp = getConnectionAttemptTimestamp();
  if (!timestamp) return false;
  
  const now = Date.now();
  const fiveMinutesMs = 5 * 60 * 1000;
  
  return now - timestamp < fiveMinutesMs;
}

/**
 * Mark a successful mobile connection
 * This sets the various connection flags consistently
 */
export function notifyMobileConnectionSuccess() {
  // Set connection flags
  localStorage.setItem('doge_connection_state', 'connected');
  localStorage.setItem('doge_metamask_connected', 'true');
  
  // Clear cached flags that might be present
  localStorage.removeItem('doge_using_cached_address');
  localStorage.removeItem('doge_cached_address');

  console.log('Mobile connection success - settings flags and dispatching event');

  // Dispatch a custom event to notify the UI
  window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
    detail: { connection: 'connected' }
  }));
  
  // Force reload the page to ensure all components recognize the connected state
  setTimeout(() => {
    window.location.reload();
  }, 500);
}