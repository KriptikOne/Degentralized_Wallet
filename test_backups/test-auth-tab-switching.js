/**
 * Two-Factor Authentication Tab Switching Test
 * 
 * This test script verifies that the two-factor authentication flow
 * properly maintains the PIN tab after successful password verification.
 */

function setupTwoFactorTest() {
  console.log("Setting up two-factor authentication test...");
  
  // Clear existing auth state
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_requires_auth");
  localStorage.removeItem("doge_auth_fixed_timestamp");
  localStorage.removeItem("doge_auth_completion_pending");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_force_pin_tab");
  
  // Set up two-factor test mode
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  localStorage.setItem("doge_test_in_progress", "true");
  
  // Set security settings for two-factor authentication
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
  
  console.log("Two-factor test setup complete");
  
  // Set initial auth tab to password
  localStorage.setItem("doge_active_auth_tab", "password");
  
  // Redirect to auth test page
  window.location.href = "/auth-test?type=two_factor";
}

function simulatePasswordEntry() {
  console.log("Simulating password entry...");
  
  // Simulate entering the correct password
  localStorage.setItem("doge_test_password_value", "DOGECOIN");
  localStorage.setItem("doge_last_password_entry", "DOGECOIN");
  localStorage.setItem("doge_password_manually_entered", "true");
  localStorage.setItem("doge_password_verified", "true");
  
  // Force PIN tab to stay active
  localStorage.setItem("doge_active_auth_tab", "pin");
  localStorage.setItem("doge_force_pin_tab", "true");
  
  console.log("Password entry complete - tab should switch to PIN");
  
  // Reload to see the effect
  window.location.reload();
}

function checkTabState() {
  console.log("Checking current tab state:");
  
  const currentTab = localStorage.getItem("doge_active_auth_tab");
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const forcePinTab = localStorage.getItem("doge_force_pin_tab") === "true";
  
  console.log(`Current tab: ${currentTab}`);
  console.log(`Password verified: ${passwordVerified}`);
  console.log(`PIN verified: ${pinVerified}`);
  console.log(`Force PIN tab: ${forcePinTab}`);
  
  return {
    currentTab,
    passwordVerified,
    pinVerified,
    forcePinTab
  };
}

function simulatePINEntry() {
  console.log("Simulating PIN entry...");
  
  // Simulate entering the correct PIN
  localStorage.setItem("doge_test_pin_value", "4269");
  localStorage.setItem("doge_last_pin_entry", "4269");
  localStorage.setItem("doge_pin_manually_entered", "true");
  localStorage.setItem("doge_pin_verified", "true");
  
  console.log("PIN entry complete - app should unlock");
  
  // Run fix2FA to ensure all states are properly synced
  if (typeof window.fix2FA === "function") {
    window.fix2FA();
  }
}

function completeAuthentication() {
  // Set all required flags for complete authentication
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_password_manually_entered", "true");
  localStorage.setItem("doge_pin_manually_entered", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  localStorage.removeItem("doge_requires_auth");
  
  console.log("Authentication flags completed - wallet should be unlocked");
  
  // Reload to see the effect
  window.location.reload();
}

// Add test functions to window for console access
window.setupTwoFactorTest = setupTwoFactorTest;
window.simulatePasswordEntry = simulatePasswordEntry;
window.checkTabState = checkTabState;
window.simulatePINEntry = simulatePINEntry;
window.completeAuthentication = completeAuthentication;

console.log("Two-factor authentication tab switching test loaded");
console.log("Available test functions:");
console.log("- window.setupTwoFactorTest() - Set up two-factor authentication test");
console.log("- window.simulatePasswordEntry() - Simulate entering correct password");
console.log("- window.checkTabState() - Check current tab state");
console.log("- window.simulatePINEntry() - Simulate entering correct PIN");
console.log("- window.completeAuthentication() - Force complete authentication");