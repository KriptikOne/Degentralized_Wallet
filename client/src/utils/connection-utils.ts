/**
 * Shared utility functions for handling connection state
 * This file contains utilities used by both connection-checker.ts and mobile-wallet-connector.ts
 * to avoid circular dependencies
 */

// Connection attempt storage key
const CONNECTION_ATTEMPT_KEY = 'doge_mm_connection_attempt';
const DISCONNECTION_TIMESTAMP_KEY = 'doge_mm_disconnection_timestamp';
// Key for explicitly marking user-initiated disconnection
const EXPLICIT_DISCONNECT_KEY = 'doge_mm_user_disconnected';
// Default cooldown period after disconnect (in seconds)
const DEFAULT_RECONNECT_COOLDOWN = 30;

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
 * Mark a disconnection with timestamp to enforce cooldown
 * This prevents aggressive reconnection attempts
 * @param isUserInitiated Whether the disconnection was explicitly initiated by the user
 */
export function markDisconnection(isUserInitiated: boolean = true): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DISCONNECTION_TIMESTAMP_KEY, Date.now().toString());
  
  // If the disconnection was initiated by the user (not due to connection errors),
  // set a permanent flag to prevent automatic reconnection
  if (isUserInitiated) {
    localStorage.setItem(EXPLICIT_DISCONNECT_KEY, 'true');
    console.log('User-initiated disconnection marked - automatic reconnection disabled');
  } else {
    console.log('Connection error disconnection marked - temporary cooldown enforced');
  }
}

/**
 * Clear the explicit disconnection flag to allow future automatic reconnections
 */
export function clearExplicitDisconnection(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(EXPLICIT_DISCONNECT_KEY);
  console.log('Explicit disconnection flag cleared - automatic reconnection now allowed');
}

/**
 * Check if the user has explicitly disconnected
 * @returns true if user has explicitly disconnected
 */
export function isExplicitlyDisconnected(): boolean {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(EXPLICIT_DISCONNECT_KEY) === 'true';
}

/**
 * Check if we're in the reconnection cooldown period
 * @param cooldownSeconds Optional cooldown period in seconds
 * @returns true if still in cooldown period or explicitly disconnected
 */
export function isInReconnectCooldown(cooldownSeconds?: number): boolean {
  if (typeof window === 'undefined') return false;
  
  // First check if user explicitly disconnected - this always takes precedence
  if (isExplicitlyDisconnected()) {
    console.log('User explicitly disconnected - automatic reconnection disabled');
    return true; // Always block automatic reconnection if user disconnected
  }
  
  // Otherwise, check the regular cooldown period
  const disconnectTimestamp = localStorage.getItem(DISCONNECTION_TIMESTAMP_KEY);
  if (!disconnectTimestamp) return false;
  
  const now = Date.now();
  const disconnectTime = parseInt(disconnectTimestamp, 10);
  // Use provided cooldown or default
  const cooldownMs = (cooldownSeconds || DEFAULT_RECONNECT_COOLDOWN) * 1000;
  
  const isInCooldown = now - disconnectTime < cooldownMs;
  if (isInCooldown) {
    const remainingSeconds = Math.ceil((cooldownMs - (now - disconnectTime)) / 1000);
    console.log(`In reconnect cooldown - ${remainingSeconds}s remaining`);
  }
  
  return isInCooldown;
}

/**
 * Check if a connection attempt was made recently
 * @param timeoutSeconds Optional timeout in seconds (defaults to 5 minutes)
 * @returns true if a recent connection attempt was detected
 */
export function wasRecentConnectionAttempt(timeoutSeconds?: number): boolean {
  // First check if user explicitly disconnected - this prevents reconnection attempts
  if (isExplicitlyDisconnected()) {
    console.log('User explicitly disconnected - ignoring recent connection attempt');
    return false;
  }
  
  const timestamp = getConnectionAttemptTimestamp();
  if (!timestamp) return false;
  
  const now = Date.now();
  // Default to 5 minutes if not specified
  const timeoutMs = (timeoutSeconds || 5 * 60) * 1000;
  
  const isRecent = now - timestamp < timeoutMs;
  
  if (isRecent) {
    console.log(`Recent connection attempt detected (${Math.floor((now - timestamp) / 1000)}s ago)`);
  }
  
  return isRecent;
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

  // CRITICAL FIX: Directly update DOM indicators BEFORE page reload
  try {
    console.log('Updating wallet indicators to green (connected) state');
    // Force all wallet indicators to update immediately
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
    
    // Direct update of main indicator by ID to ensure visibility
    const mainIndicator = document.getElementById('wallet-indicator-main');
    if (mainIndicator) {
      mainIndicator.classList.remove('opacity-0');
      mainIndicator.classList.remove('bg-yellow-500');
      mainIndicator.classList.add('bg-green-500');
      (mainIndicator as HTMLElement).style.display = 'block';
      console.log('Successfully updated main wallet indicator to green (connected)');
    }
  } catch (e) {
    console.warn('Error directly updating indicator elements:', e);
  }

  // Dispatch a custom event to notify the UI
  window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
    detail: { connection: 'connected' }
  }));
  
  // Force reload the page to ensure all components recognize the connected state
  // Delay by at least 500ms to ensure UI updates are visible before reload
  setTimeout(() => {
    window.location.reload();
  }, 700);
}