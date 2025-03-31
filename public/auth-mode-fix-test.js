/**
 * Authentication Mode Fix Test Script
 * 
 * This script tests whether the authentication mode switching between
 * demo mode, test mode, and live mode works correctly and maintains proper state.
 */

// Log current state of all authentication-related flags
function logAuthState(label = "Current state") {
  console.log(`\n🔍 ${label}`);
  
  // Get relevant flags from localStorage
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
  const authType = localStorage.getItem("doge_test_auth_type");
  const walletConnection = localStorage.getItem("doge_wallet_connection");
  const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  
  // Load security settings if they exist
  let securitySettings = null;
  try {
    const settingsStr = localStorage.getItem("doge_security_settings");
    if (settingsStr) {
      securitySettings = JSON.parse(settingsStr);
    }
  } catch (e) {
    console.error("Error parsing security settings:", e);
  }
  
  // Log all relevant state
  console.log(`✅ Test Mode: ${isTestMode ? "enabled" : "disabled"}`);
  console.log(`✅ Demo Mode: ${isDemoMode ? "enabled" : "disabled"}`);
  console.log(`✅ Auth Type: ${authType || "not set"}`);
  console.log(`✅ Wallet Connection: ${walletConnection || "not set"}`);
  console.log(`✅ Logged In: ${isLoggedIn ? "yes" : "no"}`);
  console.log(`✅ Password Verified: ${passwordVerified ? "yes" : "no"}`);
  console.log(`✅ PIN Verified: ${pinVerified ? "yes" : "no"}`);
  console.log(`✅ Security Unlocked: ${securityUnlocked ? "yes" : "no"}`);
  
  // Log security settings
  if (securitySettings) {
    console.log("✅ Security Settings:", {
      passwordEnabled: !!securitySettings.passwordEnabled || !!securitySettings.passwordProtection,
      pinEnabled: !!securitySettings.pinEnabled || !!securitySettings.pinProtection,
      twoFactorEnabled: !!securitySettings.twoFactorEnabled,
    });
  } else {
    console.log("✅ Security Settings: not set");
  }
}

// Reset authentication state for testing
function resetAuthState() {
  console.log("\n🧹 Resetting authentication state");
  
  // Clear all auth-related flags
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_requires_auth");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_2fa_first_factor_complete");
  localStorage.removeItem("doge_auth_in_progress");
  localStorage.removeItem("doge_force_pin_tab");
  localStorage.removeItem("doge_force_password_tab");
  localStorage.removeItem("doge_force_tab_combo");
  localStorage.removeItem("doge_show_tab_combo");
  localStorage.removeItem("doge_prevent_tab_switching");
  localStorage.removeItem("doge_fresh_2fa_session");
  localStorage.removeItem("doge_auth_completion_pending");
  localStorage.removeItem("doge_test_mode");
  localStorage.removeItem("doge_demo_mode");
  localStorage.removeItem("doge_test_auth_type");
  localStorage.removeItem("doge_wallet_connection");
  
  console.log("✅ Authentication state reset complete");
  
  // Reset security settings to two-factor for testing
  const testSecuritySettings = {
    passwordProtection: true,
    passwordEnabled: true,
    pinProtection: true,
    pinEnabled: true,
    twoFactorEnabled: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(testSecuritySettings));
  console.log("✅ Test security settings applied");
}

// Test the demo mode authentication flow
function testDemoMode() {
  console.log("\n🧪 TEST 1: Demo Mode Authentication Flow");
  
  // Reset state first
  resetAuthState();
  logAuthState("After reset (before demo mode)");
  
  // Set up demo mode
  localStorage.setItem("doge_logged_in", "true");
  localStorage.setItem("doge_demo_mode", "true");
  localStorage.setItem("doge_wallet_connection", "demo");
  
  // Set appropriate auth type based on security settings
  const securitySettingsStr = localStorage.getItem("doge_security_settings");
  try {
    if (securitySettingsStr) {
      const settings = JSON.parse(securitySettingsStr);
      const passwordEnabled = !!settings.passwordEnabled || !!settings.passwordProtection;
      const pinEnabled = !!settings.pinEnabled || !!settings.pinProtection;
      
      if (passwordEnabled && pinEnabled) {
        localStorage.setItem("doge_test_auth_type", "two_factor");
      } else if (passwordEnabled && !pinEnabled) {
        localStorage.setItem("doge_test_auth_type", "password");
      } else if (!passwordEnabled && pinEnabled) {
        localStorage.setItem("doge_test_auth_type", "pin");
      }
    }
  } catch (error) {
    console.error("Error setting demo mode auth type:", error);
  }
  
  // Pre-verify both factors in demo mode
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  
  logAuthState("After enabling demo mode");
  
  // Test logout from demo mode
  localStorage.setItem("doge_logged_in", "false");
  
  // Wait for auth state to update after logout
  setTimeout(() => {
    logAuthState("After logout from demo mode");
    
    // Verify that demo mode and wallet connection were properly reset
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    const walletConnection = localStorage.getItem("doge_wallet_connection");
    
    if (!isDemoMode) {
      console.log("✅ PASS: Demo mode flag properly cleared on logout");
    } else {
      console.log("❌ FAIL: Demo mode flag not cleared on logout");
    }
    
    if (walletConnection === "standard") {
      console.log("✅ PASS: Wallet connection properly set to 'standard' on logout");
    } else {
      console.log("❌ FAIL: Wallet connection not set to 'standard' on logout");
    }
    
    // Continue to test 2
    testLiveMode();
  }, 500);
}

// Test the live mode authentication flow
function testLiveMode() {
  console.log("\n🧪 TEST 2: Live Mode Authentication Flow");
  
  // Reset state first
  resetAuthState();
  logAuthState("After reset (before live mode)");
  
  // Set up live mode with two-factor authentication
  localStorage.setItem("doge_wallet_connection", "standard");
  
  // Let the App.tsx code handle setting the auth type based on security settings
  // For testing, manually set the auth type for two-factor
  localStorage.setItem("doge_test_auth_type", "two_factor");
  
  logAuthState("After setting up live mode");
  
  // Test logging in with live mode
  localStorage.setItem("doge_logged_in", "true");
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  
  logAuthState("After login in live mode");
  
  // Test logout from live mode
  localStorage.setItem("doge_logged_in", "false");
  
  // Wait for auth state to update after logout
  setTimeout(() => {
    logAuthState("After logout from live mode");
    
    // Verify that auth state was properly reset and auth type was preserved
    const authType = localStorage.getItem("doge_test_auth_type");
    const walletConnection = localStorage.getItem("doge_wallet_connection");
    
    if (authType === "two_factor") {
      console.log("✅ PASS: Auth type preserved after logout from live mode");
    } else {
      console.log("❌ FAIL: Auth type not preserved after logout from live mode");
    }
    
    if (walletConnection === "standard") {
      console.log("✅ PASS: Wallet connection properly maintained as 'standard' on logout");
    } else {
      console.log("❌ FAIL: Wallet connection changed from 'standard' on logout");
    }
    
    // Continue to test 3
    testModeSwitching();
  }, 500);
}

// Test switching between modes
function testModeSwitching() {
  console.log("\n🧪 TEST 3: Mode Switching");
  
  // Reset state first
  resetAuthState();
  logAuthState("After reset (before mode switching)");
  
  // Start in demo mode
  localStorage.setItem("doge_logged_in", "true");
  localStorage.setItem("doge_demo_mode", "true");
  localStorage.setItem("doge_wallet_connection", "demo");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  
  logAuthState("After enabling demo mode");
  
  // Logout from demo mode
  localStorage.setItem("doge_logged_in", "false");
  
  // Wait for auth state to update after logout
  setTimeout(() => {
    logAuthState("After logout from demo mode");
    
    // Switch to live mode
    localStorage.setItem("doge_logged_in", "true");
    localStorage.removeItem("doge_demo_mode");
    localStorage.setItem("doge_wallet_connection", "standard");
    
    logAuthState("After switching to live mode");
    
    // Logout from live mode
    localStorage.setItem("doge_logged_in", "false");
    
    // Wait for auth state to update after logout
    setTimeout(() => {
      logAuthState("After logout from live mode");
      
      // Final verification
      const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
      const walletConnection = localStorage.getItem("doge_wallet_connection");
      const authType = localStorage.getItem("doge_test_auth_type");
      
      console.log("\n📊 Final Test Results:");
      
      if (!isDemoMode) {
        console.log("✅ PASS: Demo mode properly cleared through mode switching");
      } else {
        console.log("❌ FAIL: Demo mode not properly cleared");
      }
      
      if (walletConnection === "standard") {
        console.log("✅ PASS: Wallet connection properly maintained as 'standard'");
      } else {
        console.log("❌ FAIL: Wallet connection not properly maintained");
      }
      
      if (authType === "two_factor") {
        console.log("✅ PASS: Auth type preserved through mode switching");
      } else {
        console.log("❌ FAIL: Auth type not preserved through mode switching");
      }
      
      console.log("\n🏁 Authentication mode fix testing complete");
    }, 500);
  }, 500);
}

// Start the test sequence
function runAllTests() {
  console.log("🧪 Starting Authentication Mode Fix Tests");
  logAuthState("Initial state");
  testDemoMode();
  // The other tests are chained from the first test
}

// Run all tests
runAllTests();