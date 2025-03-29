/**
 * Script to test PIN authentication in live mode
 * 
 * Tests if the application properly redirects to home page after PIN verification
 * in live mode, instead of accidentally redirecting to the auth-test page.
 */

function testPINAuthInLiveMode() {
  console.log("🧪 STARTING PIN AUTHENTICATION LIVE MODE TEST");
  
  // Reset all state first
  localStorage.clear();
  sessionStorage.clear();
  
  // Explicitly disable test mode
  localStorage.setItem("doge_test_mode_disabled", "true");
  localStorage.removeItem("doge_test_mode");
  localStorage.removeItem("doge_test_auth_type");
  localStorage.removeItem("doge_pin_test");
  
  // Create profile in live mode
  const userProfile = {
    username: "RealUser",
    email: "real@example.com",
    displayName: "Real User",
    avatarUrl: "/doge-avatar.png"
  };
  localStorage.setItem("doge_user_profile", JSON.stringify(userProfile));
  localStorage.setItem("doge_profile_created", "true");
  
  // Set up PIN-only security
  const securitySettings = {
    passwordProtection: false,  // Disable password
    passwordEnabled: false,     // Explicitly disable password
    pinProtection: true,        // Enable PIN
    pinEnabled: true,           // Explicitly enable PIN
    pin: "1234",                // Set a test PIN
    requireOnStartup: true,
    inactivityTimeout: 15
  };
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  // Create a wallet for our real user
  const realWallet = {
    id: "real-wallet-1",
    name: "My Wallet",
    address: "DAGNFrKpdmpUFQzQTJSdwxJ8eZ4tG75x6Y",
    privateKey: null,  // No real private key in test
    balance: 100,
    createdAt: new Date().toISOString()
  };
  localStorage.setItem("doge_wallets", JSON.stringify([realWallet]));
  localStorage.setItem("doge_current_wallet", realWallet.id);
  
  // Log the current setup
  console.log("✅ Test setup complete:");
  console.log("- Created real user profile in live mode");
  console.log("- Set up PIN-only security with PIN: 1234");
  console.log("- Created a wallet for the user");
  console.log("- Disabled test mode flags");
  
  // Simulate logging out
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_pin_verified");
  
  console.log("🔑 Simulated logout completed");
  console.log("🔄 Please reload the page, log in with PIN 1234 and verify that you're");
  console.log("   redirected to the home page (not the auth-test page)");
  
  // Force page reload to start the test
  window.location.reload();
}

// Add to window for easy console access
window.testPINAuthInLiveMode = testPINAuthInLiveMode;

console.log("📋 PIN Authentication in Live Mode Test loaded");
console.log("Run window.testPINAuthInLiveMode() to start the test");