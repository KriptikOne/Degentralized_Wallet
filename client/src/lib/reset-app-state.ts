/**
 * Complete application state reset utility
 * Wipes out all locally stored data to force the app back to its initial state
 */

export function resetAppState(): void {
  // List of all localStorage keys used by the application
  const appKeys = [
    // Authentication 
    'doge_logged_in',
    'doge_security_settings',
    'doge_password_hash',
    'doge_pin_hash',
    'doge_last_login',
    'doge_login_attempts',
    
    // Wallet data
    'doge_wallets',
    'doge_current_wallet',
    'doge_addresses',
    'doge_transactions',
    'doge_contacts',
    'doge_inscriptions',
    'doge_tokens',
    'doge_drc20_tokens',
    'doge_dunes',
    
    // Settings and preferences
    'doge_settings',
    'doge_cursor_style',
    'doge_theme',
    'doge_language',
    'doge_notifications',
    
    // App state
    'doge_demo_mode',
    'doge_test_mode',
    'doge_wallet_connection',
    'doge_backup_status',
    
    // Cache
    'doge_exchange_rate_cache',
    'doge_fee_rate_cache',
    'doge_chain_data_cache',
    
    // Session data
    'redirect_after_login',
    'doge_previous_route'
  ];
  
  // Clear all application keys
  appKeys.forEach(key => {
    try {
      localStorage.removeItem(key);
    } catch (err) {
      console.error(`Failed to remove key ${key}:`, err);
    }
  });
  
  // For additional safety, clear any keys that start with 'doge_'
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('doge_')) {
      try {
        localStorage.removeItem(key);
      } catch (err) {
        console.error(`Failed to remove key ${key}:`, err);
      }
    }
  }
  
  console.log('Application state has been completely reset');
  
  // Force reload the page to ensure a clean state
  window.location.href = '/';
}

/**
 * Checks if a valid backup exists for restoration
 */
export function hasValidBackup(): boolean {
  try {
    const backupExists = localStorage.getItem('doge_backup_status') === 'complete';
    const backupData = localStorage.getItem('doge_wallet_backup');
    
    return backupExists && !!backupData;
  } catch (error) {
    console.error('Error checking backup status:', error);
    return false;
  }
}

/**
 * Returns the timestamp of the last backup if one exists
 */
export function getLastBackupDate(): Date | null {
  try {
    const backupTimestamp = localStorage.getItem('doge_backup_timestamp');
    return backupTimestamp ? new Date(parseInt(backupTimestamp)) : null;
  } catch (error) {
    console.error('Error getting backup timestamp:', error);
    return null;
  }
}