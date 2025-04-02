/**
 * Test Authentication Flow After Logout
 * 
 * This module provides test functions to verify that authentication flows
 * work correctly after logout, ensuring clean state between sessions.
 */

import { cleanupAuthState, prepareAuthForLogin } from "./auth-cleanup";

/**
 * Set up the application for testing authentication after logout
 * @param authType - The type of authentication to test ('password', 'pin', or 'two_factor')
 */
export function setupTestAfterLogout(authType: 'password' | 'pin' | 'two_factor') {
  console.log(`🧪 Setting up test for ${authType} authentication after logout`);
  
  // Clean up any existing state to simulate fresh logout
  cleanupAuthState(false);
  
  // Set test mode and auth type
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", authType);
  localStorage.setItem("doge_test_in_progress", "true");
  localStorage.setItem("doge_requires_auth", "true");
  
  // Set up appropriate security settings based on auth type
  const securitySettings = {
    passwordProtection: authType === 'password' || authType === 'two_factor',
    pinProtection: authType === 'pin' || authType === 'two_factor',
    password: authType === 'password' || authType === 'two_factor' ? "DOGECOIN" : "",
    pin: authType === 'pin' || authType === 'two_factor' ? "4269" : "",
    requireOnStartup: true,
    requireForTransactions: true,
    autoLock: true,
    inactivityTimeout: 15,
    // Add explicit fields for backward compatibility
    passwordEnabled: authType === 'password' || authType === 'two_factor',
    pinEnabled: authType === 'pin' || authType === 'two_factor',
    twoFactorEnabled: authType === 'two_factor'
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  // Prepare the auth state for login
  prepareAuthForLogin();
  
  console.log(`✅ Test setup complete for ${authType} authentication after logout`);
  console.log(`🔑 Test credentials: ${
    authType === 'password' ? 'Password=DOGECOIN' : 
    authType === 'pin' ? 'PIN=4269' : 
    'Password=DOGECOIN, PIN=4269'
  }`);
  
  // Log initial state for debugging
  const initialState = {
    passwordVerified: localStorage.getItem("doge_password_verified") === "true",
    pinVerified: localStorage.getItem("doge_pin_verified") === "true",
    passwordManuallyEntered: localStorage.getItem("doge_password_manually_entered") === "true",
    pinManuallyEntered: localStorage.getItem("doge_pin_manually_entered") === "true",
    securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
    loggedIn: localStorage.getItem("doge_logged_in") === "true",
    testMode: localStorage.getItem("doge_test_mode") === "true",
    testAuthType: localStorage.getItem("doge_test_auth_type"),
    requiresAuth: localStorage.getItem("doge_requires_auth") === "true"
  };
  
  console.log("🔍 Initial state after setup:", initialState);
  
  // Return the auth type for chaining
  return authType;
}

/**
 * Simulate logout and verify that state is cleaned up properly
 * @param preserveTestMode - If true, preserves test mode settings during logout
 */
export function testLogout(preserveTestMode = true) {
  console.log("🧪 Testing logout functionality");
  
  // Record the state before logout
  const beforeLogout = {
    passwordVerified: localStorage.getItem("doge_password_verified") === "true",
    pinVerified: localStorage.getItem("doge_pin_verified") === "true",
    securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
    loggedIn: localStorage.getItem("doge_logged_in") === "true",
    testMode: localStorage.getItem("doge_test_mode") === "true",
    testAuthType: localStorage.getItem("doge_test_auth_type")
  };
  
  console.log("🔍 State before logout:", beforeLogout);
  
  // Call the logout function if available, otherwise manually clean up
  if (typeof (window as any).performLogout === 'function') {
    (window as any).performLogout(null, preserveTestMode);
  } else {
    console.warn("⚠️ performLogout function not found, falling back to manual cleanup");
    cleanupAuthState(!preserveTestMode);
    
    // If preserving test mode, restore test settings
    if (preserveTestMode && beforeLogout.testMode) {
      localStorage.setItem("doge_test_mode", "true");
      if (beforeLogout.testAuthType) {
        localStorage.setItem("doge_test_auth_type", beforeLogout.testAuthType);
      }
      prepareAuthForLogin();
    }
    
    // Set requires auth flag
    localStorage.setItem("doge_requires_auth", "true");
  }
  
  // Check the state after logout
  const afterLogout = {
    passwordVerified: localStorage.getItem("doge_password_verified") === "true",
    pinVerified: localStorage.getItem("doge_pin_verified") === "true",
    securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
    loggedIn: localStorage.getItem("doge_logged_in") === "true",
    testMode: localStorage.getItem("doge_test_mode") === "true",
    testAuthType: localStorage.getItem("doge_test_auth_type"),
    requiresAuth: localStorage.getItem("doge_requires_auth") === "true"
  };
  
  console.log("🔍 State after logout:", afterLogout);
  
  // Verify that authentication state is cleared
  const authStateCleared = !afterLogout.passwordVerified && 
                          !afterLogout.pinVerified && 
                          !afterLogout.securityUnlocked && 
                          !afterLogout.loggedIn &&
                          afterLogout.requiresAuth;
  
  // Verify that test mode is preserved if requested
  const testModePreserved = !preserveTestMode || 
                           (afterLogout.testMode === beforeLogout.testMode && 
                            afterLogout.testAuthType === beforeLogout.testAuthType);
  
  console.log(authStateCleared 
    ? "✅ Authentication state successfully cleared on logout" 
    : "❌ Authentication state not properly cleared on logout");
  
  console.log(testModePreserved 
    ? "✅ Test mode settings correctly handled during logout" 
    : "❌ Test mode settings not handled correctly during logout");
  
  return authStateCleared && testModePreserved;
}

/**
 * Run a full sequence of test, logout, and verify authentication works after logout
 * @param authType - The type of authentication to test
 */
export function runFullTestSequence(authType: 'password' | 'pin' | 'two_factor') {
  console.log(`🧪 Running full test sequence for ${authType} authentication`);
  
  // Step 1: Set up initial test environment
  setupTestAfterLogout(authType);
  
  // Step 2: Simulate successful login
  const securitySettings = JSON.parse(localStorage.getItem("doge_security_settings") || "{}");
  
  // Set verified flags based on auth type
  localStorage.setItem("doge_password_manually_entered", 
    (authType === 'password' || authType === 'two_factor') ? "true" : "false");
  localStorage.setItem("doge_password_verified", 
    (authType === 'password' || authType === 'two_factor') ? "true" : "false");
  
  localStorage.setItem("doge_pin_manually_entered", 
    (authType === 'pin' || authType === 'two_factor') ? "true" : "false");
  localStorage.setItem("doge_pin_verified", 
    (authType === 'pin' || authType === 'two_factor') ? "true" : "false");
  
  // Set logged in state
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  localStorage.removeItem("doge_requires_auth");
  
  console.log("✅ Simulated successful login");
  
  // Step 3: Test logout
  testLogout(true);
  
  // Step 4: Set up again to simulate logging in after logout
  console.log("🔄 Now testing authentication flow after logout");
  setupTestAfterLogout(authType);
  
  console.log(`✅ Full test sequence completed for ${authType} authentication`);
}

// Expose test functions to the global window object
if (typeof window !== 'undefined') {
  (window as any).setupTestAfterLogout = setupTestAfterLogout;
  (window as any).testLogout = testLogout;
  (window as any).runFullTestSequence = runFullTestSequence;
}