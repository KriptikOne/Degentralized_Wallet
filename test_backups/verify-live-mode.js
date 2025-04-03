// Script to verify that "Continue to App" properly sets live mode
// To use: Load the app, then run this script in the browser console

function verifyLiveMode() {
  console.log("🧪 VERIFICATION: Live Mode Status");
  
  // Check all relevant flags
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
  const testModeDisabled = localStorage.getItem("doge_test_mode_disabled") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  const loggedIn = localStorage.getItem("doge_logged_in") === "true";
  
  console.log("✅ Test Mode:", isTestMode ? "ENABLED" : "disabled");
  console.log("✅ Demo Mode:", isDemoMode ? "ENABLED" : "disabled"); 
  console.log("✅ Test Mode Disabled:", testModeDisabled ? "YES" : "NO");
  console.log("✅ Test Auth Type:", testAuthType || "none");
  console.log("✅ Logged In:", loggedIn ? "YES" : "NO");
  
  // Check security settings
  try {
    const securitySettings = localStorage.getItem("doge_security_settings");
    if (securitySettings) {
      const settings = JSON.parse(securitySettings);
      console.log("✅ Security Settings:", settings);
    } else {
      console.log("✅ Security Settings: none");
    }
  } catch (e) {
    console.log("❌ Error parsing security settings:", e);
  }
  
  // Check user profile
  try {
    const userProfile = localStorage.getItem("doge_user_profile");
    if (userProfile) {
      const profile = JSON.parse(userProfile);
      console.log("✅ User Profile:", profile);
    } else {
      console.log("✅ User Profile: none");
    }
  } catch (e) {
    console.log("❌ Error parsing user profile:", e);
  }
  
  // Final verdict
  if (!isTestMode && !isDemoMode && (testModeDisabled || !testAuthType)) {
    console.log("✅ LIVE MODE ACTIVE: The application is correctly in live mode!");
  } else {
    console.log("❌ LIVE MODE TEST FAILED: The application is not in live mode.");
    
    // Reasons why
    if (isTestMode) console.log("  - Test mode is enabled");
    if (isDemoMode) console.log("  - Demo mode is enabled");
    if (!testModeDisabled) console.log("  - Test mode is not explicitly disabled");
    if (testAuthType) console.log(`  - Test auth type is set to: ${testAuthType}`);
  }
}

// To do a full reset and simulate clicking "Continue to App"
function simulateContinueToApp() {
  console.log("🧪 SIMULATING: Click on Continue to App button");
  
  // First clear all test/demo flags
  localStorage.removeItem('doge_demo_mode');
  localStorage.removeItem('doge_test_mode');
  localStorage.removeItem('doge_test_auth_type');
  localStorage.removeItem('doge_pin_test');
  localStorage.setItem('doge_test_mode_disabled', 'true');
  
  // Set basic states to show app in disconnected state
  localStorage.setItem('doge_logged_in', 'true');
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_password_verified', 'true');
  localStorage.setItem('doge_pin_verified', 'true');
  
  console.log("✅ Simulation complete! Refresh the page and the app should be in live mode.");
  console.log("   After refresh, run verifyLiveMode() to check the state.");
}

// Expose functions globally
window.verifyLiveMode = verifyLiveMode;
window.simulateContinueToApp = simulateContinueToApp;

console.log("ℹ️ Live mode verification script loaded.");
console.log("- Run window.verifyLiveMode() to check current mode");
console.log("- Run window.simulateContinueToApp() to simulate clicking Continue to App");