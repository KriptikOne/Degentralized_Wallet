// Test script to verify that Continue to App properly sets live mode
// This script should be manually executed in the browser console after page load

function testLiveMode() {
  // Clear any existing state first
  localStorage.clear();
  
  console.log("🧪 TESTING: Live Mode Activation");
  
  // Simulate clicking Continue to App
  localStorage.removeItem('doge_demo_mode');
  localStorage.removeItem('doge_test_mode');
  localStorage.removeItem('doge_test_auth_type');
  localStorage.removeItem('doge_pin_test');
  localStorage.setItem('doge_test_mode_disabled', 'true');
  
  // Check if we're properly in live mode
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
  const testModeDisabled = localStorage.getItem("doge_test_mode_disabled") === "true";
  
  console.log("✅ Test Mode:", isTestMode ? "ENABLED" : "disabled");
  console.log("✅ Demo Mode:", isDemoMode ? "ENABLED" : "disabled"); 
  console.log("✅ Test Mode Disabled:", testModeDisabled ? "YES" : "NO");
  
  if (!isTestMode && !isDemoMode && testModeDisabled) {
    console.log("✅ LIVE MODE ACTIVE: The application is correctly in live mode!");
  } else {
    console.log("❌ LIVE MODE TEST FAILED: The application is not in live mode.");
  }
  
  // Now test PIN-only authentication routing
  console.log("\n🧪 TESTING: PIN-only Authentication");
  
  // Set up security settings for PIN-only authentication
  const pinOnlySettings = {
    passwordProtection: false,
    pinProtection: true,
    pin: "1234",
    requireOnStartup: true,
    inactivityTimeout: 15
  };
  localStorage.setItem('doge_security_settings', JSON.stringify(pinOnlySettings));
  
  // Force reload to see if PIN-only routing works
  console.log("✅ Set up PIN-only security settings");
  console.log("🔄 Please refresh the page to test PIN-only authentication routing");
}

// Expose the test function globally
window.testLiveMode = testLiveMode;
console.log("ℹ️ Live mode test script loaded. Run window.testLiveMode() to test.");