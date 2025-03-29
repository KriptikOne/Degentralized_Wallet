// Test script for PIN authentication
(function() {
  console.log("Running PIN Authentication Test");
  
  // Clear existing auth state
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  
  // Set test mode to PIN-only
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "pin");
  
  // Set up PIN-only security settings
  const securitySettings = {
    passwordProtection: false,
    pinProtection: true,
    password: "",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  // Force authentication screen to show
  localStorage.setItem("doge_logged_in", "true");  
  localStorage.setItem("doge_requires_auth", "true");
  
  console.log("PIN authentication test setup complete.");
  console.log("Refreshing page to apply changes...");
  
  // Refresh the page to apply the test
  setTimeout(() => {
    window.location.reload();
  }, 500);
})();