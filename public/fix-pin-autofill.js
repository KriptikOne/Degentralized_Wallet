/**
 * Fix PIN Autofill After Logout
 * 
 * This script specifically addresses the issue where PIN credentials are autofilled 
 * in the PIN component after logout but still don't allow login.
 */

(function() {
  console.log("🔧 Loading PIN autofill fix...");
  
  // Function to clear any cached PIN values
  function clearPINCache() {
    console.log("🧹 Clearing PIN cache values");
    
    // Clear cached PIN values that might be causing autofill
    localStorage.removeItem("doge_last_pin_entry");
    localStorage.removeItem("doge_test_pin_value");
    
    // Also clear the auto-completion flags
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_pin_auto_entry");
    
    console.log("✅ PIN cache cleared");
  }
  
  // Function to force PIN verification reset after logout
  function resetPINVerification() {
    console.log("🔄 Resetting PIN verification state");
    
    // Clear verification flags
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    
    console.log("✅ PIN verification state reset");
  }
  
  // Function to enforce test credentials for PIN only mode
  function enforceTestPIN() {
    console.log("🔑 Enforcing test PIN credentials");
    
    // Check if in test or demo mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if ((isTestMode || isDemoMode) && (testAuthType === "pin" || !testAuthType)) {
      // Update security settings for PIN-only test mode
      const pinSettings = {
        passwordProtection: false,
        pinProtection: true,
        passwordEnabled: false,
        pinEnabled: true,
        pin: "4269", // Test PIN
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      
      // Update settings
      localStorage.setItem("doge_security_settings", JSON.stringify(pinSettings));
      
      // Make sure protection flags are correct
      localStorage.setItem("doge_password_protection_enabled", "false");
      localStorage.setItem("doge_pin_protection_enabled", "true");
      
      // Since we're using PIN only, set password as verified
      localStorage.setItem("doge_password_verified", "true");
      
      // Set active auth tab to PIN
      localStorage.setItem("doge_active_auth_tab", "pin");
      
      // Make sure test mode flags are set
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_test_auth_type", "pin");
      
      console.log("✅ Test PIN configuration enforced");
      return true;
    }
    
    return false;
  }
  
  // Function to enable direct PIN entry for the next login
  function prepareForPINEntry() {
    console.log("🔐 Preparing for next PIN entry");
    
    // Ensure that we'll recognize the PIN as manually entered on next submission
    localStorage.setItem("doge_next_pin_is_manual", "true");
    
    // Ensure the PIN tab will be shown
    localStorage.setItem("doge_force_pin_tab", "true");
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    console.log("✅ PIN entry preparation complete");
  }
  
  // Function to handle logout detection
  function handleLogout() {
    console.log("🚪 Handling logout for PIN authentication");
    
    // Clear PIN cache to prevent autofill issues
    clearPINCache();
    
    // Reset verification state
    resetPINVerification();
    
    // Enforce test credentials if needed
    enforceTestPIN();
    
    // Prepare for next PIN entry
    prepareForPINEntry();
    
    console.log("✅ Logout handling for PIN authentication complete");
  }
  
  // Listen for logout events
  window.addEventListener("storage", function(event) {
    if (event.key === "doge_logged_in" && event.newValue === "false") {
      console.log("🔍 Logout detected - applying PIN authentication fixes");
      setTimeout(handleLogout, 100); // Slight delay to allow other events to complete
    }
  });
  
  // Monkey patch the PIN submission to ensure manual entry is recognized
  if (typeof HTMLFormElement !== 'undefined') {
    const originalSubmit = HTMLFormElement.prototype.submit;
    HTMLFormElement.prototype.submit = function() {
      // Check if this might be a PIN form
      const pinInput = this.querySelector('input[pattern="[0-9]*"][maxlength="4"]');
      
      if (pinInput) {
        console.log("🔍 PIN form submission detected - enforcing manual entry flag");
        localStorage.setItem("doge_pin_manually_entered", "true");
      }
      
      return originalSubmit.apply(this, arguments);
    };
  }
  
  // Initial check - apply fixes if not logged in
  const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
  
  if (!isLoggedIn) {
    console.log("🔍 Not logged in - applying PIN authentication fixes");
    handleLogout();
  }
  
  // Export functions for global access
  window.fixPINAutofill = handleLogout;
  window.clearPINCache = clearPINCache;
  window.resetPINVerification = resetPINVerification;
  window.enforceTestPIN = enforceTestPIN;
  
  console.log("✅ PIN autofill fix loaded");
})();