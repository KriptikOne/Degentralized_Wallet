/**
 * Helper script to verify the 2FA flow
 */

// Clear any existing state to start fresh
function resetAuthState() {
  console.log("Resetting auth state for clean test...");
  
  // Remove all security and verification flags
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_requires_auth");
  localStorage.removeItem("doge_auth_completion_pending");
  localStorage.removeItem("doge_auth_fixed_timestamp"); 
  localStorage.removeItem("doge_test_in_progress");
  localStorage.removeItem("doge_last_password_entry");
  localStorage.removeItem("doge_last_pin_entry");
  localStorage.removeItem("doge_test_password_value");
  localStorage.removeItem("doge_test_pin_value");
  
  // Ensure test mode is enabled
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  
  // Set fresh 2FA session flag to ensure correct tab after logout
  localStorage.setItem("doge_fresh_2fa_session", "true");
  
  // Set up security settings for two-factor auth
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
  
  console.log("Auth state reset complete");
  
  // Reload to take effect
  setTimeout(() => {
    window.location.href = "/auth-test?type=two_factor";
  }, 100);
}

// Function to run the fix2FA function
function forceFixAuth() {
  console.log("Running fix2FA...");
  if (typeof window.fix2FA === 'function') {
    window.fix2FA();
    console.log("fix2FA completed");
  } else {
    console.error("fix2FA function not found!");
  }
}

// Function to log current auth state
function logAuthState() {
  const state = {
    isSecurityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
    isPasswordVerified: localStorage.getItem("doge_password_verified") === "true",
    isPinVerified: localStorage.getItem("doge_pin_verified") === "true",
    isLoggedIn: localStorage.getItem("doge_logged_in") === "true",
    requiresAuth: localStorage.getItem("doge_requires_auth") === "true",
    authCompletionPending: localStorage.getItem("doge_auth_completion_pending") === "true",
    testInProgress: localStorage.getItem("doge_test_in_progress") === "true",
    testMode: localStorage.getItem("doge_test_mode") === "true",
    testAuthType: localStorage.getItem("doge_test_auth_type"),
    hasPassword: !!localStorage.getItem("doge_last_password_entry") || !!localStorage.getItem("doge_test_password_value"),
    hasPin: !!localStorage.getItem("doge_last_pin_entry") || !!localStorage.getItem("doge_test_pin_value"),
    fresh2FASession: localStorage.getItem("doge_fresh_2fa_session") === "true"
  };
  
  console.log("CURRENT AUTH STATE:", state);
  return state;
}

// Force verification of one or both factors
function forceVerify(type) {
  if (type === 'password' || type === 'both') {
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_test_password_value", "DOGECOIN");
    localStorage.setItem("doge_last_password_entry", "DOGECOIN");
    console.log("Force-verified password");
  }
  
  if (type === 'pin' || type === 'both') {
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_test_pin_value", "4269");
    localStorage.setItem("doge_last_pin_entry", "4269");
    console.log("Force-verified PIN");
  }
  
  if (type === 'both') {
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    console.log("Force-completed authentication");
  }
  
  logAuthState();
}

// Auto-reload to auth test page with 2FA mode
function goToAuthTest() {
  window.location.href = "/auth-test?type=two_factor";
}

// Force emergency unlock
function emergencyUnlock() {
  localStorage.setItem("doge_auth_completion_pending", "true");
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_pin_verified", "true");
  logAuthState();
  setTimeout(() => window.location.reload(), 100);
}

// Log status to console
console.log("2FA verification utilities loaded:");
console.log("- resetAuthState() - Reset all auth state and go to auth test");
console.log("- logAuthState() - Show current auth state");
console.log("- forceFixAuth() - Run fix2FA function");
console.log("- forceVerify(type) - Force verify one or both factors (type can be 'password', 'pin', or 'both')");
console.log("- goToAuthTest() - Go to auth test page");
console.log("- emergencyUnlock() - Force emergency unlock");

// Make functions available globally
window.resetAuthState = resetAuthState;
window.logAuthState = logAuthState;
window.forceFixAuth = forceFixAuth;
window.forceVerify = forceVerify;
window.goToAuthTest = goToAuthTest;
window.emergencyUnlock = emergencyUnlock;

// Log current state
logAuthState();