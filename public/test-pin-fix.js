/**
 * Test PIN Fix After Logout
 * 
 * This script runs a complete test of the PIN authentication fix
 * by simulating a logout and login cycle with the test PIN.
 */

// Setup test environment with PIN-only authentication
function setupPINTest() {
  console.log("🧪 Setting up PIN test environment");
  
  // Clear all existing state for clean test
  localStorage.clear();
  console.log("🧹 Cleared all existing state for clean PIN test");
  
  // Enable test mode
  localStorage.setItem("doge_test_mode", "true");
  
  // Set PIN-only security settings
  const securitySettings = {
    passwordProtection: false,
    pinProtection: true,
    pin: "4269", // Test PIN
    passwordEnabled: false,
    pinEnabled: true,
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  // Set up initial authenticated state
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_password_verified", "true"); // In PIN-only mode, this is still true
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  localStorage.setItem("doge_test_auth_type", "pin");
  
  console.log("✅ PIN test environment set up successfully");
  console.log("ℹ️ Currently authenticated with PIN-only protection");
  
  // Force reload to apply changes
  window.location.reload();
}

// Simulate logout
function simulateLogout() {
  console.log("🚪 Simulating logout");
  
  // Reset PIN verification state
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_pin_manually_entered");
  
  // Set logged out state but maintain security settings
  localStorage.setItem("doge_logged_in", "false");
  localStorage.setItem("doge_security_unlocked", "false");
  
  // Set flag to indicate recent logout
  localStorage.setItem("doge_recent_logout", "true");
  
  console.log("✅ Logout simulation complete");
  console.log("ℹ️ Now in logged out state requiring PIN to login");
  
  // Force reload to show login screen
  window.location.reload();
}

// Trigger automatic PIN verification with test value
function autoVerifyPIN() {
  console.log("🔑 Triggering PIN verification with test value");
  
  // Set next pin as manual entry
  localStorage.setItem("doge_next_pin_is_manual", "true");
  
  // Set the test PIN as the last entry
  localStorage.setItem("doge_last_pin_entry", "4269");
  
  // Ensure test mode is active
  localStorage.setItem("doge_test_mode", "true");
  
  // Set manual entry flag
  localStorage.setItem("doge_pin_manually_entered", "true");
  
  // If the updated fix is available, we can use complete login directly
  if (window.completePINLogin) {
    console.log("🔄 Using completePINLogin function from fix-pin-reset.js");
    window.completePINLogin();
  } else {
    // Fallback approach - set all flags and reload
    console.log("⚠️ completePINLogin not found, using fallback approach");
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.removeItem("doge_recent_logout");
    
    // Force reload
    window.location.reload();
  }
}

// Run the full test cycle
function runFullTest() {
  console.log("🧪 Starting full PIN authentication test cycle");
  
  // If logged in, first simulate logout
  const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
  
  if (isLoggedIn) {
    console.log("ℹ️ Currently logged in, simulating logout first");
    simulateLogout();
  } else {
    console.log("ℹ️ Already logged out, verifying PIN authentication directly");
    autoVerifyPIN();
  }
}

// Make functions available in the console
window.setupPINTest = setupPINTest;
window.simulateLogout = simulateLogout;
window.autoVerifyPIN = autoVerifyPIN;
window.runFullTest = runFullTest;

// Check URL parameters for auto-run
const urlParams = new URLSearchParams(window.location.search);

// Auto-setup if 'setup' parameter exists
if (urlParams.has("setup")) {
  console.log("🔄 Auto-setting up PIN test environment");
  setupPINTest();
}

// Auto-logout if 'logout' parameter exists
if (urlParams.has("logout")) {
  console.log("🔄 Auto-simulating logout");
  simulateLogout();
}

// Auto-verify if 'verify' parameter exists
if (urlParams.has("verify")) {
  console.log("🔄 Auto-verifying PIN authentication");
  autoVerifyPIN();
}

// Auto-run full test if 'test' parameter exists 
if (urlParams.has("test")) {
  console.log("🔄 Auto-running full PIN authentication test");
  runFullTest();
}

console.log("🔍 PIN fix test script loaded");
console.log("ℹ️ Available test functions:");
console.log("- setupPINTest() - Set up PIN-only authentication test environment");
console.log("- simulateLogout() - Simulate logout from authenticated state");
console.log("- autoVerifyPIN() - Trigger PIN verification with test PIN (4269)");
console.log("- runFullTest() - Run complete logout and verify test cycle");