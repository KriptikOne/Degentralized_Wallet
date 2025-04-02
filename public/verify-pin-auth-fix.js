/**
 * PIN Authentication Fix Verification
 * 
 * This script provides utilities to verify that the PIN authentication fixes are working properly.
 * It includes functions to test the PIN authentication flow and check the state of relevant localStorage items.
 */

(function() {
  console.log("🧪 Loading PIN authentication fix verification utilities...");
  
  // Log the current authentication state
  function logAuthState() {
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    const isSecurityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
    const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
    const isPinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    const activeAuthTab = localStorage.getItem("doge_active_auth_tab");
    
    console.log("=============== AUTH STATE ===============");
    console.log(`Logged In: ${isLoggedIn}`);
    console.log(`Security Unlocked: ${isSecurityUnlocked}`);
    console.log(`PIN Verified: ${isPinVerified}`);
    console.log(`PIN Manually Entered: ${isPinManuallyEntered}`);
    console.log(`Test Auth Type: ${testAuthType}`);
    console.log(`Active Auth Tab: ${activeAuthTab}`);
    console.log("=========================================");
    
    return {
      isLoggedIn,
      isSecurityUnlocked,
      isPinVerified,
      isPinManuallyEntered,
      testAuthType,
      activeAuthTab
    };
  }
  
  // Simulate a logout and clear PIN states
  function simulateLogout() {
    console.log("🔄 Simulating logout...");
    
    // Standard logout operations
    localStorage.setItem("doge_logged_in", "false");
    localStorage.setItem("doge_security_unlocked", "false");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_password_verified");
    
    // Additional PIN cleanup
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_last_pin_entry");
    
    console.log("✅ Logout simulation complete");
    
    // Log the updated state
    return logAuthState();
  }
  
  // Simulate a successful PIN authentication
  function simulatePINAuth() {
    console.log("🔄 Simulating PIN authentication...");
    
    // Update authentication flags
    localStorage.setItem("doge_pin_manually_entered", "true");
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    console.log("✅ PIN authentication simulation complete");
    
    // Log the updated state
    return logAuthState();
  }
  
  // Reset to a clean slate for PIN tests
  function resetPINTestState() {
    console.log("🔄 Resetting PIN test state...");
    
    // Clear all authentication flags
    localStorage.setItem("doge_logged_in", "false");
    localStorage.setItem("doge_security_unlocked", "false");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_last_pin_entry");
    
    // Ensure we're in PIN test mode
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "pin");
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    // Set up PIN security settings
    const securitySettings = {
      passwordProtection: false,
      pinProtection: true,
      pin: "4269",
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    localStorage.setItem("doge_pin", "4269");
    
    console.log("✅ PIN test state reset complete");
    
    // Log the updated state
    return logAuthState();
  }
  
  // Verify that our fix functions are working
  function verifyPINFixFunctions() {
    console.log("🧪 Verifying PIN fix functions...");
    
    // Check if our fix scripts are loaded
    const hasPINAuthRedirectFix = typeof window.fixPINAuthRedirect === "function";
    const hasPINLogoutFlowFix = typeof window.fixPINLogoutFlow === "function";
    const hasRedirectFunction = typeof window.forceRedirectToAuthTest === "function";
    
    console.log(`PIN Auth Redirect Fix loaded: ${hasPINAuthRedirectFix}`);
    console.log(`PIN Logout Flow Fix loaded: ${hasPINLogoutFlowFix}`);
    console.log(`Redirect Function available: ${hasRedirectFunction}`);
    
    // Execute the fixes if they're available
    if (hasPINAuthRedirectFix) {
      console.log("🔄 Executing PIN auth redirect fix...");
      window.fixPINAuthRedirect();
    }
    
    if (hasPINLogoutFlowFix) {
      console.log("🔄 Executing PIN logout flow fix...");
      window.fixPINLogoutFlow();
    }
    
    return {
      hasPINAuthRedirectFix,
      hasPINLogoutFlowFix,
      hasRedirectFunction
    };
  }
  
  // Force a redirect to the auth-test page
  function forceAuthTestRedirect() {
    console.log("🔄 Forcing redirect to auth-test page...");
    
    // Ensure we're in an authenticated state first
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    
    // Attempt to use our redirect function if available
    if (typeof window.forceRedirectToAuthTest === "function") {
      console.log("🚀 Using PIN auth redirect function...");
      window.forceRedirectToAuthTest();
    } else {
      // Fallback direct navigation
      console.log("🚀 Using direct navigation...");
      window.location.href = "/auth-test";
    }
  }
  
  // Run a complete test of the PIN authentication flow
  function testPINAuthFlow() {
    console.log("🧪 Testing complete PIN authentication flow...");
    
    // First reset to a clean test state
    resetPINTestState();
    
    // Verify our fix functions
    verifyPINFixFunctions();
    
    // Simulate authentication 
    simulatePINAuth();
    
    // Force redirect to auth-test
    setTimeout(forceAuthTestRedirect, 500);
    
    console.log("✅ PIN authentication flow test complete");
  }
  
  // Expose utilities globally
  window.logPINAuthState = logAuthState;
  window.simulatePINLogout = simulateLogout;
  window.simulatePINAuth = simulatePINAuth;
  window.resetPINTestState = resetPINTestState;
  window.verifyPINFixFunctions = verifyPINFixFunctions;
  window.forceAuthTestRedirect = forceAuthTestRedirect;
  window.testPINAuthFlow = testPINAuthFlow;
  
  console.log("✅ PIN authentication fix verification utilities loaded");
  console.log("Available commands in console:");
  console.log("- window.logPINAuthState() - Log current PIN authentication state");
  console.log("- window.simulatePINLogout() - Simulate logout");
  console.log("- window.simulatePINAuth() - Simulate successful PIN authentication");
  console.log("- window.resetPINTestState() - Reset to clean PIN test state");
  console.log("- window.verifyPINFixFunctions() - Verify PIN fix functions are loaded");
  console.log("- window.forceAuthTestRedirect() - Force redirect to auth-test page");
  console.log("- window.testPINAuthFlow() - Run complete PIN auth flow test");
})();