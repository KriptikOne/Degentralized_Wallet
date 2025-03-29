// Script to verify that PIN-only authentication works properly
// To use: Load the app, then run this script in the browser console

function setupPINOnlyTest() {
  console.log("🧪 SETTING UP PIN-ONLY AUTHENTICATION TEST");
  
  // First clear all existing auth state
  localStorage.removeItem('doge_demo_mode');
  localStorage.removeItem('doge_test_mode');
  localStorage.removeItem('doge_test_auth_type');
  localStorage.removeItem('doge_pin_test');
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  localStorage.removeItem('doge_security_unlocked');
  localStorage.setItem('doge_test_mode_disabled', 'true');
  
  // Set up a PIN-only security configuration
  const pinOnlySettings = {
    passwordProtection: false,  // No password protection
    passwordEnabled: false,     // No password protection (new format)
    pinProtection: true,        // PIN protection enabled
    pinEnabled: true,           // PIN protection enabled (new format)
    pin: "1234",                // Test PIN
    requireOnStartup: true,     // Require on startup
    inactivityTimeout: 15       // 15 minute timeout
  };
  
  // Save security settings
  localStorage.setItem('doge_security_settings', JSON.stringify(pinOnlySettings));
  
  // Make sure we're logged in
  localStorage.setItem('doge_logged_in', 'true');
  
  console.log("✅ PIN-only authentication test setup complete!");
  console.log("🔄 Please refresh the page to see the PIN authentication screen");
  console.log("   The PIN screen should appear automatically with the PIN tab active");
  console.log("   Test PIN is: 1234");
}

function checkPINAuthentication() {
  console.log("🧪 CHECKING PIN AUTHENTICATION STATUS");
  
  // Check security settings
  try {
    const securitySettings = localStorage.getItem('doge_security_settings');
    if (securitySettings) {
      const settings = JSON.parse(securitySettings);
      
      const passwordEnabled = settings.passwordEnabled !== undefined 
        ? settings.passwordEnabled 
        : settings.passwordProtection;
        
      const pinEnabled = settings.pinEnabled !== undefined 
        ? settings.pinEnabled 
        : settings.pinProtection;
      
      console.log("✅ Security Settings:");
      console.log("   - Password Protection:", passwordEnabled ? "ENABLED" : "disabled");
      console.log("   - PIN Protection:", pinEnabled ? "ENABLED" : "disabled");
      
      if (!passwordEnabled && pinEnabled) {
        console.log("✅ CORRECT CONFIGURATION: PIN-only authentication is set up properly");
      } else {
        console.log("❌ INCORRECT CONFIGURATION: Not in PIN-only mode");
      }
    } else {
      console.log("❌ No security settings found");
    }
  } catch (e) {
    console.log("❌ Error parsing security settings:", e);
  }
  
  // Check verification state
  const passwordVerified = localStorage.getItem('doge_password_verified') === 'true';
  const pinVerified = localStorage.getItem('doge_pin_verified') === 'true';
  const securityUnlocked = localStorage.getItem('doge_security_unlocked') === 'true';
  
  console.log("✅ Verification State:");
  console.log("   - Password Verified:", passwordVerified ? "YES" : "NO");
  console.log("   - PIN Verified:", pinVerified ? "YES" : "NO");
  console.log("   - Security Unlocked:", securityUnlocked ? "YES" : "NO");
}

// Expose functions globally
window.setupPINOnlyTest = setupPINOnlyTest;
window.checkPINAuthentication = checkPINAuthentication;

console.log("ℹ️ PIN authentication test script loaded.");
console.log("- Run window.setupPINOnlyTest() to set up PIN-only authentication");
console.log("- Run window.checkPINAuthentication() to check the current authentication state");