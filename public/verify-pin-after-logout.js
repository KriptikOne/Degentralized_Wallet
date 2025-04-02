/**
 * PIN Authentication After Logout Test
 * 
 * This script verifies that the fix for PIN authentication after logout
 * is working correctly by simulating a logout and testing PIN entry.
 */

(function() {
  console.log("🧪 Running PIN authentication after logout test script");
  
  // Define test states
  const TEST_STATES = {
    INITIAL: 'initial',
    SETUP: 'setup',
    LOGGED_OUT: 'logged_out',
    PIN_VERIFIED: 'pin_verified',
    COMPLETE: 'complete',
    FAILED: 'failed'
  };
  
  // Track current test state
  let currentState = TEST_STATES.INITIAL;
  
  // Check if we're continuing from a previous test run
  const testProgress = localStorage.getItem('doge_pin_logout_test_progress');
  if (testProgress) {
    currentState = testProgress;
    console.log(`📋 Continuing test from state: ${currentState}`);
  }
  
  // Log test state
  function logTestState() {
    const isLoggedIn = localStorage.getItem('doge_logged_in') === 'true';
    const isPinVerified = localStorage.getItem('doge_pin_verified') === 'true';
    const isSecurityUnlocked = localStorage.getItem('doge_security_unlocked') === 'true';
    const testMode = localStorage.getItem('doge_test_mode') === 'true';
    const authType = localStorage.getItem('doge_test_auth_type');
    
    console.log(`
📊 Current Test State: ${currentState}
---------------------------------------------------
🔑 Authentication:
  - Logged In: ${isLoggedIn}
  - PIN Verified: ${isPinVerified}
  - Security Unlocked: ${isSecurityUnlocked}
  - Test Mode: ${testMode}
  - Auth Type: ${authType}
---------------------------------------------------
    `);
  }
  
  // Setup test environment - initialize PIN-only test
  function setupTest() {
    console.log("🔧 Setting up PIN authentication test");
    
    // Enable test mode
    localStorage.setItem('doge_test_mode', 'true');
    localStorage.setItem('doge_test_auth_type', 'pin');
    
    // Set up a demo wallet if needed
    const wallets = JSON.parse(localStorage.getItem('doge_wallets') || '[]');
    if (wallets.length === 0) {
      const demoWallet = {
        id: 1,
        name: "Demo PIN Wallet",
        address: "DJKcdjk24sdFghjkfGHgdWqsd45sdGh",
        balance: 100,
        createdAt: new Date().toISOString(),
        isDemo: true
      };
      localStorage.setItem('doge_wallets', JSON.stringify([demoWallet]));
      localStorage.setItem('doge_current_wallet', '1');
    }
    
    // Set security settings for PIN-only authentication
    const securitySettings = {
      passwordProtection: false,
      pinProtection: true,
      pin: "4269",
      requireOnStartup: true,
      inactivityTimeout: 15
    };
    localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
    
    // Set protection flags
    localStorage.setItem('doge_password_protection_enabled', 'false');
    localStorage.setItem('doge_pin_protection_enabled', 'true');
    
    // Set verification flags
    localStorage.setItem('doge_pin_verified', 'true');
    localStorage.setItem('doge_password_verified', 'true');
    localStorage.setItem('doge_security_unlocked', 'true');
    
    // Set logged in state
    localStorage.setItem('doge_logged_in', 'true');
    
    // Update test state
    currentState = TEST_STATES.SETUP;
    localStorage.setItem('doge_pin_logout_test_progress', currentState);
    
    // Log status
    logTestState();
    
    console.log("✅ Test setup complete - reloading page to apply changes");
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  }
  
  // Simulate logout
  function simulateLogout() {
    console.log("🚪 Simulating logout");
    
    // Simulate logging out by clearing verification flags but keeping test setup
    localStorage.setItem('doge_pin_verified', 'false');
    localStorage.setItem('doge_security_unlocked', 'false');
    localStorage.setItem('doge_logged_in', 'false');
    
    // Mark test as in progress
    localStorage.setItem('doge_recent_logout', 'true');
    localStorage.removeItem('doge_pin_manually_entered');
    
    // Update test state
    currentState = TEST_STATES.LOGGED_OUT;
    localStorage.setItem('doge_pin_logout_test_progress', currentState);
    
    // Log status
    logTestState();
    
    console.log("✅ Logout simulation complete - reloading page to apply changes");
    setTimeout(() => {
      window.location.reload();
    }, 1000);
  }
  
  // Test PIN authentication after logout
  function testPINAuthentication() {
    console.log("🔒 Testing PIN authentication after logout");
    
    // This function will look for the PIN input and enter the PIN
    // After being called, we'll expect verification to happen on its own
    
    // Find a PIN input field
    setTimeout(() => {
      let pinInput = document.getElementById('unlock-pin');
      
      if (!pinInput) {
        console.error("❌ No PIN input field found - test failed");
        currentState = TEST_STATES.FAILED;
        localStorage.setItem('doge_pin_logout_test_progress', currentState);
        return;
      }
      
      console.log("🔍 Found PIN input field, entering test PIN");
      
      // Enter PIN value
      pinInput.value = '4269';
      localStorage.setItem('doge_pin_manually_entered', 'true');
      
      // Trigger events to simulate user input
      pinInput.dispatchEvent(new Event('input', { bubbles: true }));
      pinInput.dispatchEvent(new Event('change', { bubbles: true }));
      
      console.log("🔢 Entered PIN: 4269");
      
      // Find and click the submit button
      const submitBtn = document.querySelector('form button[type="submit"]');
      if (submitBtn) {
        console.log("🖱️ Clicking submit button");
        submitBtn.click();
        
        // Update test state
        currentState = TEST_STATES.PIN_VERIFIED;
        localStorage.setItem('doge_pin_logout_test_progress', currentState);
      } else {
        console.error("❌ No submit button found - test failed");
        currentState = TEST_STATES.FAILED;
        localStorage.setItem('doge_pin_logout_test_progress', currentState);
      }
    }, 1000);
  }
  
  // Check if login was successful after PIN verification
  function checkLoginStatus() {
    console.log("🔍 Checking login status after PIN verification");
    
    const isLoggedIn = localStorage.getItem('doge_logged_in') === 'true';
    const isPinVerified = localStorage.getItem('doge_pin_verified') === 'true';
    const isSecurityUnlocked = localStorage.getItem('doge_security_unlocked') === 'true';
    
    if (isLoggedIn && isPinVerified && isSecurityUnlocked) {
      console.log("✅ SUCCESS: PIN authentication after logout works correctly!");
      currentState = TEST_STATES.COMPLETE;
      localStorage.setItem('doge_pin_logout_test_progress', currentState);
    } else {
      console.error("❌ FAILED: PIN authentication after logout did not complete properly");
      currentState = TEST_STATES.FAILED;
      localStorage.setItem('doge_pin_logout_test_progress', currentState);
    }
    
    logTestState();
  }
  
  // Reset test state
  function resetTest() {
    console.log("🔄 Resetting PIN authentication test");
    
    // Clear test state
    localStorage.removeItem('doge_pin_logout_test_progress');
    localStorage.removeItem('doge_recent_logout');
    
    // Reset all auth flags
    localStorage.removeItem('doge_pin_verified');
    localStorage.removeItem('doge_password_verified');
    localStorage.removeItem('doge_security_unlocked');
    localStorage.removeItem('doge_logged_in');
    localStorage.removeItem('doge_pin_manually_entered');
    
    // Reset current state
    currentState = TEST_STATES.INITIAL;
    
    console.log("✅ Test reset complete - reloading page");
    setTimeout(() => {
      window.location.reload();
    }, 500);
  }
  
  // Progress test based on current state
  function progressTest() {
    logTestState();
    
    switch (currentState) {
      case TEST_STATES.INITIAL:
        setupTest();
        break;
      
      case TEST_STATES.SETUP:
        simulateLogout();
        break;
      
      case TEST_STATES.LOGGED_OUT:
        testPINAuthentication();
        break;
      
      case TEST_STATES.PIN_VERIFIED:
        checkLoginStatus();
        break;
      
      case TEST_STATES.COMPLETE:
        console.log("🎉 Test completed successfully! You can reset the test to run it again.");
        break;
      
      case TEST_STATES.FAILED:
        console.log("❌ Test failed. You can reset the test to try again.");
        break;
      
      default:
        console.error("Unknown test state:", currentState);
    }
  }
  
  // Expose test functions to window
  window.progressPINLogoutTest = progressTest;
  window.resetPINLogoutTest = resetTest;
  
  console.log("🧪 PIN authentication after logout test script loaded");
  console.log("To proceed with test, run: window.progressPINLogoutTest()");
  console.log("To reset test, run: window.resetPINLogoutTest()");
})();