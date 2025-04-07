/**
 * MetaMask Diagnostics Utility
 * 
 * This module provides tools to diagnose MetaMask connection issues
 * and debug the state of wallet connection, particularly for mobile cases.
 */

// Attach diagnostics methods to the window object for debugging
declare global {
  interface Window {
    diagnoseMM: () => Promise<void>;
    resetSnapConnection: () => void;
    forceReconnectMM: () => Promise<void>;
  }
}

/**
 * Run comprehensive diagnostics on MetaMask connection
 * Checks for:
 * - MetaMask installation
 * - Provider availability
 * - Connected accounts
 * - Snap state
 * - Mobile detection
 */
export async function diagnoseMetaMask(): Promise<void> {
  console.group('🔍 MetaMask Diagnostic Report');
  
  // Basic provider check
  console.log('🌐 Environment:', {
    isMobile: /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent),
    isInAppBrowser: navigator.userAgent.includes('wv') || 
                   navigator.userAgent.includes('WebView') ||
                   window.hasOwnProperty('ReactNativeWebView'),
    userAgent: navigator.userAgent
  });
  
  // Check if MetaMask provider exists
  if (typeof window.ethereum === 'undefined') {
    console.log('❌ MetaMask provider not detected');
    console.groupEnd();
    return;
  } else {
    console.log('✅ MetaMask provider detected');
  }
  
  // Check provider state
  console.log('📊 Provider state:', {
    isMetaMask: window.ethereum?.isMetaMask || false,
    isConnected: window.ethereum?.isConnected?.() || false,
    chainId: window.ethereum?.chainId || 'unknown',
    selectedAddress: window.ethereum?.selectedAddress || 'none',
    networkVersion: window.ethereum?.networkVersion || 'unknown'
  });
  
  // Check account connection
  try {
    const accounts = await window.ethereum.request({ method: 'eth_accounts' });
    console.log('👤 Connected accounts:', accounts);
    
    // If accounts exist, test request call
    if (accounts && accounts.length > 0) {
      try {
        const balance = await window.ethereum.request({ 
          method: 'eth_getBalance',
          params: [accounts[0], 'latest']
        });
        console.log('💰 ETH Balance check:', { account: accounts[0], balance });
      } catch (err) {
        console.log('⚠️ ETH Balance check failed:', err);
      }
    }
  } catch (err) {
    console.log('❌ Failed to get accounts:', err);
  }
  
  // Check localStorage for connection related flags
  const connectionFlags = {
    pendingConnection: localStorage.getItem('pending_connection'),
    lastConnection: localStorage.getItem('last_connection_timestamp'),
    connectionError: localStorage.getItem('connection_error'),
    cachedAddress: localStorage.getItem('cached_address'),
    cachedAddressTimestamp: localStorage.getItem('cached_address_timestamp')
  };
  console.log('🏁 Connection flags:', connectionFlags);
  
  // Check snap-related localStorage
  const snapFlags = {
    installedSnaps: localStorage.getItem('installedSnaps'),
    snapConnected: localStorage.getItem('SNAP_CONNECTED'),
    snapConnectionTime: localStorage.getItem('SNAP_CONNECTION_TIME')
  };
  console.log('🧩 Snap flags:', snapFlags);
  
  // Check for visibility detection
  console.log('👁️ Visibility API state:', {
    documentHidden: document.hidden,
    visibilityState: document.visibilityState,
    hasFocus: document.hasFocus()
  });
  
  console.groupEnd();
  
  // Expose the diagnosis function globally for console access
  window.diagnoseMM = diagnoseMetaMask;
}

/**
 * Reset snap connection by clearing local storage flags
 */
export function resetSnapConnection(): void {
  console.log('🧹 Resetting snap connection state');
  
  // Clear all connection related flags
  localStorage.removeItem('SNAP_CONNECTED');
  localStorage.removeItem('SNAP_CONNECTION_TIME');
  localStorage.removeItem('pending_connection');
  localStorage.removeItem('last_connection_timestamp');
  localStorage.removeItem('connection_error');
  
  // Don't clear the cached address as that's useful for reconnection
  
  console.log('✅ Snap connection reset complete');
  
  // Expose reset function globally
  window.resetSnapConnection = resetSnapConnection;
}

/**
 * Force reconnect to MetaMask
 */
export async function forceReconnectMetaMask(): Promise<void> {
  console.log('🔄 Forcing MetaMask reconnection');
  
  // First reset connection flags
  resetSnapConnection();
  
  // Check if provider exists
  if (typeof window.ethereum === 'undefined') {
    console.log('❌ MetaMask provider not detected, cannot reconnect');
    return;
  }
  
  try {
    // Request accounts to trigger connection
    const accounts = await window.ethereum.request({ 
      method: 'eth_requestAccounts'
    });
    
    console.log('✅ Reconnection successful, accounts:', accounts);
    
    // Attempt to reload the page to ensure clean state
    // window.location.reload();
  } catch (err) {
    console.log('❌ Reconnection failed:', err);
  }
  
  // Expose reconnect function globally
  window.forceReconnectMM = forceReconnectMetaMask;
}

// Expose utility functions to window for debugging purposes
if (typeof window !== 'undefined') {
  window.diagnoseMM = diagnoseMetaMask;
  window.resetSnapConnection = resetSnapConnection;
  window.forceReconnectMM = forceReconnectMetaMask;
}