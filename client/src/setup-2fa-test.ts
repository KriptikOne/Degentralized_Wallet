/**
 * Authentication Test Utilities
 * 
 * This file contains utility functions for setting up different authentication tests
 * Can be called directly from the browser console with:
 * 
 * window.setupTwoFactorTest() - Two-factor authentication (password + PIN)
 * window.setupPinTest() - PIN-only authentication
 * window.setupPasswordTest() - Password-only authentication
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
  
  // IMPORTANT: Also set wallets flag to indicate we have wallets
  // This prevents the landing page from showing
  localStorage.setItem('doge_has_wallets', 'true');
  
  console.log("DEBUG: Two-factor test - Wallet and login flags set");
  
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

/**
 * Setup PIN-only Authentication Test
 * 
 * This utility function sets up the wallet state for PIN-only authentication testing
 * Can be called directly from the browser console with:
 * 
 * window.setupPinTest()
 */
export function setupPinTest() {
  console.log("🔐 Setting up PIN-only authentication test...");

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
    name: "PIN Protected Wallet",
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
  
  // Set only PIN protection
  const testPin = "4269";
  localStorage.setItem('doge_pin', testPin);
  localStorage.setItem('doge_test_pin', testPin);
  
  // IMPORTANT: Set test mode flag to true
  localStorage.setItem('doge_test_mode', 'true');
  
  // Set special flag for PIN-only test mode
  localStorage.setItem('doge_test_auth_type', 'pin');
  
  // Set security settings with only PIN enabled
  localStorage.setItem('doge_security_settings', JSON.stringify({
    passwordProtection: false,
    pinProtection: true,
    password: "",
    pin: "4269", // Store test PIN in settings
    autoLock: true,
    lockTimeout: 15, // minutes
    requireOnStartup: true,
    inactivityTimeout: 15 // minutes
  }));
  
  // Enable only PIN protection for the test
  localStorage.setItem('doge_password_protection_enabled', 'false');
  localStorage.setItem('doge_pin_protection_enabled', 'true');
  
  // CRITICAL: Set logged in state but not authenticated
  // This ensures we go directly to the protection screen instead of login first
  localStorage.setItem('doge_logged_in', 'true');
  
  // IMPORTANT: Also set wallets flag to indicate we have wallets
  // This prevents the landing page from showing
  localStorage.setItem('doge_has_wallets', 'true');
  
  console.log("DEBUG: PIN-only test - Wallet and login flags set");
  
  console.log(`
✅ PIN-only authentication test setup complete!
- Test username: ${testUsername}
- Test PIN: ${testPin}
- Test mode enabled: true
- Test auth type: pin

🔄 Refreshing the page in 1 second...
  `);
  
  // Refresh the page after a brief delay
  setTimeout(() => {
    window.location.reload();
  }, 1000);
}

/**
 * Setup Password-only Authentication Test
 * 
 * This utility function sets up the wallet state for Password-only authentication testing
 * Can be called directly from the browser console with:
 * 
 * window.setupPasswordTest()
 */
export function setupPasswordTest() {
  console.log("🔐 Setting up Password-only authentication test...");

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
    name: "Password Protected Wallet",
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
  
  // Set only password protection
  const testPassword = "DOGECOIN";
  localStorage.setItem('doge_password_hash', btoa(testPassword + "salt123"));
  localStorage.setItem('doge_test_password', testPassword);
  
  // IMPORTANT: Set test mode flag to true
  localStorage.setItem('doge_test_mode', 'true');
  
  // Set special flag for password-only test mode
  localStorage.setItem('doge_test_auth_type', 'password');
  
  // Set security settings with only password enabled
  localStorage.setItem('doge_security_settings', JSON.stringify({
    passwordProtection: true,
    pinProtection: false,
    password: "DOGECOIN", // Store test password in settings
    pin: "",
    autoLock: true,
    lockTimeout: 15, // minutes
    requireOnStartup: true,
    inactivityTimeout: 15 // minutes
  }));
  
  // Enable only password protection for the test
  localStorage.setItem('doge_password_protection_enabled', 'true');
  localStorage.setItem('doge_pin_protection_enabled', 'false');
  
  // CRITICAL: Set logged in state but not authenticated
  // This ensures we go directly to the protection screen instead of login first
  localStorage.setItem('doge_logged_in', 'true');
  
  // IMPORTANT: Also set wallets flag to indicate we have wallets
  // This prevents the landing page from showing
  localStorage.setItem('doge_has_wallets', 'true');
  
  console.log("DEBUG: Password-only test - Wallet and login flags set");
  
  console.log(`
✅ Password-only authentication test setup complete!
- Test username: ${testUsername}
- Test password: ${testPassword}
- Test mode enabled: true
- Test auth type: password

🔄 Refreshing the page in 1 second...
  `);
  
  // Refresh the page after a brief delay
  setTimeout(() => {
    window.location.reload();
  }, 1000);
}

// Make functions available globally
if (typeof window !== 'undefined') {
  (window as any).setupTwoFactorTest = setupTwoFactorTest;
  (window as any).setupPinTest = setupPinTest;
  (window as any).setupPasswordTest = setupPasswordTest;
}