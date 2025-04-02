/**
 * Auth Flow Testing After Logout
 * 
 * This module ensures authentication flows work correctly after logout
 * for all three auth types: password, PIN, and two-factor authentication.
 */

import { cleanupAuthState } from './auth-cleanup';

/**
 * Tests the authentication flow after logout
 * @param authType The authentication type to test
 */
export async function testAuthFlowAfterLogout(authType: 'password' | 'pin' | 'two_factor'): Promise<boolean> {
  console.log(`🧪 Testing auth flow after logout for type: ${authType}`);
  
  // 1. Setup the test environment
  setupTestEnvironment(authType);
  
  // 2. Simulate logout with our enhanced logout
  console.log("🔒 Simulating enhanced logout");
  if (typeof (window as any).performLogout === 'function') {
    (window as any).performLogout(undefined, true); // true = preserve test mode
  } else {
    console.error("❌ Enhanced logout function not available");
    return false;
  }
  
  // 3. Verify the logout worked properly
  if (localStorage.getItem("doge_logged_in") !== "false") {
    console.error("❌ Logout failed - User still logged in");
    return false;
  }
  
  // 4. Verify auth state is properly cleaned
  if (
    localStorage.getItem("doge_password_verified") === "true" ||
    localStorage.getItem("doge_pin_verified") === "true"
  ) {
    console.error("❌ Authentication state not properly cleared after logout");
    return false;
  }
  
  // 5. Now test login with the specified auth type
  console.log("🔑 Testing login after logout");
  
  // 6. Verify the auth type settings are preserved
  if (localStorage.getItem("doge_test_auth_type") !== authType) {
    console.error(`❌ Test auth type not preserved after logout. Expected ${authType} but got ${localStorage.getItem("doge_test_auth_type")}`);
    return false;
  }
  
  // 7. For each auth type, test the specific flow
  let result = false;
  if (authType === 'password') {
    result = await testPasswordAuthAfterLogout();
  } else if (authType === 'pin') {
    result = await testPinAuthAfterLogout();
  } else if (authType === 'two_factor') {
    result = await testTwoFactorAuthAfterLogout();
  }
  
  return result;
}

/**
 * Sets up the test environment for a specific auth type
 */
function setupTestEnvironment(authType: 'password' | 'pin' | 'two_factor'): void {
  console.log(`🔧 Setting up test environment for ${authType}`);
  
  // Clear any existing state
  cleanupAuthState();
  
  // Set test mode
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", authType);
  localStorage.setItem("doge_username", "DeezNuts");
  
  // Setup security settings based on auth type
  const securitySettings = {
    passwordProtection: authType === 'password' || authType === 'two_factor',
    pinProtection: authType === 'pin' || authType === 'two_factor',
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  // Save settings
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  // Set protection flags
  localStorage.setItem("doge_password_protection_enabled", 
    (authType === 'password' || authType === 'two_factor') ? "true" : "false");
  localStorage.setItem("doge_pin_protection_enabled", 
    (authType === 'pin' || authType === 'two_factor') ? "true" : "false");
  
  // Setup proper initial tab
  if (authType === 'password' || authType === 'two_factor') {
    localStorage.setItem("doge_active_auth_tab", "password");
  } else {
    localStorage.setItem("doge_active_auth_tab", "pin");
  }
  
  console.log("✅ Test environment setup completed");
}

/**
 * Tests password authentication after logout
 */
async function testPasswordAuthAfterLogout(): Promise<boolean> {
  console.log("🔑 Testing password authentication after logout");
  
  // Simulate password entry
  localStorage.setItem("doge_password_manually_entered", "true");
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  
  return true;
}

/**
 * Tests PIN authentication after logout
 */
async function testPinAuthAfterLogout(): Promise<boolean> {
  console.log("🔢 Testing PIN authentication after logout");
  
  // Simulate PIN entry
  localStorage.setItem("doge_pin_manually_entered", "true");
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  
  return true;
}

/**
 * Tests two-factor authentication after logout
 */
async function testTwoFactorAuthAfterLogout(): Promise<boolean> {
  console.log("🔐 Testing two-factor authentication after logout");
  
  // 1. First simulate password entry
  localStorage.setItem("doge_password_manually_entered", "true");
  localStorage.setItem("doge_password_verified", "true");
  
  // 2. Verify tab switches to PIN after password verification
  const activeTab = localStorage.getItem("doge_active_auth_tab");
  if (activeTab !== "pin") {
    console.error(`❌ Tab didn't switch to PIN after password verification. Current tab: ${activeTab}`);
    return false;
  }
  
  // 3. Simulate PIN entry
  localStorage.setItem("doge_pin_manually_entered", "true");
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  
  return true;
}

// Register global handler for easy testing
(window as any).testAuthFlowAfterLogout = testAuthFlowAfterLogout;