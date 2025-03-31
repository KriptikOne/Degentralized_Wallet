/**
 * Authentication Fix Verification Script
 * 
 * This script verifies that our changes to the authentication flow are applied correctly.
 * It runs a series of tests to ensure each authentication mode works as expected.
 */

// Run all tests
function verifyAuthFixes() {
  console.log("🔍 Starting authentication fix verification...");
  
  // Test tab priority in two-factor authentication
  testTabPriorityFix();
  
  // Test PIN authentication
  testPinAuthentication();
  
  // Test that demo mode is properly cleared
  testDemoModeClear();
  
  console.log("✅ Authentication fix verification complete!");
}

// Test that tab priority works correctly in two-factor authentication
function testTabPriorityFix() {
  console.log("🧪 Testing tab priority fix...");
  
  // Set up test environment
  localStorage.setItem("doge_force_tab_combo", "true");
  localStorage.setItem("doge_force_password_tab", "true");
  localStorage.setItem("doge_force_pin_tab", "true");
  
  // Import the auth-state-manager
  import('./src/auth-state-manager.js').then(authStateManager => {
    // Initialize two-factor test environment
    authStateManager.initializeTestEnvironment("two_factor");
    
    // Verify that the priority is correct
    const forceTabCombo = localStorage.getItem("doge_force_tab_combo") === "true";
    const forcePasswordTab = localStorage.getItem("doge_force_password_tab") === "true";
    const forcePinTab = localStorage.getItem("doge_force_pin_tab") === "true";
    const activeTab = localStorage.getItem("doge_active_auth_tab");
    
    // Check if the tab priority is correct
    if (forceTabCombo && !forcePasswordTab && !forcePinTab && activeTab === "both") {
      console.log("✅ Tab priority fix verified - forceTabCombo correctly takes precedence");
    } else {
      console.error("❌ Tab priority fix failed - unexpected state:", {
        forceTabCombo,
        forcePasswordTab,
        forcePinTab,
        activeTab
      });
    }
  }).catch(error => {
    console.error("Failed to import auth-state-manager:", error);
  });
}

// Test that PIN authentication works correctly
function testPinAuthentication() {
  console.log("🧪 Testing PIN authentication...");
  
  // Reset state first
  resetAuthState();
  
  // Set up PIN authentication test
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "pin");
  
  // Import the auth-state-manager
  import('./src/auth-state-manager.js').then(authStateManager => {
    // Initialize PIN test environment
    authStateManager.initializeTestEnvironment("pin");
    
    // Verify PIN
    const pinVerified = authStateManager.verifyPIN("4269");
    
    // Check demo mode and wallet connection
    const isDemo = localStorage.getItem("doge_demo_mode") === "true";
    const walletConnection = localStorage.getItem("doge_wallet_connection");
    
    // Verify results
    if (pinVerified && !isDemo && walletConnection === "standard") {
      console.log("✅ PIN authentication fix verified");
    } else {
      console.error("❌ PIN authentication fix failed - unexpected state:", {
        pinVerified,
        isDemo,
        walletConnection
      });
    }
  }).catch(error => {
    console.error("Failed to import auth-state-manager:", error);
  });
}

// Test that demo mode is properly cleared during authentication
function testDemoModeClear() {
  console.log("🧪 Testing demo mode clearing...");
  
  // Reset state first
  resetAuthState();
  
  // Set up demo mode
  localStorage.setItem("doge_demo_mode", "true");
  localStorage.setItem("doge_wallet_connection", "demo");
  
  // Import the auth-state-manager
  import('./src/auth-state-manager.js').then(authStateManager => {
    // Initialize two-factor test environment
    authStateManager.initializeTestEnvironment("two_factor");
    
    // Check if demo mode was cleared
    const isDemoAfter = localStorage.getItem("doge_demo_mode") === "true";
    const walletConnectionAfter = localStorage.getItem("doge_wallet_connection");
    
    // Verify results
    if (!isDemoAfter && walletConnectionAfter === "standard") {
      console.log("✅ Demo mode clearing verified");
    } else {
      console.error("❌ Demo mode clearing failed - unexpected state:", {
        isDemoAfter,
        walletConnectionAfter
      });
    }
  }).catch(error => {
    console.error("Failed to import auth-state-manager:", error);
  });
}

// Helper function to reset auth state
function resetAuthState() {
  const authKeys = [
    'doge_logged_in',
    'doge_password_verified',
    'doge_pin_verified',
    'doge_security_unlocked',
    'doge_requires_auth',
    'doge_password_manually_entered',
    'doge_pin_manually_entered',
    'doge_2fa_first_factor_complete',
    'doge_auth_in_progress',
    'doge_force_pin_tab',
    'doge_force_password_tab',
    'doge_force_tab_combo',
    'doge_show_tab_combo',
    'doge_prevent_tab_switching',
    'doge_fresh_2fa_session',
    'doge_auth_completion_pending',
    'doge_test_mode',
    'doge_test_auth_type',
    'doge_auth_reason',
    'doge_active_auth_tab',
    'doge_wallet_connection',
    'doge_demo_mode'
  ];
  
  authKeys.forEach(key => {
    localStorage.removeItem(key);
  });
  
  console.log("✅ Auth state reset complete");
}

// Run the verification tests
console.log("🚀 Starting authentication fix verification...");
verifyAuthFixes();