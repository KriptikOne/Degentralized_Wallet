/**
 * Reset Test State
 * 
 * This script helps reset the application state for testing.
 * It's particularly useful for 2FA authentication testing.
 */

(function() {
  console.log("🔄 Resetting test state...");
  
  // First remove all auth-related flags to start clean
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_requires_auth");
  localStorage.removeItem("doge_fresh_2fa_session");
  localStorage.removeItem("doge_show_tab_combo");
  localStorage.removeItem("doge_force_tab_combo");
  localStorage.removeItem("doge_always_show_combined_auth");
  localStorage.removeItem("doge_active_auth_tab");
  localStorage.removeItem("doge_auth_completion_pending");
  localStorage.removeItem("doge_test_in_progress");
  localStorage.removeItem("doge_screen_mount_count");
  localStorage.removeItem("doge_last_password_entry");
  localStorage.removeItem("doge_last_pin_entry");
  localStorage.removeItem("doge_test_password_value");
  localStorage.removeItem("doge_test_pin_value");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  
  // Enable test mode for 2FA
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  
  // Setup proper security settings for two-factor mode
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15,
    showCombinedAuth: true,
    useBothTab: true
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  // Set flags to show the combined Password/PIN component
  localStorage.setItem("doge_active_auth_tab", "both");
  localStorage.setItem("doge_fresh_2fa_session", "true");
  localStorage.setItem("doge_show_tab_combo", "true");
  localStorage.setItem("doge_force_tab_combo", "true");
  localStorage.setItem("doge_always_show_combined_auth", "true");
  
  console.log("✅ Test state reset complete - ready for 2FA testing");
  
  // Force reload the page to apply changes
  if (window.location.pathname.includes("auth-test")) {
    console.log("📱 Reloading auth-test page to apply changes");
    setTimeout(() => {
      window.location.reload();
    }, 100);
  } else {
    console.log("🔄 Navigate to /auth-test to test the authentication flow");
  }
})();

// Export global functions
window.resetTestState = function() {
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_requires_auth");
  localStorage.removeItem("doge_fresh_2fa_session");
  localStorage.removeItem("doge_show_tab_combo");
  localStorage.removeItem("doge_force_tab_combo");
  localStorage.removeItem("doge_always_show_combined_auth");
  localStorage.removeItem("doge_active_auth_tab");
  
  console.log("🔄 Test state reset via global function");
  
  // Reload the page if we're on auth-test
  if (window.location.pathname.includes("auth-test")) {
    console.log("📱 Reloading auth-test page to apply changes");
    window.location.reload();
  }
};

console.log("🔄 Reset test state script loaded - use window.resetTestState() to reset manually");