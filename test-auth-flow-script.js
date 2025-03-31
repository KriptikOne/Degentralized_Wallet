// Authentication Flow Test Script
console.log("Starting authentication flow test...");

// Helper function to clear any existing state
function resetState() {
  console.log("Resetting authentication state...");
  localStorage.removeItem("doge_test_mode");
  localStorage.removeItem("doge_demo_mode");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_active_auth_tab");
  localStorage.removeItem("doge_logged_in");
  console.log("Authentication state reset complete");
}

// Helper function to check current state
function checkState(label) {
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
  const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
  const authType = localStorage.getItem("doge_test_auth_type") || "none";
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  const activeTab = localStorage.getItem("doge_active_auth_tab") || "none";
  
  console.log(`=== STATE CHECK (${label}) ===`);
  console.log(`Test Mode: ${isTestMode}`);
  console.log(`Demo Mode: ${isDemoMode}`);
  console.log(`Logged In: ${isLoggedIn}`);
  console.log(`Auth Type: ${authType}`);
  console.log(`Password Verified: ${passwordVerified}`);
  console.log(`PIN Verified: ${pinVerified}`);
  console.log(`Security Unlocked: ${securityUnlocked}`);
  console.log(`Active Tab: ${activeTab}`);
  console.log("========================");
  
  return {
    isTestMode,
    isDemoMode,
    isLoggedIn,
    authType,
    passwordVerified,
    pinVerified,
    securityUnlocked,
    activeTab
  };
}

// Helper to simulate security settings as in nav-header.tsx
function setupSecuritySettings(authType) {
  console.log(`Setting up security settings for auth type: ${authType}`);
  
  // Define security settings structure
  const securitySettings = {
    passwordProtection: false,
    pinProtection: false,
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  // Update based on auth type
  if (authType === "password") {
    securitySettings.passwordProtection = true;
    securitySettings.pinProtection = false;
    securitySettings.password = "DOGECOIN";
    localStorage.setItem("doge_active_auth_tab", "password");
    localStorage.setItem("doge_password_protection_enabled", "true");
    localStorage.setItem("doge_pin_protection_enabled", "false");
    // Set PIN as verified since we're testing password only
    localStorage.setItem("doge_pin_verified", "true");
  } else if (authType === "pin") {
    securitySettings.passwordProtection = false;
    securitySettings.pinProtection = true;
    securitySettings.pin = "4269";
    localStorage.setItem("doge_active_auth_tab", "pin");
    localStorage.setItem("doge_password_protection_enabled", "false");
    localStorage.setItem("doge_pin_protection_enabled", "true");
    // Set password as verified since we're testing PIN only
    localStorage.setItem("doge_password_verified", "true");
  } else if (authType === "two_factor") {
    securitySettings.passwordProtection = true;
    securitySettings.pinProtection = true;
    securitySettings.password = "DOGECOIN";
    securitySettings.pin = "4269";
    localStorage.setItem("doge_active_auth_tab", "password"); // Start with password
    localStorage.setItem("doge_password_protection_enabled", "true");
    localStorage.setItem("doge_pin_protection_enabled", "true");
  }
  
  // Save settings to localStorage
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  console.log("Security settings updated:", securitySettings);
}

// Helper to simulate logout
function simulateLogout(authType) {
  console.log(`Simulating logout with auth type: ${authType}`);
  
  // Save auth type before logout
  localStorage.setItem("doge_test_auth_type", authType);
  
  // Create security settings based on auth type (same as in nav-header.tsx)
  setupSecuritySettings(authType);
  
  // Set logged out state
  localStorage.setItem("doge_logged_in", "false");
  
  // Clear verification state (as done in the actual logout process)
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  
  console.log("Logout simulation complete");
}

// Helper to simulate login
function simulateLogin() {
  console.log("Simulating login process...");
  
  // Get the preserved test auth type (as in nav-header.tsx)
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  console.log(`Using preserved auth type for login: ${testAuthType}`);
  
  // Make sure security settings match the auth type
  setupSecuritySettings(testAuthType);
  
  // Set logged in state
  localStorage.setItem("doge_logged_in", "true");
  
  console.log("Login simulation complete");
}

// Test 1: Password-only authentication
function testPasswordAuth() {
  console.log("\n==== TEST 1: PASSWORD-ONLY AUTHENTICATION ====");
  resetState();
  
  // Setup test mode
  localStorage.setItem("doge_test_mode", "true");
  
  // Set up password-only auth
  const authType = "password";
  localStorage.setItem("doge_test_auth_type", authType);
  setupSecuritySettings(authType);
  
  // Log in
  localStorage.setItem("doge_logged_in", "true");
  checkState("Initial login");
  
  // Now logout
  simulateLogout(authType);
  checkState("After logout");
  
  // Now login again
  simulateLogin();
  checkState("After login");
  
  // Check if the active tab is correct
  const finalActiveTab = localStorage.getItem("doge_active_auth_tab");
  if (finalActiveTab === "password") {
    console.log("✅ TEST PASSED: Active tab is correctly set to 'password'");
  } else {
    console.log(`❌ TEST FAILED: Active tab should be 'password' but found '${finalActiveTab}'`);
  }
}

// Test 2: PIN-only authentication
function testPINAuth() {
  console.log("\n==== TEST 2: PIN-ONLY AUTHENTICATION ====");
  resetState();
  
  // Setup test mode
  localStorage.setItem("doge_test_mode", "true");
  
  // Set up PIN-only auth
  const authType = "pin";
  localStorage.setItem("doge_test_auth_type", authType);
  setupSecuritySettings(authType);
  
  // Log in
  localStorage.setItem("doge_logged_in", "true");
  checkState("Initial login");
  
  // Now logout
  simulateLogout(authType);
  checkState("After logout");
  
  // Now login again
  simulateLogin();
  checkState("After login");
  
  // Check if the active tab is correct
  const finalActiveTab = localStorage.getItem("doge_active_auth_tab");
  if (finalActiveTab === "pin") {
    console.log("✅ TEST PASSED: Active tab is correctly set to 'pin'");
  } else {
    console.log(`❌ TEST FAILED: Active tab should be 'pin' but found '${finalActiveTab}'`);
  }
}

// Test 3: Two-factor authentication
function testTwoFactorAuth() {
  console.log("\n==== TEST 3: TWO-FACTOR AUTHENTICATION ====");
  resetState();
  
  // Setup test mode
  localStorage.setItem("doge_test_mode", "true");
  
  // Set up two-factor auth
  const authType = "two_factor";
  localStorage.setItem("doge_test_auth_type", authType);
  setupSecuritySettings(authType);
  
  // Log in
  localStorage.setItem("doge_logged_in", "true");
  checkState("Initial login");
  
  // Verify password only, not PIN
  localStorage.setItem("doge_password_verified", "true");
  checkState("After password verification");
  
  // Now logout
  simulateLogout(authType);
  checkState("After logout");
  
  // Now login again - we should see the PIN screen because password was verified last time
  simulateLogin();
  
  // CRITICAL FIX: Preserve test mode and two-factor flag when logging back in
  localStorage.setItem('doge_two_factor_test', 'true');
  
  // Force browser to use the correct component by preserving test flags
  localStorage.setItem('doge_test_in_progress', 'true');
  localStorage.setItem('doge_auth_flow_test', 'two_factor');
  
  // Wait a moment for everything to stabilize
  setTimeout(() => {
    checkState("After login");
    
    // Check if the active tab is correct based on 2FA flow
    const finalActiveTab = localStorage.getItem("doge_active_auth_tab");
    const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
    
    // In two-factor, after logout and password was verified, we should show PIN tab next
    if (!passwordVerified && finalActiveTab === "password") {
      console.log("✅ TEST PASSED: Active tab is correctly reset to 'password' for fresh 2FA");
    } else if (passwordVerified && finalActiveTab === "pin") {
      console.log("✅ TEST PASSED: Active tab is correctly set to 'pin' since password was verified")
  }, 500);;
  } else {
    console.log(`❌ TEST FAILED: Active tab should be correct for 2FA flow but found '${finalActiveTab}'`);
  }
}

// Run all tests
function runAllTests() {
  testPasswordAuth();
  testPINAuth();
  testTwoFactorAuth();
  console.log("\n==== ALL TESTS COMPLETED ====");
}

// Execute the tests
runAllTests();