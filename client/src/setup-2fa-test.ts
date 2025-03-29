/**
 * Helper functions for setting up and testing 2FA authentication
 * To be used alongside fix-2fa-auth.ts to properly test and debug
 * the two-factor authentication flow
 */

/**
 * Set up a two-factor authentication test
 * This will configure all the necessary localStorage variables
 */
export function setupTwoFactorTest() {
  console.log("🧪 Setting up two-factor authentication test...");
  
  // Clear any existing verification state
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_test_in_progress");
  localStorage.removeItem("doge_test_password_value");
  localStorage.removeItem("doge_test_pin_value");
  localStorage.removeItem("doge_last_password_entry");
  localStorage.removeItem("doge_last_pin_entry");
  
  // Set test mode flags
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  localStorage.setItem("doge_logged_in", "true");
  
  // Set up the test profile with DeezNuts user
  const demoProfile = {
    username: "DeezNuts",
    email: "test@dogewallet.com",
    displayName: "DeezNuts",
    avatarUrl: "/doge-avatar.png"
  };
  localStorage.setItem('doge_user_profile', JSON.stringify(demoProfile));
  
  // Configure security settings
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN", // Test password
    pin: "4269", // Test PIN
    requireOnStartup: true,
    requireForTransactions: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  console.log("✅ Two-factor test setup complete");
  
  // Reload page for clean test
  window.location.reload();
}

/**
 * Log all authentication-related localStorage flags
 * Useful for debugging authentication issues
 */
export function logStorageState() {
  const state = {
    passwordVerified: localStorage.getItem("doge_password_verified") === "true",
    pinVerified: localStorage.getItem("doge_pin_verified") === "true",
    securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
    loggedIn: localStorage.getItem("doge_logged_in") === "true",
    testMode: localStorage.getItem("doge_test_mode") === "true",
    testAuthType: localStorage.getItem("doge_test_auth_type"),
    securitySettings: JSON.parse(localStorage.getItem("doge_security_settings") || "{}")
  };
  
  console.log("🔍 Current authentication state:");
  console.table(state);
  return state;
}

/**
 * Force verify one or both factors without going through the UI
 */
export function forceVerify(type: "password" | "pin" | "both") {
  if (type === "password" || type === "both") {
    localStorage.setItem("doge_password_verified", "true");
  }
  
  if (type === "pin" || type === "both") {
    localStorage.setItem("doge_pin_verified", "true");
  }
  
  if (type === "both") {
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
  }
  
  console.log(`✅ Force verified ${type}`);
  return logStorageState();
}

// Expose to window object for console access
if (typeof window !== 'undefined') {
  (window as any).setupTwoFactorTest = setupTwoFactorTest;
  (window as any).logStorageState = logStorageState;
  (window as any).forceVerify = forceVerify;
}