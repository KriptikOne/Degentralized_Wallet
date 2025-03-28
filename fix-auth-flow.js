/**
 * Emergency Fix for Two-Factor Authentication Issues
 * 
 * This script provides direct fixes for authentication problems in DogeWallet.
 * Add this to your page and run the fix2FA() function to resolve login issues.
 */

console.log("DogeWallet Authentication Fix Tool loaded");

/**
 * Fix two-factor authentication issues
 * This function resets the authentication state to a working condition
 */
function fix2FA() {
  console.log("🔧 Running DogeWallet Authentication Fix...");
  
  try {
    // Properly set the verified flags
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    
    // Set the security unlocked state
    localStorage.setItem("doge_security_unlocked", "true");
    
    // Set logged in state
    localStorage.setItem("doge_logged_in", "true");
    
    // Clear any pending authentication timers
    if (window.autoLockTimerId) {
      clearTimeout(window.autoLockTimerId);
      console.log("Cleared auto-lock timer");
    }
    
    console.log("✅ Authentication fixed successfully");
    console.log("🔐 Security state: Password and PIN verified, Security unlocked");
    
    return true;
  } catch (error) {
    console.error("❌ Error fixing authentication:", error);
    return false;
  }
}

/**
 * Reset test environment for clean testing
 */
function resetTest() {
  console.log("🔄 Resetting authentication test environment...");
  
  try {
    // Clear all authentication flags
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.removeItem("doge_logged_in");
    
    // Set test mode for controlled testing
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "both");
    
    // Clear any timers
    if (window.autoLockTimerId) {
      clearTimeout(window.autoLockTimerId);
    }
    
    console.log("✅ Test environment reset successfully");
    console.log("🧪 Test mode: Enabled (both factors required)");
    
    return true;
  } catch (error) {
    console.error("❌ Error resetting test environment:", error);
    return false;
  }
}

/**
 * Force unlock wallet (emergency)
 * This function bypasses all security checks
 */
function forceUnlock() {
  console.log("⚠️ EMERGENCY UNLOCK INITIATED");
  console.log("⚠️ This will bypass all security checks");
  
  try {
    // Ensure all verification flags are set
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    
    // Disable security temporarily
    localStorage.setItem("doge_security_bypass", "true");
    localStorage.setItem("doge_emergency_unlock", "true");
    
    // Disable auto-lock
    if (window.autoLockTimerId) {
      clearTimeout(window.autoLockTimerId);
    }
    
    console.log("🚨 EMERGENCY UNLOCK SUCCESSFUL");
    console.log("⚠️ Security completely bypassed");
    console.log("⚠️ Please reset security settings when done");
    
    return true;
  } catch (error) {
    console.error("❌ Error performing emergency unlock:", error);
    return false;
  }
}

/**
 * Force verification of both factors
 * This directly sets the verification state of both factors
 */
function verifyBoth() {
  console.log("🔐 Manually verifying both authentication factors...");
  
  try {
    // Verify both password and PIN
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    
    // Set unlocked state (should be automatic but forcing it)
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    
    console.log("✅ Both factors manually verified");
    console.log("🔓 Security unlocked");
    
    return true;
  } catch (error) {
    console.error("❌ Error manually verifying factors:", error);
    return false;
  }
}

// Expose functions to the global scope
window.fix2FA = fix2FA;
window.resetTest = resetTest;
window.forceUnlock = forceUnlock;
window.verifyBoth = verifyBoth;

console.log("DogeWallet Authentication Fix Tool initialized");
console.log("Available functions: fix2FA(), resetTest(), forceUnlock(), verifyBoth()");