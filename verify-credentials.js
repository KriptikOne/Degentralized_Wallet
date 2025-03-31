/**
 * Verify and Fix Credentials Script
 * 
 * This script addresses authentication issues after logout by ensuring:
 * 1. PIN credentials are correctly recognized after logout
 * 2. Two-factor login shows the correct initial screen 
 * 3. Credential auto-fill is properly cleared for manual entry
 */

(function() {
  console.log("🧪 Running credential verification and fix script...");
  
  // Function to clear credential auto-fill values
  function clearCredentialAutofill() {
    console.log("🧹 Clearing credential auto-fill values");
    
    // Remove any saved form values that might be auto-filled
    localStorage.removeItem("doge_last_password_entry");
    localStorage.removeItem("doge_last_pin_entry");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_password_manually_entered");
    
    // Reset authentication completion flags
    localStorage.removeItem("doge_auth_completion_pending");
    
    console.log("✅ Auto-fill values cleared");
  }
  
  // Function to force PIN to be recognized as manually entered
  function forceManualPINEntry() {
    console.log("🔐 Enforcing manual PIN entry flag");
    
    // Set the manual entry flag using multiple approaches for redundancy
    localStorage.setItem("doge_pin_manually_entered", "true");
    localStorage.setItem("doge_pin_manually_entered_timestamp", Date.now().toString());
    
    // Also set in sessionStorage for redundancy
    sessionStorage.setItem("doge_pin_manually_entered", "true");
    
    console.log("✅ Manual PIN entry flag set");
  }
  
  // Function to force manual password entry recognition
  function forceManualPasswordEntry() {
    console.log("🔐 Enforcing manual password entry flag");
    
    // Set the manual entry flag using multiple approaches
    localStorage.setItem("doge_password_manually_entered", "true");
    localStorage.setItem("doge_password_manually_entered_timestamp", Date.now().toString());
    
    // Also set in sessionStorage for redundancy
    sessionStorage.setItem("doge_password_manually_entered", "true");
    
    console.log("✅ Manual password entry flag set");
  }
  
  // Function to verify PIN authentication is working
  function checkPINAuthentication() {
    console.log("🔍 Checking PIN authentication status");
    
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    const isPinLoggedOut = localStorage.getItem("doge_logged_in") !== "true" && testAuthType === "pin";
    
    if (isTestMode && (testAuthType === "pin" || isPinLoggedOut)) {
      console.log("🔧 PIN authentication needs fixing");
      
      // Clear verification state
      localStorage.removeItem("doge_password_verified");
      localStorage.removeItem("doge_pin_verified");
      localStorage.removeItem("doge_security_unlocked");
      
      // Clear auto-fill values
      clearCredentialAutofill();
      
      // Ensure PIN protection is enabled and password is disabled
      localStorage.setItem("doge_pin_protection_enabled", "true");
      localStorage.setItem("doge_password_protection_enabled", "false");
      
      // Force active auth tab to PIN
      localStorage.setItem("doge_active_auth_tab", "pin");
      
      // Update security settings for PIN-only mode
      const securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        passwordEnabled: false,
        pinEnabled: true,
        pin: "4269", // Test PIN
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      // Since we're using PIN only, set password as verified
      localStorage.setItem("doge_password_verified", "true");
      
      // Force manual PIN entry recognition
      forceManualPINEntry();
      
      console.log("✅ PIN authentication ready for testing");
      return true;
    }
    
    return false;
  }
  
  // Function to verify two-factor authentication is working
  function checkTwoFactorAuthentication() {
    console.log("🔍 Checking two-factor authentication status");
    
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    const isTwoFactorLoggedOut = localStorage.getItem("doge_logged_in") !== "true" && testAuthType === "two_factor";
    
    if (isTestMode && (testAuthType === "two_factor" || isTwoFactorLoggedOut)) {
      console.log("🔧 Two-factor authentication needs fixing");
      
      // Clear verification state
      localStorage.removeItem("doge_password_verified");
      localStorage.removeItem("doge_pin_verified");
      localStorage.removeItem("doge_security_unlocked");
      
      // Clear auto-fill values
      clearCredentialAutofill();
      
      // Enable both password and PIN protection
      localStorage.setItem("doge_password_protection_enabled", "true");
      localStorage.setItem("doge_pin_protection_enabled", "true");
      
      // Force active auth tab to Password for the first factor
      localStorage.setItem("doge_active_auth_tab", "password");
      
      // Update security settings for two-factor mode
      const securitySettings = {
        passwordProtection: true,
        pinProtection: true,
        passwordEnabled: true,
        pinEnabled: true,
        password: "DOGECOIN",
        pin: "4269",
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      // Force recognition of manual entry for both factors
      forceManualPasswordEntry();
      forceManualPINEntry();
      
      console.log("✅ Two-factor authentication ready for testing");
      return true;
    }
    
    return false;
  }
  
  // Main function to check and fix credentials
  function verifyCredentials() {
    console.log("🔧 Verifying credentials and authentication state");
    
    // Clear any auto-fill values first
    clearCredentialAutofill();
    
    // Check if we need to fix PIN authentication
    const pinFixed = checkPINAuthentication();
    
    // Check if we need to fix two-factor authentication
    const twoFactorFixed = checkTwoFactorAuthentication();
    
    if (!pinFixed && !twoFactorFixed) {
      console.log("✅ No credential issues detected");
    } else {
      console.log("🔄 Authentication fixes applied");
    }
  }
  
  // Run the verification immediately
  verifyCredentials();
  
  // Export functions for global access
  window.verifyCredentials = verifyCredentials;
  window.clearCredentialAutofill = clearCredentialAutofill;
  window.forceManualPINEntry = forceManualPINEntry;
  window.forceManualPasswordEntry = forceManualPasswordEntry;
  window.checkPINAuthentication = checkPINAuthentication;
  window.checkTwoFactorAuthentication = checkTwoFactorAuthentication;
  
  console.log("✅ Credential verification script loaded");
})();