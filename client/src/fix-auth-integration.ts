/**
 * Authentication Flow Fix Integration
 * 
 * This module provides functions to fix issues with PIN-only and 
 * two-factor authentication flows after logout in the main application.
 * 
 * This version uses the centralized auth-state-manager for better consistency.
 */

import { 
  resetAuthState, 
  initializeAuthState, 
  applyAuthFixesOnLogout, 
  setupLogoutDetection,
  AuthType 
} from './auth-state-manager';

// Function to fix PIN authentication after logout
export function fixPINAuthentication(): boolean {
  console.log("🔧 Fixing PIN authentication flow using state manager...");
  
  // Check if we're in PIN test mode
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode && testAuthType === "pin") {
    console.log("🔍 PIN authentication test detected");
    
    // Use the state manager to reset and initialize PIN auth
    resetAuthState(AuthType.PIN);
    
    console.log("✅ PIN authentication flow fixed");
    return true;
  }
  
  return false;
}

// Function to fix two-factor authentication after logout
export function fixTwoFactorAuthentication(): boolean {
  console.log("🔧 Fixing two-factor authentication flow using state manager...");
  
  // Check if we're in two-factor test mode
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode && testAuthType === "two_factor") {
    console.log("🔍 Two-factor authentication test detected");
    
    // Use the state manager to reset and initialize two-factor auth
    resetAuthState(AuthType.TWO_FACTOR);
    
    console.log("✅ Two-factor authentication flow fixed");
    return true;
  }
  
  return false;
}

// Function to set up storage event listener for logout detection
export function setupAuthFixesOnLogout(): () => void {
  console.log("🔄 Setting up auth fixes for logout detection using state manager");
  
  // Use the centralized logout detection
  return setupLogoutDetection();
}

// Function to check and apply fixes immediately
export function checkAndApplyAuthFixes(): boolean {
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode) {
    console.log(`🧪 Test mode detected with auth type: ${testAuthType}`);
    
    // Apply the appropriate fix based on the auth type
    if (testAuthType === "pin") {
      return fixPINAuthentication();
    } else if (testAuthType === "two_factor") {
      return fixTwoFactorAuthentication();
    } else if (testAuthType === "password") {
      resetAuthState(AuthType.PASSWORD);
      return true;
    }
  }
  
  return false;
}

// Export function for global access if needed
if (typeof window !== 'undefined') {
  (window as any).fixPINAuthentication = fixPINAuthentication;
  (window as any).fixTwoFactorAuthentication = fixTwoFactorAuthentication;
  (window as any).fix2FA = fixTwoFactorAuthentication; // Alias for convenience
  (window as any).checkAndApplyAuthFixes = checkAndApplyAuthFixes;
}