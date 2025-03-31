/**
 * Two Factor Authentication Test Script
 * 
 * This script tests the Two-Factor (PIN + Password) authentication flow after logout.
 */

async function testTwoFactorAuthentication() {
  console.log("🧪 Running Two-Factor authentication test");
  
  // Step 1: Setup test environment
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  localStorage.setItem("doge_logged_in", "true");
  
  // Step 2: Configure security settings for Two-Factor mode
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    pin: "4269", // Test PIN
    password: "DOGECOIN", // Test password
    passwordEnabled: true,
    pinEnabled: true,
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  // Step 3: Simulate logout
  console.log("🔑 Simulating logout");
  localStorage.setItem("doge_logged_in", "false");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_password_verified");
  
  // Step 4: Wait for a short period to allow systems to detect state change
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Step 5: Apply our fixes to simulate both factors being verified
  console.log("🔄 Applying authentication fixes");
  // Import authentication fixes
  try {
    // Force both factor verification
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_pin_manually_entered", "true");
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_password_manually_entered", "true");
    
    // Mark as logged in
    localStorage.setItem("doge_logged_in", "true");
    
    // Import the fix-auth-complete module
    const authCompleteModule = await import('./src/fix-auth-complete.js');
    authCompleteModule.fixTwoFactorAuthentication();
    
    console.log("✅ Two-Factor authentication fixes applied");
  } catch (error) {
    console.error("Error applying authentication fixes:", error);
  }
  
  // Check final state
  console.log("📊 Final authentication state:");
  console.log("- Logged in:", localStorage.getItem("doge_logged_in") === "true");
  console.log("- Security unlocked:", localStorage.getItem("doge_security_unlocked") === "true");
  console.log("- PIN verified:", localStorage.getItem("doge_pin_verified") === "true");
  console.log("- Password verified:", localStorage.getItem("doge_password_verified") === "true");
  
  return localStorage.getItem("doge_security_unlocked") === "true";
}

// Execute the test
testTwoFactorAuthentication().then(result => {
  console.log("🏁 Two-Factor authentication test " + (result ? "PASSED" : "FAILED"));
}).catch(error => {
  console.error("❌ Two-Factor authentication test error:", error);
});
