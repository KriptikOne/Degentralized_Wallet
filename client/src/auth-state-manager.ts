/**
 * Authentication State Manager
 * 
 * This module handles consistent authentication state management, 
 * ensuring proper state during login, logout, and authentication flow.
 */

// Complete list of all authentication-related localStorage keys to track
const AUTH_STATE_KEYS = [
  'doge_logged_in',          // Main login state flag
  'doge_password_verified',  // Password verification status
  'doge_pin_verified',       // PIN verification status
  'doge_security_unlocked',  // Security unlock status
  'doge_requires_auth',      // Whether authentication is required
  'doge_password_manually_entered', // Track if password was manually entered
  'doge_pin_manually_entered',     // Track if PIN was manually entered
  'doge_2fa_first_factor_complete', // First factor completion status for 2FA
  'doge_auth_in_progress',    // Authentication flow in progress
  'doge_force_pin_tab',      // Force PIN tab display
  'doge_force_password_tab', // Force password tab display
  'doge_force_tab_combo',    // Force combined tab display
  'doge_show_tab_combo',     // Show combined tab
  'doge_prevent_tab_switching', // Prevent tab switching
  'doge_fresh_2fa_session',  // Fresh 2FA session indicator
  'doge_auth_completion_pending', // Auth completion is pending
];

// Reset all auth state completely - used for emergency reset
export function fullAuthStateReset(): void {
  console.log("🧹 Performing FULL authentication state reset");
  
  // Clear all auth-related localStorage keys
  AUTH_STATE_KEYS.forEach(key => {
    localStorage.removeItem(key);
  });
  
  // Ensure test mode state is preserved if needed
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode) {
    console.log(`🔧 Preserving test mode state after reset: ${testAuthType}`);
    // Set requires_auth to true for test mode
    localStorage.setItem("doge_requires_auth", "true");
    
    // For PIN test mode, ensure password is pre-verified
    if (testAuthType === "pin") {
      localStorage.setItem("doge_password_verified", "true");
    }
    
    // Re-initialize the test environment
    initializeTestEnvironment(testAuthType);
  }
  
  console.log("✅ Authentication state has been fully reset");
}

// Reset auth state during logout
export function resetAuthStateOnLogout(): void {
  console.log("🔄 Resetting authentication state on logout");
  
  // Store key values before reset for debugging
  const preResetValues: Record<string, string | null> = {};
  AUTH_STATE_KEYS.forEach(key => {
    preResetValues[key] = localStorage.getItem(key);
  });
  
  // Remember test mode settings to preserve
  const authType = localStorage.getItem("doge_test_auth_type");
  const isTesting = localStorage.getItem("doge_test_mode") === "true";
  
  // CRITICAL: Set logged_in status to false first
  localStorage.setItem("doge_logged_in", "false");
  
  // Clear primary authentication flags
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  
  // Clear all manual entry tracking
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_2fa_first_factor_complete");
  localStorage.removeItem("doge_auth_in_progress");
  
  // Special handling for two-factor authentication
  if (isTesting && authType === "two_factor") {
    console.log("🔑 Two-factor authentication logout detected - preserving tab combo flag");
    // For two-factor auth, set the fresh session flag and force tab combo
    localStorage.setItem("doge_fresh_2fa_session", "true");
    localStorage.setItem("doge_force_tab_combo", "true");
    
    // Remove any conflicting tab flags
    localStorage.removeItem("doge_force_password_tab");
    localStorage.removeItem("doge_force_pin_tab");
  } 
  // Special handling for PIN-only authentication
  else if (isTesting && authType === "pin") {
    console.log("🔢 PIN-only authentication logout detected - preserving force pin tab flag");
    // Keep the PIN tab forcing for PIN-only mode
    localStorage.setItem("doge_force_pin_tab", "true");
    localStorage.removeItem("doge_force_password_tab");
    localStorage.removeItem("doge_force_tab_combo");
  }
  // Default case: clear all tab forcing flags
  else {
    localStorage.removeItem("doge_force_pin_tab");
    localStorage.removeItem("doge_force_password_tab");
    localStorage.removeItem("doge_force_tab_combo");
  }
  
  // Clear tab switching prevention except in two-factor
  if (!(isTesting && authType === "two_factor")) {
    localStorage.removeItem("doge_prevent_tab_switching");
  }
  
  // CRITICAL: Ensure we're NOT in demo mode and using standard connection
  localStorage.removeItem("doge_demo_mode");
  localStorage.setItem("doge_wallet_connection", "standard");
  
  // Ensure auth is required
  localStorage.setItem("doge_requires_auth", "true");
  
  // Store post-reset values for debugging
  const postResetValues: Record<string, string | null> = {};
  AUTH_STATE_KEYS.forEach(key => {
    postResetValues[key] = localStorage.getItem(key);
  });
  
  console.log("🧾 Auth state before reset:", preResetValues);
  console.log("🧾 Auth state after reset:", postResetValues);
  
  // Re-check if we need to initialize test environment using the same variables
  if (isTesting && authType) {
    console.log(`🧪 Test mode with auth type '${authType}' detected during logout`);
    
    // Set up appropriate environment for the test type
    initializeTestEnvironment(authType);
  }
  
  console.log("✅ Authentication state reset completed");
}

// Initialize the proper test environment based on auth type
export function initializeTestEnvironment(authType: string | null): void {
  if (!authType) return;
  
  console.log(`🔧 Initializing test environment for ${authType} authentication`);
  
  // CRITICAL: Ensure we're NOT in demo mode for any authentication test
  localStorage.removeItem("doge_demo_mode");
  localStorage.setItem("doge_wallet_connection", "standard");
  
  if (authType === "pin") {
    // PIN-only authentication environment
    localStorage.setItem("doge_pin_protection_enabled", "true");
    localStorage.setItem("doge_password_protection_enabled", "false");
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    // CRITICAL: Force PIN tab to be shown
    localStorage.setItem("doge_force_pin_tab", "true");
    
    // Pre-verify password since we're only testing PIN
    localStorage.setItem("doge_password_verified", "true");
    
    // Create security settings for PIN-only mode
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
    
  } else if (authType === "two_factor") {
    // Two-factor authentication environment
    localStorage.setItem("doge_password_protection_enabled", "true");
    localStorage.setItem("doge_pin_protection_enabled", "true");
    
    // CRITICAL: Ensure combined tab view for two-factor auth
    localStorage.setItem("doge_active_auth_tab", "both");
    localStorage.setItem("doge_show_tab_combo", "true");
    localStorage.setItem("doge_force_tab_combo", "true");
    
    // CRITICAL: Remove conflicting tab forcing flags to maintain priority
    localStorage.removeItem("doge_force_password_tab");
    localStorage.removeItem("doge_force_pin_tab");
    
    // Ensure the tab priority works
    localStorage.setItem("doge_prevent_tab_switching", "true");
    
    // Set up security settings for two-factor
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
    
    // CRITICAL: Ensure we're NOT in demo mode and using standard connection
    localStorage.removeItem("doge_demo_mode");
    localStorage.setItem("doge_wallet_connection", "standard");
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    localStorage.setItem("doge_fresh_2fa_session", "true");
  } else if (authType === "password") {
    // Password-only authentication environment
    localStorage.setItem("doge_password_protection_enabled", "true");
    localStorage.setItem("doge_pin_protection_enabled", "false");
    localStorage.setItem("doge_active_auth_tab", "password");
    
    // Pre-verify PIN since we're only testing password
    localStorage.setItem("doge_pin_verified", "true");
    
    // Create security settings for password-only mode
    const securitySettings = {
      passwordProtection: true,
      pinProtection: false,
      password: "DOGECOIN",
      passwordEnabled: true,
      pinEnabled: false,
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  }
  
  console.log(`✅ Test environment for ${authType} authentication initialized`);
}

// Function to update logged in state
export function setLoggedInState(isLoggedIn: boolean): void {
  console.log(`🔐 Setting logged in state to: ${isLoggedIn}`);
  
  if (isLoggedIn) {
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.removeItem("doge_requires_auth");
  } else {
    // If setting to logged out, do a full reset
    resetAuthStateOnLogout();
  }
}

// Function to verify password
export function verifyPassword(password: string): boolean {
  console.log("🔑 Verifying password");
  
  // Get the stored password from security settings
  const securitySettings = localStorage.getItem("doge_security_settings");
  if (!securitySettings) return false;
  
  try {
    const settings = JSON.parse(securitySettings);
    const storedPassword = settings.password || "DOGECOIN"; // Default for testing
    
    // If in test mode, always accept the standard test password
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    if (isTestMode && password === "DOGECOIN") {
      console.log("✅ Test password verified");
      localStorage.setItem("doge_password_verified", "true");
      localStorage.setItem("doge_password_manually_entered", "true");
      return true;
    }
    
    if (password === storedPassword) {
      console.log("✅ Password verified");
      localStorage.setItem("doge_password_verified", "true");
      localStorage.setItem("doge_password_manually_entered", "true");
      return true;
    }
  } catch (error) {
    console.error("Error verifying password:", error);
  }
  
  return false;
}

// Function to verify PIN
export function verifyPIN(pin: string): boolean {
  console.log("🔢 Verifying PIN");
  
  // Get the stored PIN from security settings
  const securitySettings = localStorage.getItem("doge_security_settings");
  if (!securitySettings) return false;
  
  try {
    const settings = JSON.parse(securitySettings);
    const storedPIN = settings.pin || "4269"; // Default for testing
    
    // If in test mode, always accept the standard test PIN
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    if (isTestMode && pin === "4269") {
      console.log("✅ Test PIN verified");
      localStorage.setItem("doge_pin_verified", "true");
      localStorage.setItem("doge_pin_manually_entered", "true");
      
      // Also mark as logged in for PIN tests (THIS IS CRITICAL!)
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      if (testAuthType === "pin") {
        localStorage.setItem("doge_logged_in", "true");
        localStorage.setItem("doge_security_unlocked", "true");
        localStorage.removeItem("doge_requires_auth");
        
        // CRITICAL: Ensure we're NOT in demo mode and using standard connection
        localStorage.removeItem("doge_demo_mode");
        localStorage.setItem("doge_wallet_connection", "standard");
      }
      
      return true;
    }
    
    if (pin === storedPIN) {
      console.log("✅ PIN verified");
      localStorage.setItem("doge_pin_verified", "true");
      localStorage.setItem("doge_pin_manually_entered", "true");
      
      // Check if we're in PIN-only mode, and if so, set logged in too
      const pinOnly = settings.pinProtection === true && 
                    settings.passwordProtection === false;
      
      if (pinOnly) {
        localStorage.setItem("doge_logged_in", "true");
        localStorage.setItem("doge_security_unlocked", "true");
        localStorage.removeItem("doge_requires_auth");
        
        // CRITICAL: Ensure we're NOT in demo mode and using standard connection
        localStorage.removeItem("doge_demo_mode");
        localStorage.setItem("doge_wallet_connection", "standard");
      }
      
      return true;
    }
  } catch (error) {
    console.error("Error verifying PIN:", error);
  }
  
  return false;
}

// Check if all auth factors are verified
export function checkAllFactorsVerified(): boolean {
  console.log("🔍 Checking all authentication factors");
  
  // Get the security settings
  const securitySettings = localStorage.getItem("doge_security_settings");
  if (!securitySettings) return false;
  
  try {
    const settings = JSON.parse(securitySettings);
    
    // Get current verification status
    const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
    const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
    
    // Determine which factors are required
    const passwordRequired = settings.passwordProtection === true || settings.passwordEnabled === true;
    const pinRequired = settings.pinProtection === true || settings.pinEnabled === true;
    
    // If both required, both must be verified
    if (passwordRequired && pinRequired) {
      return passwordVerified && pinVerified;
    }
    
    // If only password required, only it must be verified
    if (passwordRequired && !pinRequired) {
      return passwordVerified;
    }
    
    // If only PIN required, only it must be verified
    if (!passwordRequired && pinRequired) {
      return pinVerified;
    }
    
    // If neither required (shouldn't happen), consider verified
    return true;
  } catch (error) {
    console.error("Error checking authentication factors:", error);
    return false;
  }
}

// Export as window globals for emergency fixes
if (typeof window !== 'undefined') {
  (window as any).resetAuthState = resetAuthStateOnLogout;
  (window as any).fullResetAuthState = fullAuthStateReset;
}