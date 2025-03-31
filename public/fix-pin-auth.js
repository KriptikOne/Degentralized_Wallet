/**
 * PIN Authentication Fix
 * 
 * This script fixes issues with PIN-only authentication mode where the PIN tab
 * isn't properly shown after logout. It ensures the PIN tab is always displayed
 * when in PIN-only mode.
 */

(function() {
  console.log("📌 Loading PIN authentication fix...");
  
  // Constants
  const DEBUG = true;
  const PIN_TEST_AUTH_TYPE = "pin";
  
  // Helper function for debugging
  function log(message) {
    if (DEBUG) {
      console.log(`[PIN-FIX] ${message}`);
    }
  }
  
  // Track if we're in PIN-only mode
  function isPINOnlyMode() {
    // Check test auth type
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    if (testAuthType === PIN_TEST_AUTH_TYPE) {
      return true;
    }
    
    // Check security settings
    try {
      const securitySettingsStr = localStorage.getItem("doge_security_settings");
      if (securitySettingsStr) {
        const settings = JSON.parse(securitySettingsStr);
        const passwordEnabled = settings.passwordEnabled !== undefined 
          ? settings.passwordEnabled 
          : settings.passwordProtection;
          
        const pinEnabled = settings.pinEnabled !== undefined 
          ? settings.pinEnabled 
          : settings.pinProtection;
        
        // PIN-only mode if PIN is enabled but password is not
        if (pinEnabled && !passwordEnabled) {
          return true;
        }
      }
    } catch (error) {
      console.error("[PIN-FIX] Error checking security settings:", error);
    }
    
    return false;
  }
  
  // Main function to fix PIN authentication
  function fixPINAuthentication() {
    if (isPINOnlyMode()) {
      log("PIN-only mode detected - enforcing PIN tab");
      localStorage.setItem("doge_force_pin_tab", "true");
      localStorage.setItem("doge_active_auth_tab", "pin");
      
      // If the PasswordProtectionScreen component is already mounted,
      // we need to find it and update its state
      const tabsElements = document.querySelectorAll('[data-state="active"]');
      if (tabsElements.length > 0) {
        log("Found active tabs element - checking for PIN tab");
        
        // Look for PIN tab
        const pinTab = document.querySelector('[data-value="pin"]');
        if (pinTab) {
          log("Found PIN tab - setting it active");
          
          // Simulate a click on the PIN tab
          try {
            pinTab.click();
            log("Successfully clicked PIN tab");
          } catch (e) {
            console.error("[PIN-FIX] Error clicking PIN tab:", e);
          }
        }
      }
      
      return true;
    }
    
    return false;
  }
  
  // Set up a listener for auth-related changes
  function setupPINFixListener() {
    window.addEventListener("storage", function(event) {
      // If any auth-related key changes, check if we need to fix PIN authentication
      if (event.key && (
        event.key.startsWith("doge_") || 
        event.key === "isLoggedIn" || 
        event.key === "authState"
      )) {
        log(`Storage change detected: ${event.key}`);
        fixPINAuthentication();
      }
    });
    
    log("PIN fix storage listener set up");
  }
  
  // Function to expose to console for manual triggering
  window.fixPINAuth = fixPINAuthentication;
  
  // Initial check
  fixPINAuthentication();
  
  // Set up listener
  setupPINFixListener();
  
  // Watch for DOM changes to catch when the login screen is added
  const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.addedNodes.length) {
        for (let i = 0; i < mutation.addedNodes.length; i++) {
          const node = mutation.addedNodes[i];
          // If this is an element node
          if (node.nodeType === 1) {
            // Check if this is a login-related component
            if (
              node.className && 
              typeof node.className === 'string' && 
              (
                node.className.includes("password-protection") || 
                node.className.includes("authentication") ||
                node.className.includes("login")
              )
            ) {
              log("Login-related component added to DOM - checking PIN tab");
              // Wait a bit for component to fully initialize
              setTimeout(fixPINAuthentication, 100);
            }
          }
        }
      }
    });
  });
  
  // Start observing the document body for DOM changes
  observer.observe(document.body, { childList: true, subtree: true });
  
  log("PIN authentication fix loaded and active");
})();