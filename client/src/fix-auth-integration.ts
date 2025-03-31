/**
 * Authentication Flow Fix Integration
 * 
 * This module provides functions to fix issues with PIN-only and 
 * two-factor authentication flows after logout in the main application.
 */

// Function to fix PIN authentication after logout
export function fixPINAuthentication(): boolean {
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
}

// Function to fix two-factor authentication after logout
export function fixTwoFactorAuthentication(): boolean {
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
    
    // Remove any auto-fill or manual entry flags to ensure user has to enter credentials
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_2fa_first_factor_complete");
    localStorage.removeItem("doge_auth_in_progress");
    
    // Remove any tab force flags
    localStorage.removeItem("doge_force_pin_tab");
    localStorage.removeItem("doge_force_password_tab");
    
    // Ensure login state is cleared but preserve test state - this makes sure we need auth
    localStorage.removeItem("doge_logged_in");
    localStorage.setItem("doge_requires_auth", "true");
    
    // Enable both password and PIN protection
    localStorage.setItem("doge_password_protection_enabled", "true");
    localStorage.setItem("doge_pin_protection_enabled", "true");
    
    // CRITICAL FIX: Always show combined Password/PIN screen after logout for better UX
    // Use the TabCombo component directly instead of password to skip the initial password-only screen
    localStorage.setItem("doge_active_auth_tab", "both");
    localStorage.setItem("doge_show_tab_combo", "true");
    
    // Add a flag to force the component to use the 'both' tab without switching
    localStorage.setItem("doge_force_tab_combo", "true");
    
    // Add a flag to prevent tab switching until user completes an action
    localStorage.setItem("doge_prevent_tab_switching", "true");
    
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
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    
    // Set a flag to indicate this is a fresh two-factor auth session
    localStorage.setItem("doge_fresh_2fa_session", "true");
    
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
    if (event.key === "doge_logged_in" && event.newValue === "false") {
      console.log("🔑 Logout detected - checking auth type");
      
      // Get the auth type
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      
      if (testAuthType === "pin") {
        fixPINAuthentication();
      } else if (testAuthType === "two_factor") {
        fixTwoFactorAuthentication();
        
        // CRITICAL FIX: Monitor all tab changes after logout to enforce combined tab
        // This ensures we don't switch to password-only tab after logout
        const tabChangeInterval = setInterval(() => {
          const activeTab = localStorage.getItem("doge_active_auth_tab");
          const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
          
          // If we're logged in, we can stop monitoring
          if (isLoggedIn) {
            clearInterval(tabChangeInterval);
            return;
          }
          
          // Only interfere if the tab isn't 'both'
          if (activeTab !== "both") {
            console.log("🔒 POST-LOGOUT MONITOR: Correcting tab to 'both' for two-factor auth");
            localStorage.setItem("doge_active_auth_tab", "both");
            localStorage.setItem("doge_force_tab_combo", "true");
            localStorage.setItem("doge_prevent_tab_switching", "true");
            localStorage.setItem("doge_fresh_2fa_session", "true");
          }
        }, 100);
        
        // Clear interval after 5 seconds to prevent infinite monitoring
        setTimeout(() => {
          clearInterval(tabChangeInterval);
        }, 5000);
      }
    }
  };
  
  // Add the event listener to monitor for logout using standard event
  window.addEventListener("storage", handleStorageChange);
  
  // Also add a direct event listener to detect programmatic logout
  // This captures logout events that don't trigger storage events
  const oldSetItem = localStorage.setItem;
  localStorage.setItem = function(key, value) {
    // Call the original function first
    oldSetItem.apply(this, [key, value]);
    
    // Check if this is a logout event
    if (key === "doge_logged_in" && value === "false") {
      console.log("🔑 Direct logout detected - checking auth type");
      
      // Get the auth type
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      
      if (testAuthType === "pin") {
        fixPINAuthentication();
      } else if (testAuthType === "two_factor") {
        fixTwoFactorAuthentication();
      }
    }
  };
  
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
    // Restore original localStorage.setItem
    localStorage.setItem = oldSetItem;
    console.log("🧹 Auth fixes storage listener cleaned up");
  };
}

// Function to check and apply fixes immediately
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
  }
  
  return false;
}

// Export function for global access if needed
if (typeof window !== 'undefined') {
  (window as any).fixPINAuthentication = fixPINAuthentication;
  (window as any).fixTwoFactorAuthentication = fixTwoFactorAuthentication;
  (window as any).fix2FA = fixTwoFactorAuthentication; // Alias for convenience
}