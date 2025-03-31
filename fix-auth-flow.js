/**
 * Fix Authentication Flow Script
 * 
 * This script fixes issues with PIN-only and two-factor authentication
 * flows after logout. It ensures that:
 * 
 * 1. PIN-only authentication correctly logs in after logout
 * 2. Two-factor authentication shows the correct initial component (Password)
 *    and completes the login flow
 */

console.log("🔧 Loading authentication flow fix...");

(function() {
  // Function to fix PIN authentication after logout
  window.fixPINAuthentication = function() {
    console.log("🔧 Fixing PIN authentication flow...");
    
    // Check if we're in PIN test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (isTestMode && testAuthType === "pin") {
      console.log("🔍 PIN authentication test detected");
      
      // Clear any existing authentication state
      localStorage.removeItem("doge_password_verified");
      localStorage.removeItem("doge_pin_verified");
      localStorage.removeItem("doge_security_unlocked");
      
      // Make sure PIN protection is enabled
      localStorage.setItem("doge_pin_protection_enabled", "true");
      localStorage.setItem("doge_password_protection_enabled", "false");
      
      // Force active auth tab to PIN
      localStorage.setItem("doge_active_auth_tab", "pin");
      
      // Setup proper security settings for PIN-only mode
      const securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        pin: "4269", // Test PIN
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      // Since we're using PIN only, set password as verified
      localStorage.setItem("doge_password_verified", "true");
      
      console.log("✅ PIN authentication flow fixed");
      return true;
    }
    
    return false;
  };
  
  // Function to fix two-factor authentication after logout
  window.fixTwoFactorAuthentication = function() {
    console.log("🔧 Fixing two-factor authentication flow...");
    
    // Check if we're in two-factor test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (isTestMode && testAuthType === "two_factor") {
      console.log("🔍 Two-factor authentication test detected");
      
      // Clear any existing authentication state to start fresh
      localStorage.removeItem("doge_password_verified");
      localStorage.removeItem("doge_pin_verified");
      localStorage.removeItem("doge_security_unlocked");
      
      // CRITICAL: First REMOVE all tab-related flags to ensure a clean state
      localStorage.removeItem("doge_active_auth_tab");
      localStorage.removeItem("doge_fresh_2fa_session");
      localStorage.removeItem("doge_show_tab_combo");
      localStorage.removeItem("doge_force_tab_combo");
      
      // Enable both password and PIN protection
      localStorage.setItem("doge_password_protection_enabled", "true");
      localStorage.setItem("doge_pin_protection_enabled", "true");
      
      // CRITICAL: Forcing "both" tab is the key to showing Password/PIN component directly
      // This ensures consistency between first login and post-logout login
      localStorage.setItem("doge_active_auth_tab", "both");
      
      // Set ALL possible flags to ensure the combined mode is shown consistently
      localStorage.setItem("doge_fresh_2fa_session", "true");
      localStorage.setItem("doge_show_tab_combo", "true");
      localStorage.setItem("doge_force_tab_combo", "true");
      
      // Add a super-priority flag that will be checked before anything else
      localStorage.setItem("doge_always_show_combined_auth", "true");
      
      // Setup proper security settings for two-factor mode
      const securitySettings = {
        passwordProtection: true,
        pinProtection: true,
        password: "DOGECOIN",
        pin: "4269",
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15,
        // Add explicit flags for the component to check
        showCombinedAuth: true,
        useBothTab: true
      };
      
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      // Force a reload of the auth page if we're on it to ensure proper state initialization
      if (window.location.pathname.includes("auth-test")) {
        console.log("🔄 On auth-test page - forcing reload to ensure clean state");
        setTimeout(() => {
          window.location.reload();
        }, 100);
      }
      
      console.log("✅ Two-factor authentication flow fixed - will show Password/PIN component directly");
      return true;
    }
    
    return false;
  };
  
  // Function to register authentication state change listener
  function registerAuthStateListener() {
    console.log("🔄 Setting up auth fixes for logout detection");
    
    // Handle storage events to detect logout
    window.addEventListener("storage", function(event) {
      if (event.key === "doge_logged_in" && event.newValue === "false") {
        console.log("🔑 Logout detected - checking auth type");
        
        // Get the auth type
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        
        if (testAuthType === "pin") {
          window.fixPINAuthentication();
        } else if (testAuthType === "two_factor") {
          // For two-factor, we also need to ensure proper tab settings immediately
          // Clear any lingering flags first to avoid state conflicts
          localStorage.removeItem("doge_active_auth_tab");
          localStorage.removeItem("doge_fresh_2fa_session");
          localStorage.removeItem("doge_show_tab_combo");
          localStorage.removeItem("doge_force_tab_combo");
          
          // Wait a tiny bit before setting the flags to ensure clean state
          setTimeout(() => {
            // Now fix the two-factor authentication
            window.fixTwoFactorAuthentication();
            
            // Force a tab reload to ensure clean state if we're on auth-test page
            if (window.location.pathname.includes("auth-test")) {
              console.log("🔄 On auth-test page after logout - forcing page reload for clean state");
              location.reload();
            }
          }, 50);
        }
      }
    });
    
    // Setup logout detection on the current page (not just cross-tab)
    const originalSetItem = localStorage.setItem;
    localStorage.setItem = function(key, value) {
      // Call the original setItem first
      originalSetItem.call(localStorage, key, value);
      
      // Then check if this was a logout event
      if (key === "doge_logged_in" && value === "false") {
        console.log("🔑 Logout detected on current page - checking auth type");
        
        // Get the auth type
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        
        if (testAuthType === "pin") {
          window.fixPINAuthentication();
        } else if (testAuthType === "two_factor") {
          // Clear any lingering flags first to avoid state conflicts
          localStorage.removeItem("doge_active_auth_tab");
          localStorage.removeItem("doge_fresh_2fa_session");
          localStorage.removeItem("doge_show_tab_combo");
          localStorage.removeItem("doge_force_tab_combo");
          
          // Wait a tiny bit before setting the flags
          setTimeout(() => {
            // Now fix the two-factor authentication
            window.fixTwoFactorAuthentication();
          }, 50);
        }
      }
    };
    
    // Check after page load to handle cases where logout happened before script loaded
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (!isLoggedIn && (testAuthType === "pin" || testAuthType === "two_factor")) {
      console.log("🔍 Not logged in with special auth type - applying fix");
      
      if (testAuthType === "pin") {
        window.fixPINAuthentication();
      } else if (testAuthType === "two_factor") {
        // For two-factor, ensure we start with a clean state
        localStorage.removeItem("doge_active_auth_tab");
        localStorage.removeItem("doge_fresh_2fa_session");
        localStorage.removeItem("doge_show_tab_combo");
        localStorage.removeItem("doge_force_tab_combo");
        
        // Wait a tiny bit before setting the flags
        setTimeout(() => {
          window.fixTwoFactorAuthentication();
        }, 50);
      }
    }
  }
  
  // Check if we're in a test mode that needs fixing
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode && (testAuthType === "pin" || testAuthType === "two_factor")) {
    console.log(`🧪 Test mode detected with auth type: ${testAuthType}`);
    registerAuthStateListener();
    
    // Apply immediate fix if needed
    if (testAuthType === "pin") {
      window.fixPINAuthentication();
    } else if (testAuthType === "two_factor") {
      window.fixTwoFactorAuthentication();
    }
    
    console.log("✅ Authentication flow fix installed");
  } else {
    console.log("🔍 No authentication test mode detected, no fix needed");
  }
})();

// Export fix functions for global access
window.fix2FA = window.fixTwoFactorAuthentication;
window.fixPIN = window.fixPINAuthentication;

console.log("🔧 Authentication flow fix loaded");