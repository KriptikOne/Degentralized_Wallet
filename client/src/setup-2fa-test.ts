/**
 * Setup Two-Factor Authentication Test
 * 
 * This utility function sets up the wallet state for two-factor authentication testing
 * Can be called directly from the browser console with:
 * 
 * window.setupTwoFactorTest()
 */

export function setupTwoFactorTest() {
  console.log("🔐 Setting up two-factor authentication test...");

  // First clear any existing authentication state
  const authFlags = [
    // Authentication state flags
    'doge_security_unlocked',
    'doge_password_verified',
    'doge_pin_verified',
    'doge_test_mode',
    'doge_test_auth_type',
    'doge_logged_in',
    // Security settings
    'doge_password_protection_enabled',
    'doge_pin_protection_enabled',
    'doge_security_settings'
  ];
  
  console.log("🧹 Clearing existing authentication flags");
  
  // Remove all authentication flags first
  authFlags.forEach(key => {
    if (localStorage.getItem(key) !== null) {
      localStorage.removeItem(key);
    }
  });
  
  // Setup demo wallet
  const demoWallet = {
    id: 1,
    name: "Two-Factor Protected Wallet",
    address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
    balance: 14250.75,
    createdAt: new Date().toISOString(),
    isDemo: true
  };
  
  localStorage.setItem('doge_wallets', JSON.stringify([demoWallet]));
  localStorage.setItem('doge_current_wallet', '1');
  
  // Set user profile data
  const testUsername = "DeezNuts";
  localStorage.setItem('doge_username', testUsername);
  
  // Set both password and PIN protection
  const testPassword = "DOGECOIN";
  const testPin = "4269";
  localStorage.setItem('doge_password_hash', btoa(testPassword + "salt123"));
  localStorage.setItem('doge_test_password', testPassword);
  localStorage.setItem('doge_pin', testPin);
  localStorage.setItem('doge_test_pin', testPin);
  
  // IMPORTANT: Set test mode flag to true
  localStorage.setItem('doge_test_mode', 'true');
  
  // Set special flag for two-factor test mode
  localStorage.setItem('doge_test_auth_type', 'two_factor');
  
  // Set security settings with both enabled
  localStorage.setItem('doge_security_settings', JSON.stringify({
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN", // Store test password in settings
    pin: "4269", // Store test PIN in settings
    autoLock: true,
    lockTimeout: 15, // minutes
    requireOnStartup: true,
    inactivityTimeout: 15 // minutes
  }));
  
  // Enable both password and PIN protection for the test
  localStorage.setItem('doge_password_protection_enabled', 'true');
  localStorage.setItem('doge_pin_protection_enabled', 'true');
  
  // CRITICAL: Set logged in state but not authenticated
  // This ensures we go directly to the protection screen instead of login first
  localStorage.setItem('doge_logged_in', 'true');
  
  console.log(`
✅ Two-factor authentication test setup complete!
- Test username: ${testUsername}
- Test password: ${testPassword}
- Test PIN: ${testPin}
- Test mode enabled: true
- Test auth type: two_factor
  
🔄 Refreshing the page in 1 second...
  `);
  
  // Refresh the page after a brief delay
  setTimeout(() => {
    window.location.reload();
  }, 1000);
}

// Make function available globally
if (typeof window !== 'undefined') {
  (window as any).setupTwoFactorTest = setupTwoFactorTest;
}