// Test script for authentication flow
console.log("🧪 Running authentication flow test...");

// Clear any existing state
function resetState() {
  // Clear all authentication flags
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_force_pin_tab");
  localStorage.removeItem("doge_prevent_password_tab_return");
  localStorage.removeItem("doge_active_auth_tab");
  localStorage.removeItem("doge_test_mode");
  localStorage.removeItem("doge_demo_mode");
  localStorage.removeItem("doge_test_auth_type");
  
  console.log("🧹 Authentication state cleared");
}

// Create a test profile with password and PIN
function createTestProfile() {
  // Set up a test profile
  const testProfile = {
    username: "TestUser",
    email: "test@example.com",
    displayName: "Test User",
    avatarUrl: "/doge-avatar.png"
  };
  
  // Set up security settings with both password and PIN
  const securitySettings = {
    passwordProtection: true,
    password: "TestPass123",
    pinProtection: true,
    pin: "1234",
    requireOnStartup: true,
    inactivityTimeout: 15,
    // Add explicit flags for backward compatibility testing
    passwordEnabled: true,
    pinEnabled: true,
    twoFactorEnabled: true
  };
  
  // Save settings to localStorage
  localStorage.setItem("doge_user_profile", JSON.stringify(testProfile));
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  localStorage.setItem("doge_logged_in", "true");
  
  console.log("👤 Test profile created with password and PIN protection");
  console.log("Security settings:", JSON.stringify(securitySettings, null, 2));
}

// Simulate logging out and back in
function testLoginFlow() {
  // Log out
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  
  console.log("🔒 Logged out, security locked");
  
  // Print authentication type
  const authType = localStorage.getItem("doge_test_auth_type");
  console.log(`🔑 Current authentication type: ${authType || "not set"}`);
  
  // Get security settings
  try {
    const securitySettings = JSON.parse(localStorage.getItem("doge_security_settings") || "{}");
    const passwordEnabled = securitySettings.passwordEnabled !== undefined 
      ? securitySettings.passwordEnabled 
      : securitySettings.passwordProtection;
      
    const pinEnabled = securitySettings.pinEnabled !== undefined 
      ? securitySettings.pinEnabled 
      : securitySettings.pinProtection;
    
    console.log(`Security Settings - Password: ${passwordEnabled ? "enabled" : "disabled"}, PIN: ${pinEnabled ? "enabled" : "disabled"}`);
  } catch (e) {
    console.error("Error parsing security settings:", e);
  }
  
  // Force refresh page to test authentication flow
  console.log("🔄 Refreshing page to test authentication flow...");
  setTimeout(() => {
    window.location.reload();
  }, 1000);
}

// Run the test
function runTest() {
  resetState();
  createTestProfile();
  
  // Add a small delay before testing login flow
  setTimeout(testLoginFlow, 2000);
}

// Export functions to window for manual testing
window.resetAuthState = resetState;
window.createTestProfile = createTestProfile;
window.testLoginFlow = testLoginFlow;
window.runAuthTest = runTest;

console.log("🧪 Auth flow test script loaded. Use window.runAuthTest() to run the test.");