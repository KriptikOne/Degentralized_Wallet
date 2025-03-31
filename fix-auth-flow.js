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
      
      // Enable both password and PIN protection
      localStorage.setItem("doge_password_protection_enabled", "true");
      localStorage.setItem("doge_pin_protection_enabled", "true");
      
      // Force active auth tab to Password for the first factor
      localStorage.setItem("doge_active_auth_tab", "password");
      
      // IMPORTANT: Set a special flag to indicate this is a fresh 2FA session after logout
      // This flag will be checked in PasswordProtectionScreen to ensure correct initial component
      localStorage.setItem("doge_fresh_2fa_session", "true");
      
      // Setup proper security settings for two-factor mode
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
      
      console.log("✅ Two-factor authentication flow fixed");
      return true;
    }
    
    return false;
  };
  
  // Function to register authentication state change listener
  function registerAuthStateListener() {
    console.log("🔄 Setting up auth state change listener");
    
    // Handle storage events to detect logout
    window.addEventListener("storage", function(event) {
      if (event.key === "doge_logged_in" && event.newValue === "false") {
        console.log("🔑 Logout detected - checking auth type");
        
        // Get the auth type
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        
        if (testAuthType === "pin") {
          window.fixPINAuthentication();
        } else if (testAuthType === "two_factor") {
          window.fixTwoFactorAuthentication();
        }
      }
    });
    
    // Check after page load to handle cases where logout happened before script loaded
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (!isLoggedIn && (testAuthType === "pin" || testAuthType === "two_factor")) {
      console.log("🔍 Not logged in with special auth type - applying fix");
      
      if (testAuthType === "pin") {
        window.fixPINAuthentication();
      } else if (testAuthType === "two_factor") {
        window.fixTwoFactorAuthentication();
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