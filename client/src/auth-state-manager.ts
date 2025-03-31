/**
 * Auth State Manager
 * 
 * This module provides comprehensive management of authentication state
 * across different authentication modes: password-only, PIN-only, and two-factor.
 * It handles proper state initialization, verification, and cleanup
 * for consistent authentication flows.
 */

// Constants
const AUTH_STORAGE_KEYS = {
  // Mode flags
  TEST_MODE: 'doge_test_mode',
  DEMO_MODE: 'doge_demo_mode',
  TEST_AUTH_TYPE: 'doge_test_auth_type',
  WALLET_CONNECTION: 'doge_wallet_connection',
  
  // Auth state
  LOGGED_IN: 'doge_logged_in',
  REQUIRES_AUTH: 'doge_requires_auth',
  PASSWORD_VERIFIED: 'doge_password_verified',
  PIN_VERIFIED: 'doge_pin_verified',
  SECURITY_UNLOCKED: 'doge_security_unlocked',
  
  // Protection settings
  PASSWORD_PROTECTION_ENABLED: 'doge_password_protection_enabled',
  PIN_PROTECTION_ENABLED: 'doge_pin_protection_enabled',
  SECURITY_SETTINGS: 'doge_security_settings',
  
  // Tab control
  ACTIVE_AUTH_TAB: 'doge_active_auth_tab',
  FORCE_PASSWORD_TAB: 'doge_force_password_tab',
  FORCE_PIN_TAB: 'doge_force_pin_tab',
  FORCE_TAB_COMBO: 'doge_force_tab_combo',
  SHOW_TAB_COMBO: 'doge_show_tab_combo',
  PREVENT_TAB_SWITCHING: 'doge_prevent_tab_switching',
  
  // Two-factor flags
  FRESH_2FA_SESSION: 'doge_fresh_2fa_session',
  FIRST_FACTOR_COMPLETE: 'doge_2fa_first_factor_complete',
  AUTH_IN_PROGRESS: 'doge_auth_in_progress',
  
  // Manual entry flags
  PASSWORD_MANUALLY_ENTERED: 'doge_password_manually_entered',
  PIN_MANUALLY_ENTERED: 'doge_pin_manually_entered'
};

// Auth Type Enum
export enum AuthType {
  PASSWORD = 'password',
  PIN = 'pin',
  TWO_FACTOR = 'two_factor'
}

// Interface for Security Settings
interface SecuritySettings {
  passwordProtection?: boolean;
  passwordEnabled?: boolean;
  pinProtection?: boolean;
  pinEnabled?: boolean;
  twoFactorEnabled?: boolean;
  password?: string;
  pin?: string;
  requireOnStartup?: boolean;
  autoLock?: boolean;
  inactivityTimeout?: number;
}

/**
 * Reset the authentication state completely
 * @param authType - Optional auth type to initialize state for
 */
export function resetAuthState(authType?: AuthType): void {
  console.log(`🧹 Resetting authentication state${authType ? ` for ${authType}` : ''}`);
  
  // Clear all verification flags
  localStorage.removeItem(AUTH_STORAGE_KEYS.PASSWORD_VERIFIED);
  localStorage.removeItem(AUTH_STORAGE_KEYS.PIN_VERIFIED);
  localStorage.removeItem(AUTH_STORAGE_KEYS.SECURITY_UNLOCKED);
  
  // Clear progress flags
  localStorage.removeItem(AUTH_STORAGE_KEYS.PASSWORD_MANUALLY_ENTERED);
  localStorage.removeItem(AUTH_STORAGE_KEYS.PIN_MANUALLY_ENTERED);
  localStorage.removeItem(AUTH_STORAGE_KEYS.FIRST_FACTOR_COMPLETE);
  localStorage.removeItem(AUTH_STORAGE_KEYS.AUTH_IN_PROGRESS);
  
  // Clear all tab force flags
  localStorage.removeItem(AUTH_STORAGE_KEYS.FORCE_PASSWORD_TAB);
  localStorage.removeItem(AUTH_STORAGE_KEYS.FORCE_PIN_TAB);
  localStorage.removeItem(AUTH_STORAGE_KEYS.FORCE_TAB_COMBO);
  localStorage.removeItem(AUTH_STORAGE_KEYS.SHOW_TAB_COMBO);
  localStorage.removeItem(AUTH_STORAGE_KEYS.PREVENT_TAB_SWITCHING);
  
  // Clear logged in state but preserve test state
  localStorage.removeItem(AUTH_STORAGE_KEYS.LOGGED_IN);
  localStorage.setItem(AUTH_STORAGE_KEYS.REQUIRES_AUTH, 'true');
  
  // Clear fresh session flag
  localStorage.removeItem(AUTH_STORAGE_KEYS.FRESH_2FA_SESSION);
  
  // If auth type is provided, initialize appropriate state
  if (authType) {
    initializeAuthState(authType);
  }
}

/**
 * Initialize the authentication state for a specific auth type
 * @param authType - The authentication type to initialize for
 */
export function initializeAuthState(authType: AuthType): void {
  console.log(`🔧 Initializing auth state for ${authType} mode`);
  
  // Get current mode information
  const isTestMode = localStorage.getItem(AUTH_STORAGE_KEYS.TEST_MODE) === 'true';
  const isDemoMode = localStorage.getItem(AUTH_STORAGE_KEYS.DEMO_MODE) === 'true';
  
  // Set the test auth type if in test mode
  if (isTestMode) {
    localStorage.setItem(AUTH_STORAGE_KEYS.TEST_AUTH_TYPE, authType);
  }
  
  // Set the wallet connection to standard for consistent behavior
  // This is important for PIN and two-factor auth to work properly
  localStorage.setItem(AUTH_STORAGE_KEYS.WALLET_CONNECTION, 'standard');
  
  // Different initialization based on auth type
  switch (authType) {
    case AuthType.PASSWORD:
      initializePasswordAuth();
      break;
    case AuthType.PIN:
      initializePINAuth();
      break;
    case AuthType.TWO_FACTOR:
      initializeTwoFactorAuth();
      break;
    default:
      console.error(`❌ Unknown auth type: ${authType}`);
  }
  
  // If in demo mode, make sure we're not showing real wallet
  if (isDemoMode) {
    localStorage.setItem(AUTH_STORAGE_KEYS.DEMO_MODE, 'true');
  }
}

/**
 * Initialize password-only authentication
 */
function initializePasswordAuth(): void {
  // Enable password protection, disable PIN
  localStorage.setItem(AUTH_STORAGE_KEYS.PASSWORD_PROTECTION_ENABLED, 'true');
  localStorage.setItem(AUTH_STORAGE_KEYS.PIN_PROTECTION_ENABLED, 'false');
  
  // Set active tab to password
  localStorage.setItem(AUTH_STORAGE_KEYS.ACTIVE_AUTH_TAB, 'password');
  
  // Setup security settings
  const securitySettings: SecuritySettings = {
    passwordProtection: true,
    passwordEnabled: true,
    pinProtection: false,
    pinEnabled: false,
    twoFactorEnabled: false,
    password: 'DOGECOIN', // Test password
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem(AUTH_STORAGE_KEYS.SECURITY_SETTINGS, JSON.stringify(securitySettings));
}

/**
 * Initialize PIN-only authentication
 */
function initializePINAuth(): void {
  // Disable password protection, enable PIN
  localStorage.setItem(AUTH_STORAGE_KEYS.PASSWORD_PROTECTION_ENABLED, 'false');
  localStorage.setItem(AUTH_STORAGE_KEYS.PIN_PROTECTION_ENABLED, 'true');
  
  // Set active tab to PIN
  localStorage.setItem(AUTH_STORAGE_KEYS.ACTIVE_AUTH_TAB, 'pin');
  
  // Setup security settings
  const securitySettings: SecuritySettings = {
    passwordProtection: false,
    pinProtection: true,
    pinEnabled: true,
    pin: '4269', // Test PIN
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem(AUTH_STORAGE_KEYS.SECURITY_SETTINGS, JSON.stringify(securitySettings));
  
  // Since we're using PIN only, set password as verified
  localStorage.setItem(AUTH_STORAGE_KEYS.PASSWORD_VERIFIED, 'true');
}

/**
 * Initialize two-factor authentication
 */
function initializeTwoFactorAuth(): void {
  // Enable both password and PIN protection
  localStorage.setItem(AUTH_STORAGE_KEYS.PASSWORD_PROTECTION_ENABLED, 'true');
  localStorage.setItem(AUTH_STORAGE_KEYS.PIN_PROTECTION_ENABLED, 'true');
  
  // Set active tab to both for combined view
  localStorage.setItem(AUTH_STORAGE_KEYS.ACTIVE_AUTH_TAB, 'both');
  localStorage.setItem(AUTH_STORAGE_KEYS.SHOW_TAB_COMBO, 'true');
  
  // Force the component to use the 'both' tab without switching
  localStorage.setItem(AUTH_STORAGE_KEYS.FORCE_TAB_COMBO, 'true');
  
  // Prevent tab switching until user completes an action
  localStorage.setItem(AUTH_STORAGE_KEYS.PREVENT_TAB_SWITCHING, 'true');
  
  // Setup security settings
  const securitySettings: SecuritySettings = {
    passwordProtection: true,
    passwordEnabled: true,
    pinProtection: true,
    pinEnabled: true,
    twoFactorEnabled: true,
    password: 'DOGECOIN', // Test password
    pin: '4269', // Test PIN
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem(AUTH_STORAGE_KEYS.SECURITY_SETTINGS, JSON.stringify(securitySettings));
  
  // Set a flag to indicate this is a fresh two-factor auth session
  localStorage.setItem(AUTH_STORAGE_KEYS.FRESH_2FA_SESSION, 'true');
}

/**
 * Check if all authentication factors are verified
 * @returns boolean indicating if all required factors are verified
 */
export function areAllFactorsVerified(): boolean {
  const passwordProtectionEnabled = localStorage.getItem(AUTH_STORAGE_KEYS.PASSWORD_PROTECTION_ENABLED) === 'true';
  const pinProtectionEnabled = localStorage.getItem(AUTH_STORAGE_KEYS.PIN_PROTECTION_ENABLED) === 'true';
  
  const passwordVerified = localStorage.getItem(AUTH_STORAGE_KEYS.PASSWORD_VERIFIED) === 'true';
  const pinVerified = localStorage.getItem(AUTH_STORAGE_KEYS.PIN_VERIFIED) === 'true';
  
  // Check based on enabled protections
  const passwordCheck = !passwordProtectionEnabled || passwordVerified;
  const pinCheck = !pinProtectionEnabled || pinVerified;
  
  return passwordCheck && pinCheck;
}

/**
 * Apply fixes for the authentication flow on logout
 * @returns true if fixes were applied, false otherwise
 */
export function applyAuthFixesOnLogout(): boolean {
  console.log("🔄 Applying auth fixes after logout");
  
  // Get the auth type
  const isTestMode = localStorage.getItem(AUTH_STORAGE_KEYS.TEST_MODE) === 'true';
  const testAuthType = localStorage.getItem(AUTH_STORAGE_KEYS.TEST_AUTH_TYPE);
  
  if (isTestMode && testAuthType) {
    console.log(`🔍 Test mode detected with auth type: ${testAuthType}`);
    
    // Reset auth state and initialize appropriate state
    if (testAuthType === AuthType.PIN) {
      resetAuthState(AuthType.PIN);
      return true;
    } else if (testAuthType === AuthType.TWO_FACTOR) {
      resetAuthState(AuthType.TWO_FACTOR);
      return true;
    } else if (testAuthType === AuthType.PASSWORD) {
      resetAuthState(AuthType.PASSWORD);
      return true;
    }
  }
  
  return false;
}

/**
 * Set up a storage event listener for logout detection
 * @returns A cleanup function to remove the listener
 */
export function setupLogoutDetection(): () => void {
  console.log("🔄 Setting up auth fixes for logout detection");
  
  // Function to handle storage events
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key === AUTH_STORAGE_KEYS.LOGGED_IN && event.newValue === 'false') {
      console.log("🔑 Logout detected - applying fixes");
      applyAuthFixesOnLogout();
    }
  };
  
  // Add the event listener
  window.addEventListener('storage', handleStorageChange);
  
  // Initial check on setup
  const isLoggedIn = localStorage.getItem(AUTH_STORAGE_KEYS.LOGGED_IN) === 'true';
  
  if (!isLoggedIn) {
    console.log("🔍 Not logged in - checking if fixes are needed");
    applyAuthFixesOnLogout();
  }
  
  // Return cleanup function
  return () => {
    window.removeEventListener('storage', handleStorageChange);
    console.log("🧹 Logout detection listener cleaned up");
  };
}

// Add global access for debugging
if (typeof window !== 'undefined') {
  (window as any).authStateManager = {
    resetAuthState,
    initializeAuthState,
    areAllFactorsVerified,
    applyAuthFixesOnLogout,
    setupLogoutDetection,
    AuthType
  };
}

// Export enums and types
export { AUTH_STORAGE_KEYS };
export type { SecuritySettings };