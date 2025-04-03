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