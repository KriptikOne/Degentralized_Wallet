// Script to reset all application state and clear wallet data
console.log("Starting application state reset...");

// Clear wallet-related data
const keysToRemove = [
  // Wallet data
  'doge_wallets',
  'doge_current_wallet',
  'doge_cached_address',
  
  // MetaMask connection data
  'doge_metamask_connected',
  
  // Any other app state that should be cleared
  'doge_settings',
  'doge_transactions',
  'doge_drc20_tokens',
  'doge_dune_tokens',
  'doge_contacts',
  'doge_theme',
  'doge_notifications',
  'doge_exchange_rate',
  'doge_fee_rate'
];

// Remove all keys
keysToRemove.forEach(key => {
  if (localStorage.getItem(key) !== null) {
    console.log(`Removing ${key} from localStorage`);
    localStorage.removeItem(key);
  } else {
    console.log(`Key ${key} not found in localStorage`);
  }
});

// Clear browser session storage too
try {
  sessionStorage.clear();
  console.log("Session storage cleared");
} catch (error) {
  console.error("Error clearing session storage:", error);
}

// Clear any cookies if needed
const clearCookies = () => {
  const cookies = document.cookie.split(";");
  for (let i = 0; i < cookies.length; i++) {
    const cookie = cookies[i];
    const eqPos = cookie.indexOf("=");
    const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
    if (name.startsWith('doge_')) {
      document.cookie = name + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
      console.log(`Removed cookie: ${name}`);
    }
  }
};
clearCookies();

console.log("Application state reset complete. Please refresh the page.");
console.log("To restart the connection with MetaMask, you may need to reconnect manually.");