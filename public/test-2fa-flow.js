/**
 * Test 2FA Flow Script
 * 
 * This script provides functions to test the 2FA authentication flow:
 * 1. Setup - Reset state and configure for 2FA testing
 * 2. Test login - Enter password and PIN in sequence
 * 3. Test logout - Verify correct component appears after logout
 */

console.log("🧪 Loading 2FA Test Flow Script...");

(function() {
  /**
   * Setup the 2FA test environment with proper flags and settings
   */
  window.setup2FATest = function() {
    console.log("🔄 Setting up 2FA test environment...");
    
    // First clean up all auth-related state
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.removeItem("doge_logged_in");
    localStorage.removeItem("doge_requires_auth");
    localStorage.removeItem("doge_active_auth_tab");
    localStorage.removeItem("doge_fresh_2fa_session");
    localStorage.removeItem("doge_show_tab_combo");
    localStorage.removeItem("doge_force_tab_combo");
    localStorage.removeItem("doge_always_show_combined_auth");
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_last_password_entry");
    localStorage.removeItem("doge_last_pin_entry");
    localStorage.removeItem("doge_test_password_value");
    localStorage.removeItem("doge_test_pin_value");
    
    // Enable test mode for 2FA
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "two_factor");
    
    // Set test credentials
    localStorage.setItem("doge_test_password_value", "DOGECOIN");
    localStorage.setItem("doge_test_pin_value", "4269");
    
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
    
    // Force the authentication to be required
    localStorage.setItem("doge_requires_auth", "true");
    
    console.log("✅ 2FA test environment setup complete");
    console.log("🔑 Test credentials: Password='DOGECOIN', PIN='4269'");
    
    // Reload the page to apply all changes
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };
  
  /**
   * Simulate logout to test that the correct component appears after logout
   */
  window.simulate2FALogout = function() {
    console.log("🔄 Simulating logout for 2FA test...");
    
    // Clear login state flags
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.setItem("doge_logged_in", "false");
    localStorage.setItem("doge_requires_auth", "true");
    
    // Clear manual entry flags
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_pin_manually_entered");
    
    // Clear any cached entries
    localStorage.removeItem("doge_last_password_entry");
    localStorage.removeItem("doge_last_pin_entry");
    
    // Set all flags needed for proper post-logout behavior with combined screen
    localStorage.setItem("doge_active_auth_tab", "both");
    localStorage.setItem("doge_fresh_2fa_session", "true");
    localStorage.setItem("doge_show_tab_combo", "true");
    localStorage.setItem("doge_force_tab_combo", "true");
    localStorage.setItem("doge_always_show_combined_auth", "true");
    
    console.log("✅ Logout simulation complete");
    console.log("⚠️ The combined Password/PIN screen should appear on the next page load");
    
    // Reload the page to simulate navigation after logout
    setTimeout(() => {
      window.location.reload();
    }, 100);
  };
  
  /**
   * Verify that the auth state is correctly set up for 2FA testing
   */
  window.verify2FAState = function() {
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    const isUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
    const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
    const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
    const requiresAuth = localStorage.getItem("doge_requires_auth") === "true";
    const activeTab = localStorage.getItem("doge_active_auth_tab");
    const freshSession = localStorage.getItem("doge_fresh_2fa_session") === "true";
    const showTabCombo = localStorage.getItem("doge_show_tab_combo") === "true";
    const forceTabCombo = localStorage.getItem("doge_force_tab_combo") === "true";
    const alwaysShowCombined = localStorage.getItem("doge_always_show_combined_auth") === "true";
    
    console.log("🔍 Current 2FA Test State:");
    console.log(`- Test Mode: ${isTestMode}`);
    console.log(`- Auth Type: ${testAuthType}`);
    console.log(`- Logged In: ${isLoggedIn}`);
    console.log(`- Security Unlocked: ${isUnlocked}`);
    console.log(`- Password Verified: ${passwordVerified}`);
    console.log(`- PIN Verified: ${pinVerified}`);
    console.log(`- Requires Auth: ${requiresAuth}`);
    console.log(`- Active Tab: ${activeTab}`);
    console.log(`- Fresh 2FA Session: ${freshSession}`);
    console.log(`- Show Tab Combo: ${showTabCombo}`);
    console.log(`- Force Tab Combo: ${forceTabCombo}`);
    console.log(`- Always Show Combined: ${alwaysShowCombined}`);
    
    // Check security settings
    try {
      const securitySettingsStr = localStorage.getItem("doge_security_settings");
      if (securitySettingsStr) {
        const securitySettings = JSON.parse(securitySettingsStr);
        console.log("Security Settings:");
        console.log(`- Password Protection: ${securitySettings.passwordProtection}`);
        console.log(`- PIN Protection: ${securitySettings.pinProtection}`);
        console.log(`- Password: ${securitySettings.password ? "Set" : "Not Set"}`);
        console.log(`- PIN: ${securitySettings.pin ? "Set" : "Not Set"}`);
        console.log(`- Show Combined Auth: ${securitySettings.showCombinedAuth}`);
        console.log(`- Use Both Tab: ${securitySettings.useBothTab}`);
      }
    } catch (error) {
      console.error("Error parsing security settings:", error);
    }
    
    // Warn about potential issues
    if (isTestMode && testAuthType === "two_factor") {
      if (!alwaysShowCombined) {
        console.warn("⚠️ Always Show Combined Auth flag is not set!");
        console.warn("This may cause inconsistent behavior in the 2FA flow.");
      }
      
      if (activeTab !== "both") {
        console.warn(`⚠️ Active Tab is set to '${activeTab}' instead of 'both'!`);
        console.warn("This may cause the wrong component to appear.");
      }
    }
  };
  
  /**
   * Test the full 2FA flow from setup to logout and back
   */
  window.runComplete2FATest = async function() {
    console.log("🧪 Starting complete 2FA test...");
    
    // Step 1: Setup 2FA test environment
    window.setup2FATest();
    
    // Wait for reload
    await new Promise(resolve => {
      console.log("⏱️ Waiting for reload after setup...");
      setTimeout(resolve, 2000);
    });
    
    // Step 2: Verify state after reload
    window.verify2FAState();
    
    // Step 3: Simulate successful login (we can't actually enter credentials programmatically)
    console.log("⚠️ Manual step needed: Please enter password 'DOGECOIN' and PIN '4269'");
    
    // Wait for manual input
    await new Promise(resolve => {
      console.log("⏱️ Waiting for manual authentication...");
      
      // Check every second if we're authenticated
      const checkInterval = setInterval(() => {
        if (localStorage.getItem("doge_security_unlocked") === "true") {
          clearInterval(checkInterval);
          console.log("✅ Authentication successful!");
          resolve();
        }
      }, 1000);
      
      // Timeout after 30 seconds
      setTimeout(() => {
        clearInterval(checkInterval);
        console.log("⚠️ Authentication timeout - proceeding with test anyway");
        resolve();
      }, 30000);
    });
    
    // Step 4: Simulate logout
    console.log("🔄 Simulating logout...");
    window.simulate2FALogout();
    
    // Wait for reload
    await new Promise(resolve => {
      console.log("⏱️ Waiting for reload after logout...");
      setTimeout(resolve, 2000);
    });
    
    // Step 5: Verify state after logout
    window.verify2FAState();
    
    console.log("🎉 2FA Test complete! The Password/PIN component should be visible now.");
    console.log("⚠️ Check if the component shows both Password and PIN fields correctly.");
  };
  
  // Register test functions in window for console access
  window.test2FAFlow = {
    setup: window.setup2FATest,
    logout: window.simulate2FALogout,
    verify: window.verify2FAState,
    runTest: window.runComplete2FATest
  };
  
  console.log("🧪 2FA Test Flow Script loaded.");
  console.log("Available functions:");
  console.log("- window.test2FAFlow.setup() - Setup 2FA test environment");
  console.log("- window.test2FAFlow.logout() - Simulate logout");
  console.log("- window.test2FAFlow.verify() - Verify current state");
  console.log("- window.test2FAFlow.runTest() - Run complete test (requires manual input)");
})();