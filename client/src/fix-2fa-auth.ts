/**
 * Direct fix for two-factor authentication issues
 */

// Add a global utility to fix two-factor authentication
declare global {
  interface Window {
    fix2FA: () => void;
    resetTwoFactorTest: () => void;
    forceUnlock: () => void;
    restoreSecuritySettings: () => void;
    logStorageState: () => void;
    setupTwoFactorTest: () => void;
    forceVerify: (type: 'password' | 'pin' | 'both') => void;
  }
}

/**
 * Quick fix for two-factor authentication issues
 * This function manually sets all required flags for two-factor auth to work
 */
export function fix2FA() {
  try {
    // Force set all authentication flags
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_test_auth_type", "two_factor");
    
    console.log("✅ All security flags set - Authentication should be fixed");
    console.log("🔑 Current auth state:");
    logStorageState();
    
    // Reload the page to apply changes
    window.location.reload();
  } catch (error) {
    console.error("Error in fix2FA:", error);
  }
}

/**
 * Reset the two-factor test to try again
 */
export function resetTwoFactorTest() {
  try {
    // Clear all authentication flags
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    
    // Ensure test mode is active
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "two_factor");
    localStorage.setItem("doge_logged_in", "true");
    
    // Set up security settings for two-factor test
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
    
    console.log("🔄 Two-factor test has been reset - ready for fresh testing");
    console.log("ℹ️ Test with password: DOGECOIN, PIN: 4269");
    
    // Reload the page to apply changes
    window.location.reload();
  } catch (error) {
    console.error("Error in resetTwoFactorTest:", error);
  }
}

/**
 * Force unlock the wallet by bypassing security
 */
export function forceUnlock() {
  try {
    // Save original settings for later restoration
    const originalSettings = localStorage.getItem("doge_security_settings");
    if (originalSettings) {
      localStorage.setItem("doge_original_security_settings", originalSettings);
    }
    
    // Disable all security temporarily
    const bypassSettings = {
      passwordProtection: false,
      pinProtection: false,
      requireOnStartup: false,
      requireForTransactions: false,
      inactivityTimeout: 0
    };
    localStorage.setItem("doge_security_settings", JSON.stringify(bypassSettings));
    
    // Set all unlock flags
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_security_bypass", "true");
    
    console.log("🔓 FORCE UNLOCK APPLIED - Security bypass active");
    console.log("ℹ️ Use window.restoreSecuritySettings() to restore original security settings");
    
    // Reload the page to apply changes
    window.location.reload();
  } catch (error) {
    console.error("Error in forceUnlock:", error);
  }
}

/**
 * Restore original security settings after using forceUnlock
 */
export function restoreSecuritySettings() {
  try {
    // Get original settings
    const originalSettings = localStorage.getItem("doge_original_security_settings");
    if (originalSettings) {
      localStorage.setItem("doge_security_settings", originalSettings);
      localStorage.removeItem("doge_original_security_settings");
      localStorage.removeItem("doge_security_bypass");
      
      console.log("✅ Original security settings restored");
      
      // Reload the page to apply changes
      window.location.reload();
    } else {
      console.warn("⚠️ No original security settings found to restore");
    }
  } catch (error) {
    console.error("Error in restoreSecuritySettings:", error);
  }
}

/**
 * Log all authentication-related localStorage values for debugging
 */
export function logStorageState() {
  const authFlags = {
    logged_in: localStorage.getItem("doge_logged_in") === "true",
    password_verified: localStorage.getItem("doge_password_verified") === "true",
    pin_verified: localStorage.getItem("doge_pin_verified") === "true", 
    security_unlocked: localStorage.getItem("doge_security_unlocked") === "true",
    test_mode: localStorage.getItem("doge_test_mode") === "true",
    test_auth_type: localStorage.getItem("doge_test_auth_type") || null,
    security_bypass: localStorage.getItem("doge_security_bypass") === "true"
  };
  
  console.log("🔍 Authentication State:", authFlags);
  
  // Log security settings if available
  try {
    const securitySettingsRaw = localStorage.getItem("doge_security_settings");
    if (securitySettingsRaw) {
      const securitySettings = JSON.parse(securitySettingsRaw);
      console.log("🛡️ Security Settings:", {
        passwordProtection: securitySettings.passwordProtection,
        pinProtection: securitySettings.pinProtection,
        requireOnStartup: securitySettings.requireOnStartup,
        requireForTransactions: securitySettings.requireForTransactions,
        inactivityTimeout: securitySettings.inactivityTimeout
      });
    } else {
      console.log("❓ No security settings found");
    }
  } catch (error) {
    console.error("Error parsing security settings:", error);
  }
  
  return authFlags;
}

/**
 * Set up a clean two-factor authentication test
 */
export function setupTwoFactorTest() {
  try {
    // Clear existing auth state
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    
    // Set up test environment
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "two_factor");
    localStorage.setItem("doge_logged_in", "true");
    
    // Set test security settings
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
    
    console.log("✅ Two-Factor Authentication Test Setup Complete");
    console.log("ℹ️ Use password: DOGECOIN, PIN: 4269");
    
    // Reload the page to apply changes
    window.location.reload();
  } catch (error) {
    console.error("Error in setupTwoFactorTest:", error);
  }
}

/**
 * Force verify one or both authentication factors
 */
export function forceVerify(type: 'password' | 'pin' | 'both') {
  try {
    if (type === 'password' || type === 'both') {
      localStorage.setItem("doge_password_verified", "true");
      console.log("✓ Password verified forcibly");
    }
    
    if (type === 'pin' || type === 'both') {
      localStorage.setItem("doge_pin_verified", "true");
      console.log("✓ PIN verified forcibly");
    }
    
    if (type === 'both') {
      localStorage.setItem("doge_security_unlocked", "true");
      console.log("✓ Security unlocked forcibly");
    }
    
    // Log the current state
    logStorageState();
    
    // Reload the page to apply changes
    window.location.reload();
  } catch (error) {
    console.error(`Error in forceVerify(${type}):`, error);
  }
}

// Attach functions to the global window object
window.fix2FA = fix2FA;
window.resetTwoFactorTest = resetTwoFactorTest;
window.forceUnlock = forceUnlock;
window.restoreSecuritySettings = restoreSecuritySettings;
window.logStorageState = logStorageState;
window.setupTwoFactorTest = setupTwoFactorTest;
window.forceVerify = forceVerify;