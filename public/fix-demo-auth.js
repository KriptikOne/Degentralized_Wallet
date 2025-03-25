/**
 * Demo Mode Authentication Fix
 * 
 * This script fixes the issue where the app shows a black screen after
 * entering test credentials in demo mode. Run this script in your browser console
 * when you encounter the black screen issue.
 * 
 * Instructions:
 * 1. Once you enter test credentials and see a black screen, press F12 to open browser dev tools
 * 2. Copy and paste this entire script into the Console tab
 * 3. Press Enter to run the script
 * 4. Reload the page after the script completes
 */

(function() {
  console.log("Starting Demo Mode authentication fix...");
  
  // First, check the current state
  const currentState = {
    isLoggedIn: localStorage.getItem('doge_logged_in') === 'true',
    isAuthenticated: localStorage.getItem('doge_is_authenticated') === 'true',
    demoMode: localStorage.getItem('doge_demo_mode') === 'true',
    hasWallets: localStorage.getItem('doge_wallets') !== null,
    hasSecuritySettings: localStorage.getItem('doge_security_settings') !== null,
    username: localStorage.getItem('doge_username') || null
  };
  
  console.log("Current state:", currentState);
  
  // Fix 1: Set all necessary authentication state variables for demo mode
  localStorage.setItem('doge_demo_mode', 'true');
  localStorage.setItem('doge_wallet_connection', 'demo');
  localStorage.setItem('doge_logged_in', 'true');
  localStorage.setItem('doge_is_authenticated', 'true');
  
  // Fix 2: Clear any auth verification flags that might be stuck
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  
  // Fix 3: If security settings exist, modify them to bypass auth in demo mode
  if (currentState.hasSecuritySettings) {
    try {
      const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
      securitySettings.requireOnStartup = false;
      localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
      console.log("Modified security settings to bypass authentication in demo mode");
    } catch (e) {
      console.error("Error modifying security settings:", e);
    }
  }
  
  // Fix 4: Create a demo wallet if none exists
  if (!currentState.hasWallets) {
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
  
  // Fix 5: Set test username if needed
  if (!currentState.username) {
    localStorage.setItem('doge_username', 'DeezNuts');
    console.log("Set username to DeezNuts for test credentials");
  }
  
  console.log("Demo Mode authentication fix applied successfully!");
  console.log("Please reload the page now.");
})();