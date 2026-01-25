// Simple reset utility for Degentralized Wallet
// Run with: node simple-reset.js

import * as fs from 'fs';

console.log('Starting Degentralized Wallet reset utility...');

// Create a reset instructions file
const resetInstructions = `
<!DOCTYPE html>
<html>
<head>
  <title>Reset Degentralized Wallet State</title>
  <style>
    body { 
      font-family: Arial, sans-serif; 
      max-width: 800px; 
      margin: 0 auto; 
      padding: 20px;
      line-height: 1.6;
    }
    h1 { color: #333; }
    pre { 
      background: #f4f4f4; 
      padding: 10px; 
      border-radius: 4px; 
      overflow-x: auto;
    }
    .warning { 
      background: #fff3cd; 
      border-left: 4px solid #ffc107; 
      padding: 10px; 
      margin: 20px 0;
    }
    button {
      background: #dc3545;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 16px;
      margin-top: 20px;
    }
    button:hover {
      background: #c82333;
    }
  </style>
</head>
<body>
  <h1>Degentralized Wallet - Reset Application State</h1>
  <div class="warning">
    <strong>Warning:</strong> This will clear all wallet data, authentication information, and settings from your browser.
  </div>
  
  <h2>To reset your application state:</h2>
  <p>Paste the following code in your browser's JavaScript console:</p>
  
  <pre>
// Clear all application data
function resetWalletState() {
  const keysToRemove = [
    // Wallet data
    'doge_wallets', 'wallets', 'wallet_data', 'current_wallet', 'doge_current_wallet',
    'doge_cached_address', 'doge_cached_balance', 'last_wallet_id',
    
    // Authentication data
    'doge_pin', 'doge_password', 'doge_password_hash', 'doge_users',
    'doge_current_user', 'doge_logged_in', 'doge_last_activity',
    'doge_password_verified', 'doge_pin_verified', 'doge_auth_factor_password',
    'doge_auth_factor_pin', 'doge_auth_completed',
    
    // Settings and preferences
    'doge_settings', 'settings', 'doge_theme', 'theme',
    'doge_cursor_settings', 'doge_profile_settings',
    
    // MetaMask/Snap connection
    'doge_metamask_connected', 'metamask_connected', 'snap_connected',
    
    // Tokens and transactions
    'doge_drc20_tokens', 'doge_dune_tokens', 'doge_inscriptions',
    'tokens', 'token_list', 'drc20_tokens', 'dune_tokens', 'inscriptions',
    'doge_transactions', 'transactions', 'doge_cached_transactions',
    
    // Misc app state
    'doge_contacts', 'contacts', 'doge_notifications', 'notifications',
    'doge_exchange_rate', 'exchange_rate', 'doge_fee_rate', 'fee_rate'
  ];

  // Remove all keys
  let count = 0;
  keysToRemove.forEach(key => {
    if (localStorage.getItem(key) !== null) {
      localStorage.removeItem(key);
      count++;
      console.log('Removed: ' + key);
    }
  });
  
  // Clear session storage too
  sessionStorage.clear();
  
  console.log('Reset complete! Removed ' + count + ' items');
  console.log('Please refresh the page to see changes');
  
  // Optional: force a reload
  // window.location.reload(true);
  
  return 'Reset completed successfully. Refresh the page to start fresh.';
}

// Execute the reset
resetWalletState();
  </pre>
  
  <h3>Instructions:</h3>
  <ol>
    <li>Open your browser's developer tools (F12 or right-click and select "Inspect")</li>
    <li>Go to the "Console" tab</li>
    <li>Copy and paste the code above</li>
    <li>Press Enter to execute</li>
    <li>Refresh the page</li>
  </ol>
  
  <p>Or click this button to reset your wallet state (requires JavaScript to be enabled):</p>
  <button onclick="eval(document.querySelector('pre').textContent)">Reset Wallet State</button>
  
  <script>
    // This just adds a confirmation to the button
    document.querySelector('button').addEventListener('click', function(e) {
      if (!confirm('Are you sure you want to reset all wallet data? This cannot be undone.')) {
        e.preventDefault();
        return false;
      }
    });
  </script>
</body>
</html>
`;

// Write the reset instructions to the public folder
fs.writeFileSync('./public/reset-instructions.html', resetInstructions);

console.log('Reset instructions created at: /public/reset-instructions.html');
console.log('Access this file in your browser to reset the wallet state.');
console.log('');
console.log('You can also run the following code directly in your browser console:');
console.log('');
console.log('function resetWalletState() {');
console.log('  // Clear localStorage');
console.log('  localStorage.clear();');
console.log('  // Clear sessionStorage');  
console.log('  sessionStorage.clear();');
console.log('  console.log("Application state reset. Refreshing page...");');
console.log('  // Force page reload');
console.log('  window.location.reload(true);');
console.log('}');
console.log('');
console.log('resetWalletState();');
