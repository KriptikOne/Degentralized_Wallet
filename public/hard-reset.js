/**
 * DogeWallet HARD RESET Script
 * 
 * This script completely resets the application to a clean state
 * and then configures it for a fresh demo mode startup.
 * 
 * WARNING: This will erase all app data and settings!
 */

(function() {
  console.log("STARTING HARD RESET...");
  
  // Step 1: Get all localStorage keys for this application
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('doge_') || key.includes('wallet') || key.includes('auth')) {
      keys.push(key);
    }
  }
  
  console.log(`Found ${keys.length} application keys:`, keys);
  
  // Step 2: Delete all existing application data
  keys.forEach(key => {
    localStorage.removeItem(key);
    console.log(`Removed: ${key}`);
  });
  
  console.log("Cleared all application state");
  
  // Step 3: Set up clean demo mode
  localStorage.setItem('doge_demo_mode', 'true');
  localStorage.setItem('doge_wallet_connection', 'demo');
  localStorage.setItem('doge_logged_in', 'true');
  localStorage.setItem('doge_is_authenticated', 'true');
  
  // Create a demo wallet
  const demoWallet = {
    id: 1,
    name: "Demo Wallet",
    address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
    balance: 14250.75,
    createdAt: new Date().toISOString(),
    isDemo: true
  };
  
  localStorage.setItem('doge_wallets', JSON.stringify([demoWallet]));
  localStorage.setItem('doge_current_wallet', '1');
  localStorage.setItem('doge_username', 'DeezNuts');
  
  console.log("Set up fresh demo wallet");
  
  // Remove any auth requirements
  localStorage.setItem('doge_security_settings', JSON.stringify({
    passwordProtection: false,
    pinProtection: false,
    autoLock: false,
    lockTimeout: 0,
    requireOnStartup: false,
    inactivityTimeout: 0
  }));
  
  console.log("HARD RESET COMPLETE");
  console.log("Please reload the page to see changes.");
})();