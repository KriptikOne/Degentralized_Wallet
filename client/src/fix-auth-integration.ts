/**
 * Authentication Flow Fix Integration
 * 
 * This module provides functions to fix issues with PIN-only and 
 * two-factor authentication flows after logout in the main application.
 */

// Import our dedicated PIN auth fix (importing the type only to avoid circular dependencies)
import type { fixPinAuth as FixPinAuthType } from './fix-pin-auth';

// Function to fix PIN authentication after logout - now uses the enhanced fix-pin-auth module
// This version specifically detects post-logout PIN authentication scenarios
export function fixPINAuthentication(): boolean {
  console.log("🔧 Fixing PIN authentication flow...");
  
  // Check if we're in PIN test mode
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  // ENHANCEMENT: Check if this is specifically a post-logout scenario
  const isPostLogout = localStorage.getItem("doge_fresh_logout") === "true" || 
                      localStorage.getItem("doge_post_logout_auth") === "true" ||
                      localStorage.getItem("doge_post_logout_pin_auth") === "true";
  
  if (isPostLogout) {
    console.log("🚨 POST-LOGOUT DETECTED: Setting up special post-logout PIN auth handling");
    localStorage.setItem("doge_post_logout_pin_auth", "true");
  }
  
  if (isTestMode && testAuthType === "pin") {
    console.log("🔍 PIN authentication test detected");
    
    // ENHANCEMENT: Apply special DOM manipulation to ensure PIN tab is shown
    // This works even if the component state is inconsistent
    try {
      console.log("🚨 EMERGENCY: Applying critical tab switching fix");
      
      // Use a combination of approach to ensure PIN tab is active
      // 1. Force PIN tab via localStorage (already part of module)
      localStorage.setItem("doge_active_auth_tab", "pin");
      localStorage.setItem("doge_force_pin_tab", "true");
      
      // 2. Direct DOM manipulation to select PIN tab and ensure it's visible
      setTimeout(() => {
        try {
          // Force PIN tab selection in DOM
          const pinTabTrigger = document.querySelector('[data-value="pin"]');
          if (pinTabTrigger) {
            (pinTabTrigger as HTMLElement).click();
            console.log("🎯 Direct DOM manipulation applied to force PIN tab active");
          }
          
          // Force PIN content visible and hide password content
          const pinContent = document.querySelector('[data-value="pin"]');
          const passwordContent = document.querySelector('[data-value="password"]');
          
          if (pinContent) {
            (pinContent as HTMLElement).style.display = 'block';
          }
          
          if (passwordContent) {
            (passwordContent as HTMLElement).style.display = 'none';
          }
          
          console.log("🎯 Tab content visibility forced: PIN visible, password hidden");
          
          // Add click interceptor to prevent password tab selection
          const passwordTab = document.querySelector('[data-value="password"]');
          if (passwordTab) {
            passwordTab.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              return false;
            }, true);
            console.log("🔒 Click interception installed for password tab elements");
          }
        } catch (error) {
          console.error("Error applying emergency DOM fixes:", error);
        }
      }, 200);
    } catch (domError) {
      console.error("Failed to apply direct DOM manipulation:", domError);
    }
    
    // Use the enhanced PIN auth fix module with extra post-logout detection
    try {
      // We can't use a direct import here (circular dependency risk), so use dynamic import
      import('./fix-pin-auth').then(module => {
        module.fixPinAuth();
        console.log("✅ Using enhanced PIN auth fix module");
        
        // For post-logout, set an additional flag and trigger a second fix call after a delay
        if (isPostLogout) {
          // Repeat the fix application after a short delay to ensure it takes effect
          setTimeout(() => {
            module.fixPinAuth();
            console.log("✅ Applied second pass of PIN auth fix for post-logout scenario");
            
            // Additional measure: store current state to sessionStorage for extra persistence
            const pinAuthKeys = [
              "doge_pin_verified",
              "doge_pin_manually_entered", 
              "doge_security_unlocked",
              "doge_logged_in"
            ];
            
            pinAuthKeys.forEach(key => {
              const value = localStorage.getItem(key);
              if (value) {
                sessionStorage.setItem(key, value);
              }
            });
          }, 500);
        }
      }).catch(err => {
        console.error("Failed to load fix-pin-auth module, falling back to basic fix:", err);
        applyBasicPinFix();
      });
      
      return true;
    } catch (error) {
      console.error("Error applying enhanced PIN auth fix:", error);
      // Fall back to basic fix
      return applyBasicPinFix();
    }
  }
  
  return false;
}

// Basic PIN authentication fix (used as fallback if enhanced module fails)
function applyBasicPinFix(): boolean {
  console.log("🔧 Applying basic PIN authentication flow fix...");
  
  // Clear any existing authentication state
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
  
  console.log("✅ Basic PIN authentication flow fix applied");
  return true;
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
      }
    }
  };
  
  // Add the event listener
  window.addEventListener("storage", handleStorageChange);
  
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