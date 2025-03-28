/**
 * Utility script to fix and debug two-factor authentication in DogeWallet
 * This script provides methods to fix 2FA, diagnose issues, and force-unlock
 * the wallet when necessary.
 */

// Fix two-factor authentication by setting all flags to true
window.fix2FA = function() {
  localStorage.setItem('doge_password_verified', 'true');
  localStorage.setItem('doge_pin_verified', 'true');
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  // CRITICAL: Disable security protection entirely to bypass the screen
  try {
    const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
    // Save original settings to restore later
    localStorage.setItem('doge_original_security_settings', JSON.stringify(securitySettings));
    
    // Disable both verification methods
    securitySettings.passwordProtection = false;
    securitySettings.pinProtection = false;
    localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
    
    console.log('✅ Security protection temporarily disabled for emergency bypass');
  } catch (e) {
    console.error('Error updating security settings:', e);
  }
  
  console.log('✅ All authentication flags set to TRUE');
  console.log('🔓 Wallet should now be unlocked on next navigation');
  
  // Force reload to apply changes
  window.location.reload();
};

// Force unlock the wallet - emergency bypass for stuck states
window.forceUnlock = function() {
  const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
  
  // Clear existing verification flags
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  
  // Set bypass flags
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  // Disable PIN and password protection temporarily
  if (securitySettings && typeof securitySettings === 'object') {
    const tempSettings = {
      ...securitySettings,
      passwordProtection: false,
      pinProtection: false
    };
    localStorage.setItem('doge_security_settings', JSON.stringify(tempSettings));
  }
  
  console.log('🔑 Emergency bypass activated');
  console.log('⚠️ Warning: Security protections temporarily disabled');
  console.log('👉 Remember to re-enable security settings after using this bypass');
  
  // Force reload
  window.location.reload();
};

// Debug helper to log current auth state
window.logStorageState = function() {
  const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
  
  const authState = {
    isLoggedIn: localStorage.getItem('doge_logged_in') === 'true',
    passwordVerified: localStorage.getItem('doge_password_verified') === 'true',
    pinVerified: localStorage.getItem('doge_pin_verified') === 'true',
    securityUnlocked: localStorage.getItem('doge_security_unlocked') === 'true',
    testMode: localStorage.getItem('doge_test_mode') === 'true',
    testAuthType: localStorage.getItem('doge_test_auth_type'),
    passwordProtectionEnabled: securitySettings.passwordProtection === true,
    pinProtectionEnabled: securitySettings.pinProtection === true,
  };
  
  console.table(authState);
  
  // Diagnose common problems
  if (authState.testMode && authState.testAuthType === 'two_factor') {
    if (authState.passwordVerified && authState.pinVerified && !authState.securityUnlocked) {
      console.warn('⚠️ Issue detected: Both factors verified but security not unlocked');
      console.log('👉 Suggested fix: Run window.fix2FA() to complete authentication');
    } else if ((authState.passwordVerified || authState.pinVerified) && !authState.securityUnlocked) {
      console.log('⚠️ Two-factor authentication in progress...');
      console.log(`✅ ${authState.passwordVerified ? 'Password' : 'PIN'} verified`);
      console.log(`❌ ${!authState.passwordVerified ? 'Password' : 'PIN'} not verified yet`);
    }
  }
  
  return authState;
};

// Utility to reset test state for fresh testing
window.resetTwoFactorTest = function() {
  // Clear all auth flags
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  localStorage.removeItem('doge_security_unlocked');
  
  // Keep logged in state
  localStorage.setItem('doge_logged_in', 'true');
  
  // Set up test mode
  localStorage.setItem('doge_test_mode', 'true');
  localStorage.setItem('doge_test_auth_type', 'two_factor');
  
  // Set security settings
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
  
  console.log('🔄 Two-factor test state reset');
  console.log('👉 You must now verify both password and PIN to unlock');
  
  // Force reload
  window.location.reload();
};

// Utility to restore security settings after using the emergency bypass
window.restoreSecuritySettings = function() {
  // Check if we have original settings saved
  const originalSettings = localStorage.getItem('doge_original_security_settings');
  
  if (originalSettings) {
    try {
      // Restore original settings
      localStorage.setItem('doge_security_settings', originalSettings);
      console.log('✅ Original security settings restored:');
      console.log(JSON.parse(originalSettings));
      
      // Remove the backup
      localStorage.removeItem('doge_original_security_settings');
      
      // Force reload to apply changes
      window.location.reload();
    } catch (e) {
      console.error('Error restoring security settings:', e);
    }
  } else {
    console.warn('⚠️ No original security settings found to restore');
    console.log('👉 You may need to manually reconfigure your security settings');
  }
};

// Auto-load these functions on script execution 
console.log('🛠️ Two-factor authentication fix tools loaded:');
console.log('- window.fix2FA() - Fix by setting all auth flags to true');
console.log('- window.forceUnlock() - Emergency bypass (temporarily disables security)');
console.log('- window.restoreSecuritySettings() - Restore original security settings after bypass');
console.log('- window.logStorageState() - Debug current authentication state');
console.log('- window.resetTwoFactorTest() - Reset two-factor test for fresh testing');