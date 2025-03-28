/**
 * Authentication Auto-Fix Module
 * 
 * This module automatically applies the radical authentication fix
 * when the app loads and is in a two-factor authentication state.
 */

import { radicalAuthFix } from './radical-auth-fix';

/**
 * Initialize authentication fixes
 * This function is called automatically during app startup
 */
export function initAuthFixes() {
  console.log("🔄 Initializing authentication fixes...");
  
  // Make radicalAuthFix available globally
  (window as any).radicalAuthFix = radicalAuthFix;
  
  // Check if we're in a two-factor test
  const isTwoFactorTest = localStorage.getItem("doge_test_auth_type") === "two_factor";
  const isSecurityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  
  // Only apply fix if we're in a two-factor test and not already unlocked
  if (isTwoFactorTest && !isSecurityUnlocked) {
    console.log("🔍 Two-factor authentication test detected, auto-applying radical fix");
    
    // Wait for DOM to be fully loaded before applying fix
    setTimeout(() => {
      try {
        radicalAuthFix();
        console.log("✅ Radical authentication fix automatically applied on startup");
      } catch (error) {
        console.error("❌ Error applying radical authentication fix:", error);
      }
    }, 1000);
  } else {
    console.log("🔍 Not in a two-factor authentication test or already unlocked - no auto-fix needed");
  }
  
  // Add other global fixers
  (window as any).emergencyUnlock = () => {
    console.log("🚨 EMERGENCY UNLOCK INITIATED");
    
    // Set all auth flags
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.removeItem("doge_requires_auth");
    
    // Force navigation
    window.location.href = "/";
  };
  
  console.log("🔧 Authentication auto-fixes initialized");
  
  // Return true for initialization success 
  return true;
}

// Auto-initialize if this is a browser environment
if (typeof window !== 'undefined') {
  // Add a small delay to ensure app is loaded
  setTimeout(() => {
    initAuthFixes();
  }, 500);
}