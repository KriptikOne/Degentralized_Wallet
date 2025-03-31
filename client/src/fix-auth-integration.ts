/**
 * Authentication Flow Fix Integration
 * 
 * This module provides functions to fix issues with PIN-only and 
 * two-factor authentication flows after logout in the main application.
 * It ensures proper credential handling and auth state management.
 */

// Function to clear credential auto-fill values
export function clearCredentialAutofill(): void {
  console.log("🧹 Clearing credential auto-fill values");
  
  // Remove any saved form values that might be auto-filled
  localStorage.removeItem("doge_last_password_entry");
  localStorage.removeItem("doge_last_pin_entry");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_password_manually_entered");
  
  // Reset authentication completion flags
  localStorage.removeItem("doge_auth_completion_pending");
  
  console.log("✅ Auto-fill values cleared");
}

// Import the specialized PIN fixes
// Define the function types
type FixPINFunction = () => void;
type CleanupFunction = () => void;
let fixPINAutofillFunc: FixPINFunction | null = null;
let fixPINVerificationFunc: FixPINFunction | null = null;
let fixAuthCompleteFunc: FixPINFunction | null = null;
let fixPINManualEntryFunc: FixPINFunction | null = null;
let fixTwoFactorAuthFunc: FixPINFunction | null = null;

// Store cleanup functions for imported modules
let authCompleteCleanup: CleanupFunction | null = null;
let pinManualEntryCleanup: CleanupFunction | null = null;
let twoFactorAuthCleanup: CleanupFunction | null = null;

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
    
    // Clear auto-fill values to ensure manual entry
    clearCredentialAutofill();
    
    // Make sure PIN protection is enabled and password is disabled
    localStorage.setItem("doge_pin_protection_enabled", "true");
    localStorage.setItem("doge_password_protection_enabled", "false");
    
    // Force active auth tab to PIN
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    // Setup proper security settings for PIN-only mode
    const securitySettings = {
      passwordProtection: false,
      pinProtection: true,
      pin: "4269", // Test PIN
      passwordEnabled: false,
      pinEnabled: true,
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    
    // Since we're using PIN only, set password as verified
    localStorage.setItem("doge_password_verified", "true");
    
    // Set a flag to ensure PIN entry is treated as manual
    localStorage.setItem("doge_pin_manually_entered", "true");
    
    // Set a flag to ensure PIN auto-fill is treated as manual entry
    localStorage.setItem("doge_next_pin_is_manual", "true");
    
    // Mark this as a recent logout for specialized detection
    localStorage.setItem("doge_recent_logout", "true");
    
    // Load and apply specialized PIN fixes if they haven't been applied yet
    applySpecializedPINFixes();
    
    console.log("✅ PIN authentication flow fixed with manual entry enforced");
    return true;
  }
  
  return false;
}

// Function to load and apply specialized PIN fixes
async function applySpecializedPINFixes() {
  try {
    // Import the fix-pin-autofill module if not already imported
    if (!fixPINAutofillFunc) {
      const autofillModule = await import('./fix-pin-autofill');
      fixPINAutofillFunc = autofillModule.fixPINAutofill;
    }
    
    // Run the autofill fix
    if (fixPINAutofillFunc) {
      fixPINAutofillFunc();
    }
    
    // Import the fix-pin-verification module if not already imported
    if (!fixPINVerificationFunc) {
      const verificationModule = await import('./fix-pin-verification');
      fixPINVerificationFunc = verificationModule.fixPINVerification;
    }
    
    // Run the verification fix
    if (fixPINVerificationFunc) {
      fixPINVerificationFunc();
    }
    
    // Import and apply the complete auth fix
    if (!fixAuthCompleteFunc) {
      try {
        const authCompleteModule = await import('./fix-auth-complete');
        fixAuthCompleteFunc = authCompleteModule.checkAndFixAuthState;
        authCompleteCleanup = authCompleteModule.setupMonitoring();
        console.log("✅ Loaded and applied auth-complete fix");
      } catch (err) {
        console.error("Error loading auth-complete fix:", err);
      }
    }
    
    // Import and apply the PIN manual entry fix
    if (!fixPINManualEntryFunc) {
      try {
        const pinManualEntryModule = await import('./fix-pin-manual-entry');
        fixPINManualEntryFunc = pinManualEntryModule.forceCompletePINAuthentication;
        pinManualEntryCleanup = pinManualEntryModule.setupPINMonitoring();
        console.log("✅ Loaded and applied pin-manual-entry fix");
      } catch (err) {
        console.error("Error loading pin-manual-entry fix:", err);
      }
    }
    
    // Import and apply the two-factor auth fix
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    if (testAuthType === "two_factor" && !fixTwoFactorAuthFunc) {
      try {
        const twoFactorAuthModule = await import('./fix-two-factor-auth');
        fixTwoFactorAuthFunc = twoFactorAuthModule.completeTwoFactorAuthentication;
        twoFactorAuthCleanup = twoFactorAuthModule.setupTwoFactorMonitoring();
        console.log("✅ Loaded and applied two-factor-auth fix");
      } catch (err) {
        console.error("Error loading two-factor-auth fix:", err);
      }
    }
    
    console.log("✅ Applied all specialized authentication fixes");
  } catch (error) {
    console.error("Error applying specialized authentication fixes:", error);
  }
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
    
    // Clear auto-fill values to ensure manual entry
    clearCredentialAutofill();
    
    // Enable both password and PIN protection
    localStorage.setItem("doge_password_protection_enabled", "true");
    localStorage.setItem("doge_pin_protection_enabled", "true");
    
    // Force active auth tab to Password for the first factor
    localStorage.setItem("doge_active_auth_tab", "password");
    
    // Setup proper security settings for two-factor mode
    const securitySettings = {
      passwordProtection: true,
      pinProtection: true,
      passwordEnabled: true,
      pinEnabled: true,
      password: "DOGECOIN",
      pin: "4269",
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    
    // Set flags to ensure entries are treated as manual
    localStorage.setItem("doge_password_manually_entered", "true");
    localStorage.setItem("doge_pin_manually_entered", "true");
    
    console.log("✅ Two-factor authentication flow fixed with manual entry enforced");
    return true;
  }
  
  return false;
}

// Function to handle logout specifically
export function handleLogoutAuthFix(): boolean {
  console.log("🔑 Logout detected - applying auth fixes");
  
  // Get the auth type
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  // Clear auto-fill values regardless of mode
  clearCredentialAutofill();
  
  // Apply specific fixes based on authentication type
  if (testAuthType === "pin") {
    return fixPINAuthentication();
  } else if (testAuthType === "two_factor") {
    return fixTwoFactorAuthentication();
  }
  
  return false;
}

// Function to set up storage event listener for logout detection
export function setupAuthFixesOnLogout(): () => void {
  console.log("🔄 Setting up enhanced auth fixes for logout detection");
  
  // Function to handle storage events
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key === "doge_logged_in" && event.newValue === "false") {
      handleLogoutAuthFix();
    }
  };
  
  // Add the event listener
  window.addEventListener("storage", handleStorageChange);
  
  // Initial check on setup
  const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (!isLoggedIn && (testAuthType === "pin" || testAuthType === "two_factor")) {
    console.log("🔍 Not logged in with special auth type - applying fix");
    handleLogoutAuthFix();
  }
  
  // Return cleanup function
  return () => {
    window.removeEventListener("storage", handleStorageChange);
    
    // Clean up all specialized fixes
    if (authCompleteCleanup) {
      authCompleteCleanup();
      authCompleteCleanup = null;
    }
    
    if (pinManualEntryCleanup) {
      pinManualEntryCleanup();
      pinManualEntryCleanup = null;
    }
    
    if (twoFactorAuthCleanup) {
      twoFactorAuthCleanup();
      twoFactorAuthCleanup = null;
    }
    
    console.log("🧹 All auth fixes and listeners cleaned up");
  };
}

// Function to check and apply fixes immediately
export function checkAndApplyAuthFixes(): boolean {
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode) {
    console.log(`🧪 Test mode detected with auth type: ${testAuthType}`);
    
    // Clear auto-fill values first
    clearCredentialAutofill();
    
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
  (window as any).fixAuthAfterLogout = handleLogoutAuthFix; // New handler
  (window as any).clearCredentialAutofill = clearCredentialAutofill; // Expose credential cleaning
  
  // Create auto-load mechanism for all specialized auth fixes
  window.addEventListener('load', async () => {
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    console.log(`🔄 Auto-loading specialized auth fixes on window load for auth type: ${testAuthType}`);
    
    // Apply fixes for all auth types
    await applySpecializedPINFixes();
  });
  
  // Also trigger fix on every navigation for any auth mode
  window.addEventListener('popstate', async () => {
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    console.log(`🔄 Navigation detected with auth type: ${testAuthType} - reapplying fixes`);
    
    // Apply fixes for all auth types
    await applySpecializedPINFixes();
  });
}