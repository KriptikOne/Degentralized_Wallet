/**
 * Enhanced Logout Functionality
 * 
 * Provides comprehensive logout functionality that ensures all authentication
 * flags are properly reset while preserving necessary user credentials.
 * 
 * This module handles:
 * 1. Complete cleanup of auth flags
 * 2. Preservation of necessary credentials
 * 3. Special handling for test/demo mode
 * 4. Proper triggering of the auth flow
 */

import { cleanupAuthState } from './auth-cleanup';

/**
 * Performs a complete logout with thorough state cleanup
 * 
 * @param redirectPath Optional path to redirect to after logout (pass null for no redirect)
 * @param preserveTestMode Whether to preserve test/demo mode settings
 */
export function performLogout(redirectPath: string | null = '/', preserveTestMode: boolean = false): void {
  console.log("🔒 Enhanced logout initiated");
  
  // Capture user credentials before logout to preserve them
  const username = localStorage.getItem("doge_username");
  const passwordHash = localStorage.getItem("doge_password_hash");
  const pin = localStorage.getItem("doge_pin");
  const securitySettings = localStorage.getItem("doge_security_settings");
  
  // Capture test mode settings if applicable
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  // Use auth cleanup utility to thoroughly clean auth state
  cleanupAuthState();
  
  // Always restore basic user credentials to allow future login
  if (username) localStorage.setItem("doge_username", username);
  if (passwordHash) localStorage.setItem("doge_password_hash", passwordHash);
  if (pin) localStorage.setItem("doge_pin", pin);
  if (securitySettings) localStorage.setItem("doge_security_settings", securitySettings);
  
  // Handle test/demo mode specifically if needed
  if (preserveTestMode && (isTestMode || isDemoMode)) {
    console.log("🧪 Preserving test/demo mode settings");
    
    // Restore test/demo mode flags
    if (isTestMode) localStorage.setItem("doge_test_mode", "true");
    if (isDemoMode) localStorage.setItem("doge_demo_mode", "true");
    
    // Restore standard test username
    localStorage.setItem("doge_username", "DeezNuts");
    
    // Restore test auth type if it exists
    if (testAuthType) {
      localStorage.setItem("doge_test_auth_type", testAuthType);
      
      // Setup proper initial auth tab based on auth type
      if (testAuthType === "password") {
        localStorage.setItem("doge_active_auth_tab", "password");
      } else if (testAuthType === "pin") {
        localStorage.setItem("doge_active_auth_tab", "pin");
      } else if (testAuthType === "two_factor") {
        // For two-factor, always start with password tab since it's the first step
        localStorage.setItem("doge_active_auth_tab", "password");
      }
      
      console.log(`🔄 Reset to test auth type: ${testAuthType}`);
    }
  }
  
  // Set logged out state
  localStorage.setItem("doge_logged_in", "false");
  localStorage.setItem("doge_security_unlocked", "false");
  localStorage.setItem("doge_requires_auth", "true");
  
  // Notify other components via storage event
  window.dispatchEvent(
    new StorageEvent("storage", {
      key: "doge_logged_in",
      newValue: "false"
    })
  );
  
  console.log("✅ Enhanced logout completed successfully");
  
  // Perform redirect if path is provided
  if (redirectPath) {
    setTimeout(() => {
      window.location.href = redirectPath;
    }, 100);
  }
}

// Register global handler for easy access
(window as any).performLogout = performLogout;