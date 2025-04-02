/**
 * Authentication State Cleanup
 * 
 * This module provides comprehensive authentication state cleanup functions
 * to ensure all authentication-related state is properly cleared during logout.
 * 
 * This helps prevent authentication state persistence issues between sessions
 * and fixes potential security vulnerabilities where authentication flags 
 * could persist after logout.
 */

/**
 * Thoroughly clean all authentication-related state from localStorage and sessionStorage
 * @param preserveSettings - If true, preserves security settings but clears verification flags
 */
export function cleanupAuthState(preserveSettings = false) {
  console.log("🧹 Performing thorough authentication state cleanup");
  
  // Clear all verification flags
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  sessionStorage.removeItem("doge_password_verified");
  sessionStorage.removeItem("doge_pin_verified");

  // Clear manually entered flags
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  sessionStorage.removeItem("doge_password_manually_entered");
  sessionStorage.removeItem("doge_pin_manually_entered");
  
  // Clear timestamps
  localStorage.removeItem("doge_password_manually_entered_timestamp");
  localStorage.removeItem("doge_pin_manually_entered_timestamp");
  localStorage.removeItem("doge_auth_completion_timestamp");
  sessionStorage.removeItem("doge_password_manually_entered_timestamp");
  sessionStorage.removeItem("doge_pin_manually_entered_timestamp");
  sessionStorage.removeItem("doge_auth_completion_timestamp");
  
  // Clear authentication flags
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_requires_auth");
  localStorage.removeItem("doge_auth_pending");
  localStorage.removeItem("doge_auth_completion_pending");
  localStorage.removeItem("doge_auth_fixed_timestamp");
  localStorage.removeItem("doge_auth_reason");
  
  // Also clear in sessionStorage
  sessionStorage.removeItem("doge_security_unlocked");
  sessionStorage.removeItem("doge_logged_in");
  sessionStorage.removeItem("doge_requires_auth");
  sessionStorage.removeItem("doge_auth_pending");
  sessionStorage.removeItem("doge_auth_completion_pending");
  sessionStorage.removeItem("doge_auth_fixed_timestamp");
  sessionStorage.removeItem("doge_auth_reason");
  
  // Clear saved entries
  localStorage.removeItem("doge_last_password_entry");
  localStorage.removeItem("doge_last_pin_entry");
  sessionStorage.removeItem("doge_last_password_entry");
  sessionStorage.removeItem("doge_last_pin_entry");
  
  // Clear tab state
  localStorage.removeItem("doge_active_auth_tab");
  localStorage.removeItem("doge_force_pin_tab");
  localStorage.removeItem("doge_force_password_tab");
  sessionStorage.removeItem("doge_active_auth_tab");
  sessionStorage.removeItem("doge_force_pin_tab");
  sessionStorage.removeItem("doge_force_password_tab");
  
  // Clear test mode if not preserving settings
  if (!preserveSettings) {
    localStorage.removeItem("doge_test_mode");
    localStorage.removeItem("doge_test_auth_type");
    localStorage.removeItem("doge_test_in_progress");
    localStorage.removeItem("doge_test_password_value");
    localStorage.removeItem("doge_test_pin_value");
    sessionStorage.removeItem("doge_test_mode");
    sessionStorage.removeItem("doge_test_auth_type");
    sessionStorage.removeItem("doge_test_in_progress");
    sessionStorage.removeItem("doge_test_password_value");
    sessionStorage.removeItem("doge_test_pin_value");
  }
  
  console.log("✅ Authentication state cleanup complete");
  return true;
}

/**
 * Prepare authentication state for login after logout
 * Ensures the proper test credentials are available if in test mode
 */
export function prepareAuthForLogin() {
  console.log("🔄 Preparing authentication state for login after logout");
  
  // Check if we're in test or demo mode
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode || isDemoMode) {
    console.log(`🧪 Restoring test credentials for ${isTestMode ? 'test' : 'demo'} mode (${testAuthType || 'unknown auth type'})`);
    
    // Ensure security settings are properly configured based on auth type
    let securitySettings;
    
    if (testAuthType === "password") {
      // Password-only authentication
      securitySettings = {
        passwordProtection: true,
        pinProtection: false,
        password: "DOGECOIN", 
        pin: "",
        requireOnStartup: true,
        requireForTransactions: true,
        autoLock: true,
        inactivityTimeout: 15,
        // Add explicit fields for backward compatibility
        passwordEnabled: true,
        pinEnabled: false,
        twoFactorEnabled: false
      };
      
      console.log("🔐 Restored password-only test authentication settings");
    } 
    else if (testAuthType === "pin") {
      // PIN-only authentication
      securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        password: "",
        pin: "4269",
        requireOnStartup: true,
        requireForTransactions: true,
        autoLock: true,
        inactivityTimeout: 15,
        // Add explicit fields for backward compatibility
        passwordEnabled: false,
        pinEnabled: true,
        twoFactorEnabled: false
      };
      
      console.log("🔐 Restored PIN-only test authentication settings");
    }
    else {
      // Default to two-factor authentication
      securitySettings = {
        passwordProtection: true,
        pinProtection: true,
        password: "DOGECOIN",
        pin: "4269",
        requireOnStartup: true,
        requireForTransactions: true,
        autoLock: true,
        inactivityTimeout: 15,
        // Add explicit fields for backward compatibility
        passwordEnabled: true,
        pinEnabled: true,
        twoFactorEnabled: true
      };
      
      console.log("🔐 Restored two-factor test authentication settings");
    }
    
    // Save the security settings
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    
    // Mark that we require authentication
    localStorage.setItem("doge_requires_auth", "true");
    
    // Set that we're in a test session
    localStorage.setItem("doge_test_in_progress", "true");
  }
  
  console.log("✅ Authentication state prepared for login after logout");
  return true;
}

// Expose these functions to the global window object for testing
if (typeof window !== 'undefined') {
  (window as any).cleanupAuthState = cleanupAuthState;
  (window as any).prepareAuthForLogin = prepareAuthForLogin;
}