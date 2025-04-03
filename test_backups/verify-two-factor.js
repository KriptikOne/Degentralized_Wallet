// Script to verify that two-factor authentication works properly
// To use: Load the app, then run this script in the browser console

function setupTwoFactorTest() {
  console.log("🧪 SETTING UP TWO-FACTOR AUTHENTICATION TEST");
  
  // First clear all existing auth state
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  localStorage.removeItem('doge_security_unlocked');
  localStorage.removeItem('doge_demo_mode');
  localStorage.removeItem('doge_test_mode');
  localStorage.removeItem('doge_pin_test');
  localStorage.removeItem('doge_password_manually_entered');
  localStorage.removeItem('doge_pin_manually_entered');
  localStorage.setItem('doge_test_mode_disabled', 'true');
  
  // Set up a two-factor security configuration
  const twoFactorSettings = {
    passwordProtection: true,
    passwordEnabled: true,
    pinProtection: true,
    pinEnabled: true,
    password: "mypassword",
    pin: "1234",
    requireOnStartup: true,
    inactivityTimeout: 15
  };
  
  // Save security settings
  localStorage.setItem('doge_security_settings', JSON.stringify(twoFactorSettings));
  
  // Make sure we're logged in but not authenticated
  localStorage.setItem('doge_logged_in', 'true');
  localStorage.removeItem('doge_security_unlocked');
  
  // Set test mode and auth type manually
  localStorage.setItem('doge_test_auth_type', 'two_factor');
  
  console.log("✅ Two-factor authentication test setup complete!");
  console.log("🔄 Please refresh the page to see the authentication screen");
  console.log("   You should be required to enter both password and PIN");
  console.log("   Test password: mypassword");
  console.log("   Test PIN: 1234");
}

function checkTwoFactorStatus() {
  console.log("🧪 CHECKING TWO-FACTOR AUTHENTICATION STATUS");
  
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
      
      if (passwordEnabled && pinEnabled) {
        console.log("✅ CORRECT CONFIGURATION: Two-factor authentication is set up properly");
      } else {
        console.log("❌ INCORRECT CONFIGURATION: Not in two-factor mode");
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
  
  // Check for proper security unlock
  if (passwordVerified && pinVerified && securityUnlocked) {
    console.log("✅ CORRECT STATE: Both factors verified and security unlocked");
  } else if (passwordVerified && !pinVerified) {
    console.log("⚠️ INTERMEDIATE STATE: Password verified but PIN not verified");
  } else if (!passwordVerified && pinVerified) {
    console.log("⚠️ INTERMEDIATE STATE: PIN verified but password not verified");
  } else if (!passwordVerified && !pinVerified && !securityUnlocked) {
    console.log("⚠️ INITIAL STATE: Neither factor verified, security not unlocked");
  } else {
    console.log("❌ INCONSISTENT STATE: Security unlocked without both factors verified");
  }
}

// Simulate entering password and PIN verification
function simulateVerification() {
  console.log("🧪 SIMULATING TWO-FACTOR VERIFICATION");
  
  // First password verified
  localStorage.setItem('doge_password_verified', 'true');
  localStorage.setItem('doge_password_manually_entered', 'true');
  
  console.log("✅ Password verification simulated");
  console.log("   (In the real app at this point you would be shown the PIN screen)");
  
  // Then PIN verified
  localStorage.setItem('doge_pin_verified', 'true');
  localStorage.setItem('doge_pin_manually_entered', 'true');
  
  // Finally, security unlocked
  localStorage.setItem('doge_security_unlocked', 'true');
  
  console.log("✅ PIN verification simulated");
  console.log("✅ Security unlocked");
  console.log("   (In the real app you would now be redirected to the main app)");
  
  // Check the final state
  checkTwoFactorStatus();
}

// Expose functions globally
window.setupTwoFactorTest = setupTwoFactorTest;
window.checkTwoFactorStatus = checkTwoFactorStatus;
window.simulateVerification = simulateVerification;

console.log("ℹ️ Two-factor authentication test script loaded.");
console.log("- Run window.setupTwoFactorTest() to set up two-factor authentication");
console.log("- Run window.checkTwoFactorStatus() to check the current authentication state");
console.log("- Run window.simulateVerification() to simulate completing both verification steps");