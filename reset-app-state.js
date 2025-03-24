// This is a simpler version that will work in Node.js environment
// It resets the application state to simulate a fresh install

const fs = require('fs');

console.log('Resetting application state to initial install...');

// Function to clear local storage data by creating an empty file
function resetLocalStorage() {
  try {
    // Create an empty file that will be used on client-side to reset storage
    const resetScript = `
// Run this in your browser console to reset the app state
function resetAppState() {
  // List of all storage keys used by the application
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
    'doge_security_settings',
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

  // Remove all keys
  console.log('Clearing localStorage...');
  keysToRemove.forEach(key => {
    if (localStorage.getItem(key) !== null) {
      console.log(\`Removing \${key}\`);
      localStorage.removeItem(key);
    }
  });
  
  // Clear session storage
  console.log('Clearing sessionStorage...');
  sessionStorage.clear();
  
  // Clear relevant cookies
  console.log('Clearing cookies...');
  document.cookie.split(';').forEach(cookie => {
    const name = cookie.trim().split('=')[0];
    document.cookie = \`\${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/\`;
  });
  
  console.log('App reset complete! Reloading page...');
  
  // Reload the page
  setTimeout(() => {
    window.location.reload();
  }, 500);
}

// Execute the reset function
resetAppState();
`;

    fs.writeFileSync('public/reset-app.js', resetScript);
    console.log('Created reset script at public/reset-app.js');
    console.log('To reset the app state, load the application and run the script from public/reset-app.js in your browser console');
    
    return true;
  } catch (error) {
    console.error('Error creating reset script:', error);
    return false;
  }
}

resetLocalStorage();

console.log('Reset preparation complete!');
console.log('Now restart the application and use the reset script in the browser to complete the reset.');