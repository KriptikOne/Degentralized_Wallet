/**
 * Authentication State Cleanup Utility
 * 
 * This utility provides thorough cleanup of authentication state
 * to ensure proper handling of authentication flows after logout.
 * 
 * It addresses issues where authentication flags were persisting
 * between sessions, particularly affecting PIN and two-factor authentication.
 */

/**
 * Cleans up all authentication state flags
 * This is more thorough than just removing a few keys
 */
export function cleanupAuthState(): void {
  console.log("🧹 Performing thorough authentication state cleanup");
  
  // Authentication state flags
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_two_factor_in_progress");
  localStorage.removeItem("doge_two_factor_completed");
  
  // Clear session storage flags as well
  sessionStorage.removeItem("doge_password_verified");
  sessionStorage.removeItem("doge_pin_verified");
  sessionStorage.removeItem("doge_password_manually_entered");
  sessionStorage.removeItem("doge_pin_manually_entered");
  sessionStorage.removeItem("doge_two_factor_in_progress");
  sessionStorage.removeItem("doge_two_factor_completed");
  
  // Security flags
  localStorage.setItem("doge_security_unlocked", "false");
  localStorage.setItem("doge_requires_auth", "true");
  
  // PIN verification specific flags
  localStorage.removeItem("doge_pin_verification_attempts");
  localStorage.removeItem("doge_pin_verification_timeout");
  localStorage.removeItem("doge_pin_verification_locked");
  sessionStorage.removeItem("doge_pin_verification_attempts");
  sessionStorage.removeItem("doge_pin_verification_timeout");
  sessionStorage.removeItem("doge_pin_verification_locked");
  
  // Tab state cleanup
  localStorage.removeItem("doge_auth_tab_switched");
  sessionStorage.removeItem("doge_auth_tab_switched");
  
  // Temporary auth flow flags
  localStorage.removeItem("doge_auth_flow_step");
  localStorage.removeItem("doge_auth_flow_completed");
  sessionStorage.removeItem("doge_auth_flow_step");
  sessionStorage.removeItem("doge_auth_flow_completed");
  
  // Auto verification flags (potentially problematic for security)
  localStorage.removeItem("doge_auto_verify_password");
  localStorage.removeItem("doge_auto_verify_pin");
  sessionStorage.removeItem("doge_auto_verify_password");
  sessionStorage.removeItem("doge_auto_verify_pin");
  
  console.log("✅ Authentication state cleanup completed");
}

/**
 * Deeply cleans all authentication state and completely resets the app
 * This is more aggressive than cleanupAuthState() and should be used
 * as a last resort for stubborn authentication issues
 */
export function deepCleanAuthState(): void {
  console.log("🧨 Performing deep authentication state cleanup");
  
  // First do a standard cleanup
  cleanupAuthState();
  
  // Then more aggressive cleanup
  localStorage.setItem("doge_logged_in", "false");
  
  // Protection settings
  localStorage.removeItem("doge_password_protection_enabled");
  localStorage.removeItem("doge_pin_protection_enabled");
  
  // Active tab state
  localStorage.removeItem("doge_active_auth_tab");
  sessionStorage.removeItem("doge_active_auth_tab");
  
  // Device-specific security state
  localStorage.removeItem("doge_device_verified");
  localStorage.removeItem("doge_device_trusted");
  sessionStorage.removeItem("doge_device_verified");
  sessionStorage.removeItem("doge_device_trusted");
  
  // Any session tokens
  localStorage.removeItem("doge_auth_token");
  sessionStorage.removeItem("doge_auth_token");
  
  console.log("🔥 Deep authentication state cleanup completed");
}

// Register global handler for easy access
(window as any).cleanupAuthState = cleanupAuthState;
(window as any).deepCleanAuthState = deepCleanAuthState;