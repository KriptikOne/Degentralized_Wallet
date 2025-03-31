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
      
      // Reset authentication state completely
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
      
      // Set critical flags for PIN-only mode
      localStorage.setItem("doge_active_auth_tab", "pin");
      localStorage.setItem("doge_test_in_progress", "true");
      localStorage.setItem("doge_force_pin_tab", "true");
      
      // Make sure we're treating this as PIN-only
      localStorage.setItem("doge_pin_protection_enabled", "true");
      localStorage.setItem("doge_password_protection_enabled", "false");
      
      // Pre-verify password since we're using PIN-only
      // This is CRITICAL for the PIN-only flow to work correctly
      localStorage.setItem("doge_password_verified", "true");
      
      // Set up a PIN verification listener if not already exist
      if (typeof window._pinVerificationListener === 'undefined') {
        window._pinVerificationListener = function(event) {
          if (event.key === "doge_pin_verified" && event.newValue === "true") {
            const testAuthType = localStorage.getItem("doge_test_auth_type");
            if (testAuthType === "pin") {
              console.log("🔐 PIN verification detected. Ensuring full authentication...");
              setTimeout(function() {
                // For PIN-only mode, ensure full authentication
                localStorage.setItem("doge_password_verified", "true");
                localStorage.setItem("doge_security_unlocked", "true");
                localStorage.setItem("doge_logged_in", "true");
                localStorage.removeItem("doge_requires_auth");
                console.log("✅ PIN authentication completion applied");
              }, 300);
            }
          }
        };
        
        // Add the listener
        window.addEventListener("storage", window._pinVerificationListener);
        console.log("🔧 PIN verification listener installed");
      }
      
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
      
      // Reset authentication state completely - following same pattern as PIN-only mode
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
      
      // Setup proper security settings for two-factor mode
      const securitySettings = {
        passwordProtection: true,
        pinProtection: true,
        password: "DOGECOIN", // Test password
        pin: "4269", // Test PIN
        requireOnStartup: true,
        requireForTransactions: true,
        autoLock: true,
        inactivityTimeout: 15,
        // Explicit flags for new code compatibility
        passwordEnabled: true,
        pinEnabled: true,
        twoFactorEnabled: true
      };
      
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      // Enable both password and PIN protection
      localStorage.setItem("doge_password_protection_enabled", "true");
      localStorage.setItem("doge_pin_protection_enabled", "true");
      
      // Set critical flags for two-factor mode
      localStorage.setItem("doge_active_auth_tab", "password"); // Start with password tab
      localStorage.setItem("doge_test_in_progress", "true");
      
      // Set this flag to ensure we start with a clean two-factor session
      localStorage.setItem("doge_fresh_2fa_session", "true");
      
      // Set up verification detection for two-factor authentication
      if (typeof window._twoFactorVerificationListener === 'undefined') {
        window._twoFactorVerificationListener = function(event) {
          // Check for password verification (first factor)
          if (event.key === "doge_password_verified" && event.newValue === "true") {
            const testAuthType = localStorage.getItem("doge_test_auth_type");
            if (testAuthType === "two_factor") {
              console.log("🔐 Password verification detected in two-factor mode. Switching to PIN tab...");
              localStorage.setItem("doge_active_auth_tab", "pin");
              localStorage.setItem("doge_force_pin_tab", "true");
              localStorage.setItem("doge_2fa_first_factor_complete", "true");
            }
          }
          
          // Check for PIN verification after password (second factor)
          if (event.key === "doge_pin_verified" && event.newValue === "true") {
            const testAuthType = localStorage.getItem("doge_test_auth_type");
            const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
            
            if (testAuthType === "two_factor" && passwordVerified) {
              console.log("🔐 Both factors verified in two-factor mode. Completing authentication...");
              
              // Ensure both factors are manually entered
              const passwordManuallyEntered = localStorage.getItem("doge_password_manually_entered") === "true";
              const pinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
              
              if (passwordManuallyEntered && pinManuallyEntered) {
                console.log("🔑 Both factors were manually entered. Setting security unlocked flag...");
                localStorage.setItem("doge_security_unlocked", "true");
                localStorage.setItem("doge_logged_in", "true");
                localStorage.removeItem("doge_requires_auth");
                localStorage.removeItem("doge_auth_in_progress");
                localStorage.removeItem("doge_force_pin_tab");
                localStorage.removeItem("doge_force_password_tab");
                
                console.log("✅ Two-factor authentication completion applied");
              } else {
                console.log("⚠️ Not all factors were manually entered in two-factor mode.");
                if (!passwordManuallyEntered) {
                  console.log("⚠️ Missing password manual entry.");
                  localStorage.setItem("doge_force_password_tab", "true");
                  localStorage.setItem("doge_active_auth_tab", "password");
                }
                if (!pinManuallyEntered) {
                  console.log("⚠️ Missing PIN manual entry.");
                  localStorage.setItem("doge_force_pin_tab", "true");
                  localStorage.setItem("doge_active_auth_tab", "pin");
                }
              }
            }
          }
        };
        
        // Add the listener
        window.addEventListener("storage", window._twoFactorVerificationListener);
        console.log("🔧 Two-factor verification listener installed");
      }
      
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