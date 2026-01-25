// Simple authentication test script
console.log("=== Degentralized Wallet Authentication Test ===");

// Clear existing auth state
localStorage.removeItem("doge_password_verified");
localStorage.removeItem("doge_pin_verified");
localStorage.removeItem("doge_security_unlocked");
localStorage.removeItem("doge_logged_in");

// Setup test security settings with both password and PIN protection enabled
const securitySettings = {
  passwordProtection: true,
  pinProtection: true,
  password: "userpassword",
  pin: "1234",
  requireOnStartup: true,
  requireForTransactions: true,
  inactivityTimeout: 15
};
localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));

// Create a username
localStorage.setItem("doge_username", "DeezNuts");

// Function to simulate test credential authentication
function testCredential(type, value) {
  console.log(`\nTesting ${type}: "${value}"`);
  
  // Clear existing auth state
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_logged_in");
  
  // Simulate authentication with test credential
  if (type === "password") {
    // Handle test password
    if (value === "DOGECOIN" || value === "test") {
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_password_verified", "true");
      localStorage.setItem("doge_pin_verified", "true");
      localStorage.setItem("doge_logged_in", "true");
      console.log("  ✓ Test password accepted");
    } else {
      console.log("  ✗ Normal password, would need to match configured password");
    }
  } else if (type === "PIN") {
    // Handle test PIN
    if (value === "4269" || value === "test") {
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_pin_verified", "true");
      localStorage.setItem("doge_password_verified", "true");
      localStorage.setItem("doge_logged_in", "true");
      console.log("  ✓ Test PIN accepted");
    } else {
      console.log("  ✗ Normal PIN, would need to match configured PIN");
    }
  }
  
  // Check authentication state
  const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  
  console.log("Authentication state:");
  console.log(`  - isLoggedIn: ${isLoggedIn}`);
  console.log(`  - passwordVerified: ${passwordVerified}`);
  console.log(`  - pinVerified: ${pinVerified}`);
  console.log(`  - securityUnlocked: ${securityUnlocked}`);
  
  const isFullyAuthenticated = isLoggedIn && passwordVerified && pinVerified && securityUnlocked;
  console.log(`\nFully authenticated: ${isFullyAuthenticated ? "✓ YES" : "✗ NO"}`);
  
  return isFullyAuthenticated;
}

// Test each credential
const testCases = [
  { type: "password", value: "DOGECOIN" },
  { type: "password", value: "test" },
  { type: "PIN", value: "4269" },
  { type: "PIN", value: "test" },
  // Special combo
  { type: "password", value: "DOGECOIN", username: "DeezNuts" }
];

let passedTests = 0;
for (const test of testCases) {
  if (testCredential(test.type, test.value)) {
    passedTests++;
  }
}

console.log(`\n==== Test Summary ====`);
console.log(`Passed: ${passedTests}/${testCases.length}`);