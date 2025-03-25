/**
 * UNIVERSAL BLACK SCREEN FIX
 * 
 * This script completely resets the application's authentication state,
 * enables demo mode, and ensures the app starts in a clean working state.
 * 
 * Run this script in your browser console when you see a black screen.
 */

(function() {
  console.log("Starting universal black screen fix...");
  
  // 1. Set demo mode flags for all auth mechanisms
  localStorage.setItem('doge_demo_mode', 'true');
  localStorage.setItem('doge_wallet_connection', 'demo');
  localStorage.setItem('doge_logged_in', 'true');
  localStorage.setItem('doge_is_authenticated', 'true');
  localStorage.setItem('doge_demo_login_credentials_ready', 'true');
  
  // 2. Reset all auth verification flags
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  localStorage.removeItem('doge_auth_completed');
  localStorage.removeItem('doge_auth_factor_password');
  localStorage.removeItem('doge_auth_factor_pin');
  
  // 3. Create a minimal security settings that bypasses authentication
  localStorage.setItem('doge_security_settings', JSON.stringify({
    passwordProtection: false,
    pinProtection: false,
    autoLock: false,
    lockTimeout: 0,
    requireOnStartup: false,
    inactivityTimeout: 0
  }));
  
  // 4. Create a demo wallet if none exists
  const wallets = localStorage.getItem('doge_wallets');
  if (!wallets || wallets === '[]' || wallets === 'null') {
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
    console.log("Created demo wallet");
  }
  
  // 5. Set username for test credentials
  localStorage.setItem('doge_username', 'DeezNuts');
  
  // 6. Force a hard reload to clear any cached state
  console.log("Fix applied - reloading page in 1 second...");
  setTimeout(() => {
    window.location.reload(true);
  }, 1000);
})();