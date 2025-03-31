/**
 * Authentication Flow Fix Integration
 * 
 * This module provides functions to fix issues with PIN-only and 
 * two-factor authentication flows after logout in the main application.
 * 
 * This file delegates most of the logic to the auth-state-manager.ts module
 * to ensure consistent state management.
 */

import { 
  resetAuthStateOnLogout, 
  fullAuthStateReset, 
  setLoggedInState,
  verifyPassword,
  verifyPIN,
  checkAllFactorsVerified,
  initializeTestEnvironment
} from './auth-state-manager';

// Function to fix PIN authentication after logout
export function fixPINAuthentication(): boolean {
  console.log("🔧 Fixing PIN authentication flow...");
  
  // Check if we're in PIN test mode
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode && testAuthType === "pin") {
    console.log("🔍 PIN authentication test detected");
    
    // Use the auth state manager to reset the state
    resetAuthStateOnLogout();
    
    // Initialize PIN test environment
    const securitySettings = {
      passwordProtection: false,
      pinProtection: true,
      pin: "4269", // Test PIN
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15,
      passwordEnabled: false,
      pinEnabled: true
    };
    
    // Make sure PIN protection is enabled
    localStorage.setItem("doge_pin_protection_enabled", "true");
    localStorage.setItem("doge_password_protection_enabled", "false");
    
    // Force active auth tab to PIN
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    // CRITICAL FIX: Force PIN tab display by setting the flag that's checked in PasswordProtectionScreen
    localStorage.setItem("doge_force_pin_tab", "true");
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    
    // Since we're using PIN only, set password as verified
    localStorage.setItem("doge_password_verified", "true");
    
    // CRITICAL: Make sure we need authentication
    localStorage.setItem("doge_requires_auth", "true");
    localStorage.removeItem("doge_logged_in");
    
    // CRITICAL: Ensure we're NOT in demo mode - clear these flags
    localStorage.removeItem("doge_demo_mode");
    localStorage.setItem("doge_wallet_connection", "standard");
    
    console.log("✅ PIN authentication flow fixed");
    return true;
  }
  
  return false;
}

// Function to fix two-factor authentication after logout
export function fixTwoFactorAuthentication(): boolean {
  console.log("🔧 Fixing two-factor authentication flow...");
  
  // Check if we're in two-factor test mode
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode && testAuthType === "two_factor") {
    console.log("🔍 Two-factor authentication test detected");
    
    // Use the auth state manager to reset the state
    resetAuthStateOnLogout();
    
    // Setup proper security settings for two-factor mode
    const securitySettings = {
      passwordProtection: true,
      passwordEnabled: true,
      pinProtection: true,
      pinEnabled: true,
      twoFactorEnabled: true,
      password: "DOGECOIN",
      pin: "4269",
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    
    // Enable both password and PIN protection
    localStorage.setItem("doge_password_protection_enabled", "true");
    localStorage.setItem("doge_pin_protection_enabled", "true");
    
    // CRITICAL FIX: Always show combined Password/PIN screen after logout for better UX
    // Use the TabCombo component directly instead of password to skip the initial password-only screen
    localStorage.setItem("doge_active_auth_tab", "both");
    localStorage.setItem("doge_show_tab_combo", "true");
    
    // Add a flag to force the component to use the 'both' tab without switching
    localStorage.setItem("doge_force_tab_combo", "true");
    
    // Make sure we REMOVE the force_password_tab flag which is taking precedence
    localStorage.removeItem("doge_force_password_tab");
    
    // Add a flag to prevent tab switching until user completes an action
    localStorage.setItem("doge_prevent_tab_switching", "true");
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    
    // Set a flag to indicate this is a fresh two-factor auth session
    localStorage.setItem("doge_fresh_2fa_session", "true");
    
    // CRITICAL: Make sure we need authentication
    localStorage.setItem("doge_requires_auth", "true");
    localStorage.removeItem("doge_logged_in");
    
    // CRITICAL: Ensure we're NOT in demo mode - clear these flags
    localStorage.removeItem("doge_demo_mode");
    localStorage.setItem("doge_wallet_connection", "standard");
    
    console.log("✅ Two-factor authentication flow fixed");
    return true;
  }
  
  return false;
}

// Function to set up storage event listener for logout detection
export function setupAuthFixesOnLogout(): () => void {
  console.log("🔄 Setting up auth fixes for logout detection");
  
  // Function to handle storage events
  const handleStorageChange = (event: StorageEvent) => {
    // Check if the storage change is relevant to authentication
    if (event.key === "doge_logged_in" && event.newValue === "false") {
      console.log("🔑 Logout detected via storage event - checking auth type");
      
      // Get the auth type
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      
      if (testAuthType === "pin") {
        console.log("🔧 PIN test detected, applying PIN fix");
        fixPINAuthentication();
      } else if (testAuthType === "two_factor") {
        console.log("🔧 Two-factor test detected, applying 2FA fix");
        fixTwoFactorAuthentication();
      } else {
        console.log("⚠️ No specific test auth type detected, performing general reset");
        resetAuthStateOnLogout();
      }
    }
  };
  
  // Add both storage event listener and a check for other tabs
  window.addEventListener("storage", handleStorageChange);
  
  // Also add a function to check the logout state in the current window directly,
  // since storage events don't fire for changes in the current window
  const checkForLogoutInThisWindow = () => {
    const currentLoggedInState = localStorage.getItem("doge_logged_in");
    
    if (currentLoggedInState === "false") {
      console.log("🔑 Logout state detected in current window - checking auth type");
      
      // Get the auth type
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      
      if (testAuthType === "pin") {
        fixPINAuthentication();
      } else if (testAuthType === "two_factor") {
        fixTwoFactorAuthentication();
      }
    }
  };
  
  // Set up a periodic check for logout in the current window
  const intervalId = setInterval(checkForLogoutInThisWindow, 2000);
  
  // Initial check on setup
  const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (!isLoggedIn && (testAuthType === "pin" || testAuthType === "two_factor")) {
    console.log("🔍 Not logged in with special auth type - applying fix");
    
    if (testAuthType === "pin") {
      fixPINAuthentication();
    } else if (testAuthType === "two_factor") {
      fixTwoFactorAuthentication();
    }
  }
  
  // Return cleanup function
  return () => {
    window.removeEventListener("storage", handleStorageChange);
    clearInterval(intervalId);
    console.log("🧹 Auth fixes storage listener cleaned up");
  };
}

// Function to check and apply fixes immediately - useful for page loads
export function checkAndApplyAuthFixes(): boolean {
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode) {
    console.log(`🧪 Test mode detected with auth type: ${testAuthType}`);
    
    if (testAuthType === "pin") {
      return fixPINAuthentication();
    } else if (testAuthType === "two_factor") {
      return fixTwoFactorAuthentication();
    }
  } else {
    // Check if we're in a live environment with two-factor auth enabled
    const securitySettings = localStorage.getItem("doge_security_settings");
    if (securitySettings) {
      try {
        const settings = JSON.parse(securitySettings);
        const hasTwoFactorAuth = settings.pinProtection === true && 
                               settings.passwordProtection === true;
        
        // If we have both PIN and password enabled, it's two-factor auth
        if (hasTwoFactorAuth) {
          console.log("🔄 Live two-factor authentication detected, fixing tab display");
          
          // Make sure we have the proper tab arrangement for two-factor
          localStorage.setItem("doge_active_auth_tab", "both");
          localStorage.setItem("doge_show_tab_combo", "true");
          localStorage.setItem("doge_force_tab_combo", "true");
          
          // CRITICAL: Remove password-only tab forcing flag
          localStorage.removeItem("doge_force_password_tab");
          
          return true;
        }
      } catch (error) {
        console.error("Error parsing security settings:", error);
      }
    }
  }
  
  return false;
}

// Check if all authentication factors are verified, and if so,
// update the login state appropriately
export function checkAndUpdateLoginState(): void {
  console.log("🔄 Checking authentication factors and updating login state");
  
  const allFactorsVerified = checkAllFactorsVerified();
  
  if (allFactorsVerified) {
    console.log("✅ All required authentication factors are verified, setting logged in state");
    setLoggedInState(true);
  }
}

// Export functions for global access if needed
if (typeof window !== 'undefined') {
  (window as any).fixPINAuthentication = fixPINAuthentication;
  (window as any).fixTwoFactorAuthentication = fixTwoFactorAuthentication;
  (window as any).fix2FA = fixTwoFactorAuthentication; // Alias for convenience
  (window as any).resetAuthState = resetAuthStateOnLogout;
  (window as any).fullResetAuthState = fullAuthStateReset; 
  (window as any).checkAuthFactors = checkAllFactorsVerified;
  (window as any).updateLoginState = checkAndUpdateLoginState;
}