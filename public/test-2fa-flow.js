/**
 * Test script for verifying the two-factor auth flow
 * This will be automatically loaded in the browser and will run tests
 * on the authentication functionality
 */

// Create a test function to log all auth verification flags
function logAllFlags() {
  const flags = {
    passwordVerified: localStorage.getItem("doge_password_verified") === "true",
    pinVerified: localStorage.getItem("doge_pin_verified") === "true",
    securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
    loggedIn: localStorage.getItem("doge_logged_in") === "true",
    testMode: localStorage.getItem("doge_test_mode") === "true",
    testAuthType: localStorage.getItem("doge_test_auth_type"),
  };
  
  console.table(flags);
  return flags;
}

// Test full authentication flow
async function test2FAFlow() {
  // Clear any existing auth state
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  
  // Set up test environment
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  localStorage.setItem("doge_logged_in", "true");
  
  // Set test security settings
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  console.log("🔍 Initial state (no auth flags):");
  logAllFlags();
  
  // Simulate password verification
  console.log("✓ Verifying password...");
  localStorage.setItem("doge_password_verified", "true");
  
  console.log("🔍 After password verification:");
  logAllFlags();
  
  // Simulate PIN verification
  console.log("✓ Verifying PIN...");
  localStorage.setItem("doge_pin_verified", "true");
  
  console.log("🔍 After PIN verification:");
  const flags = logAllFlags();
  
  // Check if auto-unlock is working correctly
  if (flags.passwordVerified && flags.pinVerified) {
    console.log("✅ Both factors verified successfully");
    
    // Reload the page to test if the auth state persists and auto-unlocks
    console.log("🔄 Reloading page to test persistence...");
    
    // Set a flag to check after reload
    sessionStorage.setItem("test_2fa_reload", "true");
    
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  } else {
    console.error("❌ Failed to verify both factors");
  }
}

// After reload, check if we were in a test
function checkAfterReload() {
  if (sessionStorage.getItem("test_2fa_reload") === "true") {
    console.log("🔍 State after reload:");
    const flags = logAllFlags();
    
    // Clean up test flag
    sessionStorage.removeItem("test_2fa_reload");
    
    // Check if auth state persisted correctly
    if (flags.passwordVerified && flags.pinVerified) {
      console.log("✅ Auth state persisted correctly after reload");
      
      // Check if security_unlocked was set automatically
      if (flags.securityUnlocked) {
        console.log("✅ Security unlocked flag was set automatically - FIXED!");
      } else {
        console.error("❌ Security unlocked flag not set - still an issue");
      }
    } else {
      console.error("❌ Auth state did not persist correctly after reload");
    }
  }
}

// Expose to window for manual testing
window.test2FAFlow = test2FAFlow;
window.logAllFlags = logAllFlags;

// Check if we're after a reload test
checkAfterReload();

// Log a message that the test script is loaded
console.log("🧪 Two-factor authentication test script loaded");
console.log("Run window.test2FAFlow() to test the complete 2FA flow");
console.log("Run window.logAllFlags() to check current authentication state");