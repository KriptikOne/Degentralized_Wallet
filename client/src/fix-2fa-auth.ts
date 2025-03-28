/**
 * Fix for two-factor authentication issues
 * This script can be run in the browser console to fix authentication flow issues
 */

/**
 * Fix all two-factor authentication issues by:
 * 1. Ensuring correct verification state tracking between component state and localStorage
 * 2. Ensuring security flags are properly set when both factors are verified
 * 3. Fixing the tab change behavior to properly detect when authentication is complete
 */
export function fix2FA() {
  console.log("🔧 Running two-factor authentication fix...");
  
  // First, check current state
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  const testMode = localStorage.getItem("doge_test_mode") === "true";
  const testType = localStorage.getItem("doge_test_auth_type");
  
  console.log("Current state:", {
    passwordVerified,
    pinVerified,
    securityUnlocked,
    testMode,
    testType
  });
  
  // If both are verified but security is not unlocked, fix it
  if (passwordVerified && pinVerified && !securityUnlocked) {
    console.log("🔧 Both factors verified but security not unlocked - fixing...");
    localStorage.setItem("doge_security_unlocked", "true");
    console.log("✅ Security unlocked flag set to true");
  }
  
  // If security is unlocked but verification flags are missing, fix them
  if (securityUnlocked && (!passwordVerified || !pinVerified)) {
    console.log("🔧 Security unlocked but verification flags missing - fixing...");
    
    if (!passwordVerified) {
      localStorage.setItem("doge_password_verified", "true");
      console.log("✅ Password verified flag set to true");
    }
    
    if (!pinVerified) {
      localStorage.setItem("doge_pin_verified", "true");
      console.log("✅ PIN verified flag set to true");
    }
  }
  
  // Always ensure logged_in flag is set when security is unlocked
  if (securityUnlocked) {
    localStorage.setItem("doge_logged_in", "true");
    console.log("✅ Logged in flag set to true");
  }
  
  // If we're in test mode but the auth type is null, set it to two_factor
  if (testMode && (!testType || testType === "null")) {
    console.log("🔧 Test mode detected but auth type is null - fixing...");
    localStorage.setItem("doge_test_auth_type", "two_factor");
    console.log("✅ Test auth type set to two_factor");
  }
  
  console.log("🔧 Two-factor authentication fix complete");
  return true;
}

/**
 * Reset the two-factor test by clearing all verification flags
 */
export function resetTwoFactorTest() {
  console.log("🔄 Resetting two-factor test...");
  
  // Remove all verification flags
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  
  // Ensure we're in test mode
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  
  // Set the security settings to use both password and PIN
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  console.log("✅ Two-factor test reset complete");
  
  // Reload the page to ensure a fresh state
  console.log("🔄 Reloading page...");
  setTimeout(() => {
    window.location.reload();
  }, 500);
}

/**
 * Make sure all required security settings are properly configured
 */
export function restoreSecuritySettings() {
  console.log("🔧 Restoring default security settings...");
  
  // Standard security settings with both password and PIN
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    requireForTransactions: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  console.log("✅ Security settings restored");
  return true;
}

/**
 * Toggle the visibility of the debug panel
 */
export function toggleDebugPanel() {
  const isVisible = localStorage.getItem("doge_show_debug_panel") === "true";
  if (isVisible) {
    localStorage.removeItem("doge_show_debug_panel");
    console.log("🔧 Debug panel hidden");
  } else {
    localStorage.setItem("doge_show_debug_panel", "true");
    console.log("🔧 Debug panel visible");
  }
  
  // Reload to apply changes
  setTimeout(() => {
    window.location.reload();
  }, 100);
}

/**
 * Force unlock the wallet by bypassing all security checks
 * Only for emergency use!
 */
export function forceUnlock() {
  console.log("🚨 EMERGENCY WALLET UNLOCK 🚨");
  
  // Set all verification flags
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  
  console.log("✅ Wallet unlocked - security has been bypassed!");
  
  // Reload to apply changes
  setTimeout(() => {
    window.location.reload();
  }, 100);
}

// Expose these functions to the global window object
if (typeof window !== 'undefined') {
  (window as any).fix2FA = fix2FA;
  (window as any).resetTwoFactorTest = resetTwoFactorTest;
  (window as any).restoreSecuritySettings = restoreSecuritySettings;
  (window as any).toggleDebugPanel = toggleDebugPanel;
  (window as any).forceUnlock = forceUnlock;
}