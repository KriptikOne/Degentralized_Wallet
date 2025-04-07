/**
 * Shared utility functions for handling connection state
 * This file contains utilities used by both connection-checker.ts and mobile-wallet-connector.ts
 * to avoid circular dependencies
 */
import { WalletSyncManager } from '../lib/wallet-sync-manager';

/**
 * Check if the wallet is currently connected
 * @returns true if connected to MetaMask
 */
export function isConnected(): boolean {
  if (typeof window === 'undefined') return false;
  
  // Check for explicit connection flag
  const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
  
  // Also check connection state
  const connectionState = localStorage.getItem('doge_connection_state');
  const stateConnected = connectionState === 'connected';
  
  // Short circuit if we have a direct connected flag
  if (isExplicitlyConnected && stateConnected) {
    return true;
  }
  
  // Check ethereum object and permissions as a backup
  try {
    return !!(window.ethereum && Object.keys(window.ethereum).length > 0);
  } catch (e) {
    return false;
  }
}

// Connection attempt storage key
const CONNECTION_ATTEMPT_KEY = 'doge_mm_connection_attempt';
const DISCONNECTION_TIMESTAMP_KEY = 'doge_mm_disconnection_timestamp';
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
 */
export function markDisconnection(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DISCONNECTION_TIMESTAMP_KEY, Date.now().toString());
  console.log('Disconnection marked - enforcing reconnection cooldown period');
}

/**
 * Check if we're in the reconnection cooldown period
 * @param cooldownSeconds Optional cooldown period in seconds
 * @returns true if still in cooldown period after recent disconnect
 */
export function isInReconnectCooldown(cooldownSeconds?: number): boolean {
  if (typeof window === 'undefined') return false;
  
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
  const timestamp = getConnectionAttemptTimestamp();
  if (!timestamp) return false;
  
  const now = Date.now();
  // Default to 5 minutes if not specified
  const timeoutMs = (timeoutSeconds || 5 * 60) * 1000;
  
  return now - timestamp < timeoutMs;
}

/**
 * Fetch wallet data directly using ethereum.request
 * This bypasses the normal throttling mechanisms in snapService
 * 
 * @returns Promise resolving to the address if successful
 */
export async function fetchWalletDataDirectly(): Promise<string | null> {
  if (!window.ethereum) {
    console.warn('Cannot fetch wallet data - ethereum object not available');
    return null;
  }
  
  try {
    console.log('Fetching wallet address directly...');
    
    // Try to get the address directly
    const address = await window.ethereum.request({
      method: 'wallet_invokeSnap',
      params: {
        snapId: 'npm:@doggyfi-official/kobosu',
        request: {
          method: 'doge_getAddress',
          params: { addressIndex: 0 }
        }
      }
    });
    
    if (address && typeof address === 'string') {
      console.log(`Direct address fetch successful: ${address.substring(0, 10)}...`);
      
      // Store in localStorage for immediate use
      localStorage.setItem('doge_cached_address', address);
      
      // Now try to get balance with small delay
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
            
            // Dispatch wallet data updated event
            window.dispatchEvent(new CustomEvent('wallet_data_updated', {
              detail: { address, balance }
            }));
          }
        } catch (balanceError) {
          console.warn('Direct balance fetch failed:', balanceError);
        }
      }, 1000);
      
      return address;
    }
  } catch (error) {
    console.warn('Direct wallet data fetch failed:', error);
  }
  
  return null;
}

/**
 * Mark a successful mobile connection
 * This sets the various connection flags consistently
 * 
 * @param message Optional message for debugging
 * @param address Optional wallet address if already fetched
 */
export function notifyMobileConnectionSuccess(message?: string, address?: string) {
  // Set connection flags
  localStorage.setItem('doge_connection_state', 'connected');
  localStorage.setItem('doge_metamask_connected', 'true');
  
  // Set address if provided
  if (address) {
    localStorage.setItem('doge_cached_address', address);
    localStorage.removeItem('doge_using_cached_address');
  }

  console.log(`Mobile connection success - ${message || 'settings flags and dispatching event'}`);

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

  // Dispatch a custom event to notify the UI
  window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
    detail: { connected: true, address }
  }));
  
  // If no address is provided yet, try to fetch it directly
  if (!address) {
    fetchWalletDataDirectly().catch(err => {
      console.warn('Failed to fetch wallet data after connection success:', err);
    });
  }
  
  // Dispatch wallet state update event
  window.dispatchEvent(new CustomEvent('wallet_state_update', { 
    detail: { state: 'connected', address }
  }));
}

/**
 * Test function to trigger a full wallet data sync
 * Can be called from console for debugging using window.testWalletSync()
 * 
 * @param force Optional parameter to force sync regardless of cache/throttle state
 */
export function triggerWalletSync(force: boolean = true): void {
  console.log('🧪 Wallet sync test triggered with force =', force);
  
  // Get singleton instance and trigger sync
  const syncManager = WalletSyncManager.getInstance();
  
  // Make the function available in the global scope for testing
  if (typeof window !== 'undefined') {
    (window as any).testWalletSync = () => {
      console.log('🧪 Manual wallet sync test triggered from console');
      console.log('🔍 Connection state:', isConnected() ? 'Connected' : 'Not connected');
      console.log('🔍 Cached address:', localStorage.getItem('doge_wallet_address') || 'None');
      console.log('🔍 Ethereum available:', typeof window.ethereum !== 'undefined');
      syncManager.syncAllWalletData(true);
    };
    
    (window as any).testCriticalSync = () => {
      console.log('🧪 Manual critical wallet sync test triggered from console');
      console.log('🔍 Connection state:', isConnected() ? 'Connected' : 'Not connected');
      console.log('🔍 Cached address:', localStorage.getItem('doge_wallet_address') || 'None');
      console.log('🔍 Ethereum available:', typeof window.ethereum !== 'undefined');
      syncManager.syncCriticalData();
    };
    
    // Add diagnostic function to check connection status
    (window as any).checkConnectionStatus = () => {
      console.log('=== CONNECTION DIAGNOSTIC INFO ===');
      console.log('🔍 isConnected():', isConnected());
      console.log('🔍 localStorage flag:', localStorage.getItem('doge_metamask_connected'));
      console.log('🔍 Connection state:', localStorage.getItem('doge_connection_state'));
      console.log('🔍 Ethereum available:', typeof window.ethereum !== 'undefined');
      console.log('🔍 Last connection:', localStorage.getItem('doge_last_connection_time'));
      console.log('🔍 Last disconnection:', localStorage.getItem('doge_last_disconnect_time'));
      console.log('🔍 Cached address:', localStorage.getItem('doge_wallet_address'));
      return 'Connection check complete - see console for details';
    };
    
    console.log('✅ Test functions registered: window.testWalletSync(), window.testCriticalSync(), and window.checkConnectionStatus()');
  }
  
  // Execute the actual sync
  syncManager.syncAllWalletData(force);
}