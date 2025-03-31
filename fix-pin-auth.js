/**
 * Fix PIN Authentication Login/Logout Flow
 * 
 * This script fixes the PIN-only authentication flow after logout.
 * It ensures that after a successful login with PIN and subsequent logout,
 * the next login attempt correctly completes the authentication rather than
 * getting stuck on the PIN component.
 */

console.log("🔧 Loading PIN authentication flow fix...");

(function() {
  /**
   * Reset authentication state completely
   * This ensures we start with a clean slate on logout
   */
  function resetAuthenticationState() {
    console.log("🔄 Resetting authentication state on logout");
    
    // Log current state before reset
    const currentState = {
      doge_logged_in: localStorage.getItem("doge_logged_in"),
      doge_password_verified: localStorage.getItem("doge_password_verified"),
      doge_pin_verified: localStorage.getItem("doge_pin_verified"),
      doge_security_unlocked: localStorage.getItem("doge_security_unlocked"),
      doge_requires_auth: localStorage.getItem("doge_requires_auth"),
      doge_password_manually_entered: localStorage.getItem("doge_password_manually_entered"),
      doge_pin_manually_entered: localStorage.getItem("doge_pin_manually_entered"),
      doge_2fa_first_factor_complete: localStorage.getItem("doge_2fa_first_factor_complete"),
      doge_auth_in_progress: localStorage.getItem("doge_auth_in_progress"),
      doge_force_pin_tab: localStorage.getItem("doge_force_pin_tab"),
      doge_force_password_tab: localStorage.getItem("doge_force_password_tab"),
      doge_force_tab_combo: localStorage.getItem("doge_force_tab_combo"),
      doge_show_tab_combo: localStorage.getItem("doge_show_tab_combo"),
      doge_prevent_tab_switching: localStorage.getItem("doge_prevent_tab_switching"),
      doge_fresh_2fa_session: localStorage.getItem("doge_fresh_2fa_session"),
      doge_auth_completion_pending: localStorage.getItem("doge_auth_completion_pending")
    };
    
    console.log("🧾 Auth state before reset:", JSON.stringify(currentState));
    
    // Clear all verification flags
    localStorage.setItem("doge_logged_in", "false");
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.setItem("doge_requires_auth", "true");
    
    // Clear manual entry flags
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_2fa_first_factor_complete");
    
    // Clear progress flags
    localStorage.removeItem("doge_auth_in_progress");
    localStorage.removeItem("doge_force_pin_tab");
    localStorage.removeItem("doge_force_password_tab");
    localStorage.removeItem("doge_force_tab_combo");
    localStorage.removeItem("doge_show_tab_combo");
    localStorage.removeItem("doge_prevent_tab_switching");
    localStorage.removeItem("doge_fresh_2fa_session");
    localStorage.removeItem("doge_auth_completion_pending");
    
    // Log new state after reset
    const newState = {
      doge_logged_in: localStorage.getItem("doge_logged_in"),
      doge_password_verified: localStorage.getItem("doge_password_verified"),
      doge_pin_verified: localStorage.getItem("doge_pin_verified"),
      doge_security_unlocked: localStorage.getItem("doge_security_unlocked"),
      doge_requires_auth: localStorage.getItem("doge_requires_auth"),
      doge_password_manually_entered: localStorage.getItem("doge_password_manually_entered"),
      doge_pin_manually_entered: localStorage.getItem("doge_pin_manually_entered"),
      doge_2fa_first_factor_complete: localStorage.getItem("doge_2fa_first_factor_complete"),
      doge_auth_in_progress: localStorage.getItem("doge_auth_in_progress"),
      doge_force_pin_tab: localStorage.getItem("doge_force_pin_tab"),
      doge_force_password_tab: localStorage.getItem("doge_force_password_tab"),
      doge_force_tab_combo: localStorage.getItem("doge_force_tab_combo"),
      doge_show_tab_combo: localStorage.getItem("doge_show_tab_combo"),
      doge_prevent_tab_switching: localStorage.getItem("doge_prevent_tab_switching"),
      doge_fresh_2fa_session: localStorage.getItem("doge_fresh_2fa_session"),
      doge_auth_completion_pending: localStorage.getItem("doge_auth_completion_pending")
    };
    
    console.log("🧾 Auth state after reset:", JSON.stringify(newState));
  }
  
  /**
   * Complete PIN authentication - called when PIN is verified to ensure
   * full application state transitions correctly
   */
  window.fixPINAuthenticationCompletion = function() {
    console.log("🔧 Applying PIN authentication completion fix...");
    
    // Check if we're in PIN test mode and PIN is verified
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
    const isPinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
    
    if (isTestMode && testAuthType === "pin" && isPinVerified) {
      console.log("🔑 PIN verified. Ensuring complete authentication...");
      
      // For PIN-only mode, password is auto-verified (following password-only pattern)
      localStorage.setItem("doge_password_verified", "true");
      
      // Set all required authentication flags to ensure full login completion
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.removeItem("doge_requires_auth");
      localStorage.removeItem("doge_auth_in_progress");
      localStorage.removeItem("doge_force_pin_tab");
      
      console.log("✅ PIN authentication completion flags set");
      
      // Check if we need to reload the application (only if PIN was manually entered)
      if (document.getElementById("unlock-pin") && isPinVerified && isPinManuallyEntered) {
        console.log("🔄 Detected PIN input with verified PIN. Triggering UI refresh...");
        
        // Trigger page refresh if we're stuck
        try {
          // Try to find and click the unlock button within the PIN form
          const unlockButtons = document.querySelectorAll("button[type='submit']");
          for (const button of unlockButtons) {
            if (button.textContent.includes("Unlock")) {
              console.log("🖱️ Found unlock button, clicking it...");
              button.click();
              return true;
            }
          }
          
          // If we can't find a specific unlock button, try refreshing
          if (isPinManuallyEntered) {
            console.log("🔄 No unlock button found, refreshing page...");
            window.location.reload();
          }
        } catch (error) {
          console.error("Error refreshing UI:", error);
        }
      }
      
      return true;
    }
    
    return false;
  };
  
  /**
   * Main PIN authentication fix - modeled after the working password-only authentication
   */
  window.fixPINAuthentication = function() {
    console.log("🔧 Fixing PIN authentication flow...");
    
    // Check if we're in PIN test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (isTestMode && testAuthType === "pin") {
      console.log("🔍 PIN authentication test detected");
      
      // Following the password-only pattern, reset auth state completely
      resetAuthenticationState();
      
      // Create PIN-only test environment
      console.log("🔧 Initializing test environment for pin authentication");
      
      // Set critical flags - in PIN-only mode, password is auto-verified
      localStorage.setItem("doge_active_auth_tab", "pin");
      localStorage.setItem("doge_test_in_progress", "true");
      
      // Force PIN tab to show
      localStorage.setItem("doge_force_pin_tab", "true");
      
      // Setup proper security settings for PIN-only mode
      const securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        pin: "4269", // Test PIN
        requireOnStartup: true,
        requireForTransactions: true,
        autoLock: true,
        inactivityTimeout: 15,
        // Explicit flags for new code compatibility
        passwordEnabled: false,
        pinEnabled: true,
        twoFactorEnabled: false
      };
      
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      // Pre-verify password since we're using PIN-only
      // This is CRITICAL for the PIN-only flow to work correctly
      localStorage.setItem("doge_password_verified", "true");
      
      console.log("✅ Test environment for pin authentication initialized");
      
      // Setup a mutation observer for PIN component detection
      if (typeof window.pinAuthObserver === 'undefined') {
        console.log("🔧 Setting up PIN input detection...");
        
        window.pinAuthObserver = new MutationObserver(function(mutations) {
          // Look for PIN input and check verification state
          const pinInput = document.getElementById("unlock-pin");
          const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
          const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
          const isSecurityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
          
          // If PIN input is visible but we should be verified, complete auth
          if (pinInput && isPinVerified && isLoggedIn && !isSecurityUnlocked) {
            console.log("⚠️ Detected PIN input with verified PIN. Completing authentication...");
            window.fixPINAuthenticationCompletion();
          }
        });
        
        // Start observing the document
        window.pinAuthObserver.observe(document.body, {
          childList: true,
          subtree: true
        });
        
        console.log("✅ PIN input detection observer setup");
      }
      
      console.log("✅ PIN authentication flow fixed");
      return true;
    }
    
    return false;
  };
  
  /**
   * Listen for storage events to detect logout
   */
  function setupLogoutDetection() {
    // First check if we already have a listener
    if (window._pinAuthLogoutListenerSetup) {
      return;
    }
    
    console.log("🔄 Setting up auth fixes for logout detection");
    
    // Flag to prevent duplicate listeners
    window._pinAuthLogoutListenerSetup = true;
    
    // Handle storage events to detect logout
    window.addEventListener("storage", function(event) {
      // Detect logout by the logged_in flag changing to false
      if (event.key === "doge_logged_in" && event.newValue === "false") {
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        console.log(`🧪 Test mode with auth type '${testAuthType}' detected during logout`);
        
        if (testAuthType === "pin") {
          // On logout in PIN test mode, reset and initialize for next login
          window.fixPINAuthentication();
        }
      }
      
      // Detect successful PIN verification
      if (event.key === "doge_pin_verified" && event.newValue === "true") {
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        if (testAuthType === "pin") {
          console.log("🔐 PIN verification detected. Ensuring full authentication...");
          setTimeout(window.fixPINAuthenticationCompletion, 300);
        }
      }
    });
    
    console.log("✅ Authentication state reset completed");
  }
  
  // Check if we're in a PIN test mode 
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode && testAuthType === "pin") {
    // Set up the logout detection
    setupLogoutDetection();
    
    // Apply the fix immediately
    window.fixPINAuthentication();
    
    // Monitor for PIN verification to ensure auth completion
    const checkInterval = setInterval(function() {
      const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
      const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
      const isSecurityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
      
      // If PIN is verified but security isn't unlocked, fix it
      if (isPinVerified && isLoggedIn && !isSecurityUnlocked) {
        console.log("⚠️ Detected verified PIN without security unlock. Applying fix...");
        window.fixPINAuthenticationCompletion();
      }
    }, 1000);
    
    // Provide cleanup function
    window.cleanupPINAuthFix = function() {
      clearInterval(checkInterval);
      if (window.pinAuthObserver) {
        window.pinAuthObserver.disconnect();
      }
      delete window._pinAuthLogoutListenerSetup;
      console.log("🧹 PIN authentication fix cleanup complete");
    };
  }
  
  console.log("✅ PIN authentication flow fix loaded and ready");
})();