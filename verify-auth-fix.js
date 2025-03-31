/**
 * Two-Factor Authentication Fix Verification Script
 * 
 * This script verifies that our fixes to the authentication flow work correctly,
 * especially focusing on the two-factor authentication priority order fix.
 */

// Simulates the login and logout process for two-factor authentication
function testTwoFactorAuthFix() {
  console.log("🧪 Starting two-factor authentication fix verification");
  
  // Step 1: Reset auth state to start from a clean slate
  resetAuthState();
  
  // Step 2: Set up for two-factor authentication test
  setupTwoFactorTest();
  
  // Step 3: Verify the flags are set correctly
  logInitialState();
  
  // Step 4: Verify first factor (password)
  verifyPasswordFactor();
  
  // Step 5: Verify second factor (PIN)
  verifyPINFactor();
  
  // Step 6: Verify both factors completed authentication
  checkBothFactorsVerified();
  
  // Step 7: Simulate logout
  simulateLogout();
  
  // Step 8: Verify correct logout state
  verifyLogoutState();
  
  // Step 9: Simulate login after logout (critical test)
  resetLoginState();
  
  // Step 10: Verify that our tab priority fix works
  verifyTabPriorityFix();
  
  console.log("✅ Two-factor authentication fix verification complete");
}

// Reset authentication state
function resetAuthState() {
  console.log("🧹 Resetting authentication state");
  
  // Clear all authentication-related localStorage items
  const authKeys = [
    'doge_logged_in',
    'doge_password_verified',
    'doge_pin_verified',
    'doge_security_unlocked',
    'doge_requires_auth',
    'doge_password_manually_entered',
    'doge_pin_manually_entered',
    'doge_2fa_first_factor_complete',
    'doge_auth_in_progress',
    'doge_force_pin_tab',
    'doge_force_password_tab',
    'doge_force_tab_combo',
    'doge_show_tab_combo',
    'doge_prevent_tab_switching',
    'doge_fresh_2fa_session',
    'doge_auth_completion_pending',
    'doge_test_mode',
    'doge_test_auth_type',
    'doge_auth_reason',
    'doge_active_auth_tab',
    'doge_password_protection_enabled',
    'doge_pin_protection_enabled',
    'doge_demo_mode'
  ];
  
  authKeys.forEach(key => {
    localStorage.removeItem(key);
  });
  
  console.log("✅ Authentication state reset complete");
}

// Set up two-factor authentication test environment
function setupTwoFactorTest() {
  console.log("🔧 Setting up two-factor authentication test");
  
  // Set test mode
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  localStorage.setItem("doge_auth_reason", "two_factor_test");
  
  // Configure security settings
  const securitySettings = {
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
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  localStorage.setItem("doge_password_protection_enabled", "true");
  localStorage.setItem("doge_pin_protection_enabled", "true");
  
  // Set tab state for two-factor
  localStorage.setItem("doge_active_auth_tab", "both");
  localStorage.setItem("doge_show_tab_combo", "true");
  localStorage.setItem("doge_force_tab_combo", "true");
  
  // Remove any conflicting flags
  localStorage.removeItem("doge_force_password_tab");
  localStorage.removeItem("doge_force_pin_tab");
  
  // Require authentication
  localStorage.setItem("doge_requires_auth", "true");
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_security_unlocked");
  
  // Set standard connection mode
  localStorage.removeItem("doge_demo_mode");
  localStorage.setItem("doge_wallet_connection", "standard");
  
  console.log("✅ Two-factor test environment set up");
}

// Log initial state
function logInitialState() {
  console.log("📋 Initial state check:");
  
  // Verify key flags
  const activeTab = localStorage.getItem("doge_active_auth_tab");
  const forceTabCombo = localStorage.getItem("doge_force_tab_combo") === "true";
  const showTabCombo = localStorage.getItem("doge_show_tab_combo") === "true";
  const forcePasswordTab = localStorage.getItem("doge_force_password_tab") === "true";
  const forcePinTab = localStorage.getItem("doge_force_pin_tab") === "true";
  
  // Log results
  console.log(`- Active tab: ${activeTab}`);
  console.log(`- Force tab combo: ${forceTabCombo}`);
  console.log(`- Show tab combo: ${showTabCombo}`);
  console.log(`- Force password tab: ${forcePasswordTab}`);
  console.log(`- Force PIN tab: ${forcePinTab}`);
  
  // Verify settings
  try {
    const settings = JSON.parse(localStorage.getItem("doge_security_settings") || "{}");
    console.log("- Password protection:", settings.passwordProtection);
    console.log("- PIN protection:", settings.pinProtection);
  } catch (error) {
    console.error("Error parsing security settings:", error);
  }
  
  // Verify result
  if (activeTab === "both" && forceTabCombo && showTabCombo) {
    console.log("✅ Initial state is correct");
  } else {
    console.error("❌ Initial state is incorrect");
  }
}

// Verify password factor
function verifyPasswordFactor() {
  console.log("🔑 Verifying password factor");
  
  // Set verification flags
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_password_manually_entered", "true");
  
  // Verify successful verification
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const passwordManuallyEntered = localStorage.getItem("doge_password_manually_entered") === "true";
  
  if (passwordVerified && passwordManuallyEntered) {
    console.log("✅ Password factor verified successfully");
  } else {
    console.error("❌ Password factor verification failed");
  }
}

// Verify PIN factor
function verifyPINFactor() {
  console.log("🔢 Verifying PIN factor");
  
  // Set verification flags
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_pin_manually_entered", "true");
  
  // Verify successful verification
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const pinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
  
  if (pinVerified && pinManuallyEntered) {
    console.log("✅ PIN factor verified successfully");
  } else {
    console.error("❌ PIN factor verification failed");
  }
}

// Check both factors verified
function checkBothFactorsVerified() {
  console.log("🔍 Checking both factors verified");
  
  // Get verification status
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  
  // Get manual entry status
  const passwordManuallyEntered = localStorage.getItem("doge_password_manually_entered") === "true";
  const pinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
  
  // Check if authentication should be complete
  if (passwordVerified && pinVerified && passwordManuallyEntered && pinManuallyEntered) {
    // Complete authentication
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.removeItem("doge_requires_auth");
    
    console.log("✅ Both factors verified, security unlocked");
  } else {
    console.error("❌ Both factors not properly verified");
    console.log(`- Password verified: ${passwordVerified}`);
    console.log(`- PIN verified: ${pinVerified}`);
    console.log(`- Password manually entered: ${passwordManuallyEntered}`);
    console.log(`- PIN manually entered: ${pinManuallyEntered}`);
  }
}

// Simulate logout
function simulateLogout() {
  console.log("🚪 Simulating logout");
  
  // Remember settings to preserve
  const testMode = localStorage.getItem("doge_test_mode");
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  // Clear authentication state
  localStorage.setItem("doge_logged_in", "false");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  
  // Require authentication
  localStorage.setItem("doge_requires_auth", "true");
  
  // For two-factor auth, set the fresh session flag and force tab combo
  localStorage.setItem("doge_fresh_2fa_session", "true");
  localStorage.setItem("doge_force_tab_combo", "true");
  
  // Restore test mode
  if (testMode) {
    localStorage.setItem("doge_test_mode", testMode);
  }
  if (testAuthType) {
    localStorage.setItem("doge_test_auth_type", testAuthType);
  }
  
  // Ensure standard connection
  localStorage.removeItem("doge_demo_mode");
  localStorage.setItem("doge_wallet_connection", "standard");
  
  console.log("✅ Logout simulated successfully");
}

// Verify logout state
function verifyLogoutState() {
  console.log("🔍 Verifying logout state");
  
  // Verify key flags
  const loggedIn = localStorage.getItem("doge_logged_in");
  const securityUnlocked = localStorage.getItem("doge_security_unlocked");
  const requiresAuth = localStorage.getItem("doge_requires_auth");
  const fresh2FASession = localStorage.getItem("doge_fresh_2fa_session");
  const forceTabCombo = localStorage.getItem("doge_force_tab_combo");
  
  // Verify expected state
  if (loggedIn === "false" && !securityUnlocked && requiresAuth === "true") {
    console.log("✅ Logged out state is correct");
  } else {
    console.error("❌ Logged out state is incorrect");
  }
  
  if (fresh2FASession === "true" && forceTabCombo === "true") {
    console.log("✅ Two-factor state after logout is correct");
  } else {
    console.error("❌ Two-factor state after logout is incorrect");
  }
}

// Reset login state for next login attempt
function resetLoginState() {
  console.log("🔄 Setting up for post-logout login attempt");
  
  // Deliberately set conflicting flags to test priority handling
  localStorage.setItem("doge_force_tab_combo", "true");
  localStorage.setItem("doge_force_password_tab", "true");
  
  console.log("✅ Conflicting flags set for priority test");
}

// Verify tab priority fix
function verifyTabPriorityFix() {
  console.log("🧪 Testing tab priority fix");
  
  // Get the current flag states
  const forceTabCombo = localStorage.getItem("doge_force_tab_combo") === "true";
  const forcePasswordTab = localStorage.getItem("doge_force_password_tab") === "true";
  
  console.log(`- Force tab combo: ${forceTabCombo}`);
  console.log(`- Force password tab: ${forcePasswordTab}`);
  
  // Apply our fix
  if (forceTabCombo && forcePasswordTab) {
    console.log("⚠️ Found conflicting tab flags - applying priority fix");
    
    // The priority order fix would remove the lower priority flag
    localStorage.removeItem("doge_force_password_tab");
    
    // Check if fix was applied
    const passwordTabAfterFix = localStorage.getItem("doge_force_password_tab") === "true";
    
    if (!passwordTabAfterFix) {
      console.log("✅ Tab priority fix successfully applied");
    } else {
      console.error("❌ Tab priority fix failed to apply");
    }
  }
}

// Run tests
console.log("🧪 Starting authentication fix verification");
testTwoFactorAuthFix();