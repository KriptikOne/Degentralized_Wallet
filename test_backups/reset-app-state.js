// Reset application state
// This script removes all Degentralized Wallet data from localStorage
// Run this to clear the app state and start fresh

function resetAppState() {
  console.log("Resetting application state...");
  
  // Keys to remove
  const appKeys = [
    'doge_wallets',
    'doge_current_wallet',
    'doge_logged_in',
    'doge_username',
    'doge_password_hash',
    'doge_pin',
    'doge_security_settings',
    'doge_demo_mode',
    'doge_test_mode',
    'doge_wallet_connection',
    'doge_settings',
    'doge_test_password',
    'doge_test_pin',
    'doge_auth_state'
  ];
  
  let removedCount = 0;
  
  appKeys.forEach(key => {
    if (localStorage.getItem(key) !== null) {
      localStorage.removeItem(key);
      removedCount++;
    }
  });
  
  console.log(`Application state has been completely reset. Removed ${removedCount} items.`);
  return true;
}

// Execute the reset
const resetResult = resetAppState();

// Trigger page reload after a short delay
setTimeout(() => {
  window.location.reload();
}, 1000);