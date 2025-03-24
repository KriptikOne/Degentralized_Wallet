/**
 * Reset Wallet State
 * 
 * This utility function clears all wallet-related data from local storage
 * Can be called directly from the browser console with:
 * 
 * window.resetWalletState()
 */

export function resetWalletState() {
  console.log("🧹 Starting wallet state reset...");

  // List of all wallet-related keys in localStorage
  const keysToRemove = [
    // Wallet data
    'doge_wallets',
    'wallets',
    'wallet_data', 
    'current_wallet',
    'doge_current_wallet',
    'doge_cached_address',
    'doge_cached_balance',
    'doge_cached_balance_timestamp',
    'doge_last_synced',
    'last_wallet_id',
    
    // Authentication data
    'doge_pin',
    'doge_password',
    'doge_password_hash',
    'doge_users',
    'doge_current_user',
    'doge_logged_in',
    'doge_last_activity',
    'doge_timeout_duration',
    'doge_demo_mode',
    'doge_lock_timeout',
    'doge_backup_timestamp',
    
    // MetaMask connection data
    'doge_metamask_connected',
    'metamask_connected',
    'snap_connected',
    
    // Token data
    'doge_drc20_tokens',
    'doge_dune_tokens',
    'doge_inscriptions', 
    'doge_cached_drc20',
    'doge_cached_dunes',
    'doge_cached_dunes_timestamp',
    'doge_cached_transactions',
    'doge_cached_transactions_timestamp',
    'tokens',
    'token_list',
    'drc20_tokens',
    'dune_tokens',
    'inscriptions',
    
    // App state keys
    'doge_settings',
    'doge_transactions',
    'doge_contacts',
    'doge_theme',
    'doge_notifications',
    'doge_exchange_rate',
    'doge_fee_rate',
    'doge_cursor_settings',
    'doge_profile_settings',
    'transactions',
    'contacts',
    'settings',
    'theme',
    'notifications',
    'exchange_rate',
    'fee_rate',
    
    // Sample data flags
    'shown_sample_data',
    'hide_empty_state',
    'initialized',
    'doge_hide_example_data'
  ];

  // Remove all keys one by one
  let removedCount = 0;
  keysToRemove.forEach(key => {
    if (localStorage.getItem(key) !== null) {
      console.log(`🗑️ Removing ${key} from localStorage`);
      localStorage.removeItem(key);
      removedCount++;
    }
  });

  // Clear session storage
  let sessionItemCount = 0;
  try {
    sessionItemCount = sessionStorage.length;
    sessionStorage.clear();
    console.log(`🗑️ Cleared ${sessionItemCount} items from session storage`);
  } catch (error) {
    console.error("❌ Error clearing session storage:", error);
  }
  
  // Set a flag to indicate that example data should not be shown
  localStorage.setItem('doge_hide_example_data', 'true');
  console.log(`🚫 Set flag to hide example data`);

  // Clear relevant cookies if any
  const clearCookies = () => {
    const cookies = document.cookie.split(";");
    let cookieCount = 0;
    
    // Cookie name prefixes to clear
    const prefixesToClear = ['doge_', 'wallet_', 'token_', 'metamask_', 'snap_'];
    
    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i];
      const eqPos = cookie.indexOf("=");
      const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
      
      // Check if cookie name starts with any of our prefixes
      const shouldClear = prefixesToClear.some(prefix => name.startsWith(prefix));
      
      if (shouldClear) {
        document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
        console.log(`🗑️ Removing cookie: ${name}`);
        cookieCount++;
      }
    }
    
    console.log(`🗑️ Removed ${cookieCount} cookies`);
  };
  clearCookies();

  // Log summary
  console.log(`
✅ Wallet state reset complete!
- ${removedCount} localStorage items removed
- ${sessionItemCount} sessionStorage items cleared
  
🔄 Refreshing the page in 1 second to complete the reset...
  `);

  // Clear any pending token/demo data in memory
  try {
    // Use this opportunity to dispatch a clean state event that components might listen to
    const resetEvent = new CustomEvent('wallet_state_reset', { 
      detail: { timestamp: Date.now() } 
    });
    window.dispatchEvent(resetEvent);
    console.log("🔄 Dispatched wallet_state_reset event");
  } catch (error) {
    console.error("❌ Error dispatching reset event:", error);
  }
  
  return {
    removedItems: removedCount,
    sessionItemsCleared: sessionItemCount,
    forceReload: true
  };
}

// Make function available globally
if (typeof window !== 'undefined') {
  (window as any).resetWalletState = resetWalletState;
}