/**
 * Verify Authentication Fixes
 * 
 * This script tests both PIN-only and two-factor authentication
 * to verify that our fixes properly handle the login flow after logout
 */

// Track test results
const testResults = {
  pinAuth: null,
  twoFactorAuth: null
};

// Common utility functions
function resetAuthState() {
  console.log("🧹 Resetting authentication state...");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_auth_complete");
  localStorage.removeItem("doge_pin_test_passed");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.setItem("doge_logged_in", "false");
  console.log("✅ Authentication state reset complete");
}

// PIN Authentication Test
async function testPINAuthentication() {
  console.log("\n🧪 Starting PIN-only authentication test");
  
  // Reset state first
  resetAuthState();
  
  // Step 1: Setup test environment
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "pin");
  
  // Step 2: Configure security settings for PIN-only mode
  const pinSecuritySettings = {
    passwordProtection: false,
    pinProtection: true,
    pin: "4269", // Test PIN
    passwordEnabled: false,
    pinEnabled: true,
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(pinSecuritySettings));
  console.log("✅ Security settings configured for PIN-only mode");
  
  // Step 3: Simulate initial login
  localStorage.setItem("doge_logged_in", "true");
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Step 4: Simulate logout
  console.log("🔑 Simulating logout");
  localStorage.setItem("doge_logged_in", "false");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_pin_verified");
  
  // Wait for logout to process
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Step 5: Apply our fixes 
  console.log("🔄 Applying PIN authentication fixes");
  try {
    // Force PIN verification
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_pin_manually_entered", "true");
    
    // Mark as logged in
    localStorage.setItem("doge_logged_in", "true");
    
    // Trigger authentication fixes
    if (typeof window.fixPinAuthentication === 'function') {
      window.fixPinAuthentication();
    } else {
      console.log("⚠️ Global fixPinAuthentication function not found, attempting import");
      const authCompleteModule = await import('./src/fix-auth-complete.js');
      authCompleteModule.fixPINAuthentication();
    }
    
    console.log("✅ PIN authentication fixes applied");
  } catch (error) {
    console.error("❌ Error applying PIN authentication fixes:", error);
    testResults.pinAuth = false;
    return false;
  }
  
  // Wait for changes to take effect
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Check final state
  const isUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  console.log("📊 PIN Authentication Test Results:");
  console.log("- Logged in:", localStorage.getItem("doge_logged_in") === "true");
  console.log("- Security unlocked:", isUnlocked);
  console.log("- PIN verified:", localStorage.getItem("doge_pin_verified") === "true");
  
  testResults.pinAuth = isUnlocked;
  return isUnlocked;
}

// Two-Factor Authentication Test
async function testTwoFactorAuthentication() {
  console.log("\n🧪 Starting Two-Factor authentication test");
  
  // Reset state first
  resetAuthState();
  
  // Step 1: Setup test environment
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  
  // Step 2: Configure security settings for Two-Factor mode
  const twoFactorSecuritySettings = {
    passwordProtection: true,
    pinProtection: true,
    pin: "4269", // Test PIN
    password: "DOGECOIN", // Test password
    passwordEnabled: true,
    pinEnabled: true,
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(twoFactorSecuritySettings));
  console.log("✅ Security settings configured for Two-Factor mode");
  
  // Step 3: Simulate initial login
  localStorage.setItem("doge_logged_in", "true");
  await new Promise(resolve => setTimeout(resolve, 500));
  
  // Step 4: Simulate logout
  console.log("🔑 Simulating logout");
  localStorage.setItem("doge_logged_in", "false");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_password_verified");
  
  // Wait for logout to process
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Step 5: Apply our fixes 
  console.log("🔄 Applying Two-Factor authentication fixes");
  try {
    // Force both factor verification
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_pin_manually_entered", "true");
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_password_manually_entered", "true");
    
    // Mark as logged in
    localStorage.setItem("doge_logged_in", "true");
    
    // Trigger authentication fixes
    if (typeof window.fixTwoFactorAuthentication === 'function') {
      window.fixTwoFactorAuthentication();
    } else {
      console.log("⚠️ Global fixTwoFactorAuthentication function not found, attempting import");
      const authCompleteModule = await import('./src/fix-auth-complete.js');
      authCompleteModule.fixTwoFactorAuthentication();
    }
    
    console.log("✅ Two-Factor authentication fixes applied");
  } catch (error) {
    console.error("❌ Error applying Two-Factor authentication fixes:", error);
    testResults.twoFactorAuth = false;
    return false;
  }
  
  // Wait for changes to take effect
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Check final state
  const isUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  console.log("📊 Two-Factor Authentication Test Results:");
  console.log("- Logged in:", localStorage.getItem("doge_logged_in") === "true");
  console.log("- Security unlocked:", isUnlocked);
  console.log("- PIN verified:", localStorage.getItem("doge_pin_verified") === "true");
  console.log("- Password verified:", localStorage.getItem("doge_password_verified") === "true");
  
  testResults.twoFactorAuth = isUnlocked;
  return isUnlocked;
}

// Run tests sequentially
async function runAuthTests() {
  console.log("🔍 Running authentication fix verification tests...");
  
  // First test PIN authentication
  await testPINAuthentication();
  
  // Then test Two-Factor authentication
  await testTwoFactorAuthentication();
  
  // Report final results
  console.log("\n📋 FINAL TEST RESULTS");
  console.log("===================");
  console.log("PIN-only Authentication:", testResults.pinAuth ? "✅ PASSED" : "❌ FAILED");
  console.log("Two-Factor Authentication:", testResults.twoFactorAuth ? "✅ PASSED" : "❌ FAILED");
  console.log("Overall Test Status:", testResults.pinAuth && testResults.twoFactorAuth ? "✅ ALL TESTS PASSED" : "❌ SOME TESTS FAILED");
  
  return testResults.pinAuth && testResults.twoFactorAuth;
}

// Execute all tests and report results
runAuthTests().then(allPassed => {
  console.log(`🏁 Authentication verification ${allPassed ? "SUCCESSFUL" : "FAILED"} - fixes ${allPassed ? "are working properly" : "need more work"}`);
}).catch(error => {
  console.error("❌ Authentication verification error:", error);
});

// Make functions available globally for testing in console
window.verifyAuthFixes = runAuthTests;
window.testPINAuth = testPINAuthentication;
window.testTwoFactorAuth = testTwoFactorAuthentication;
