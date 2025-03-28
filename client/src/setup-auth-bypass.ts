// Enhanced authentication utility for Dogecoin Wallet
// This provides global functions to handle all authentication methods
// with improved diagnostics for the two-factor auth flow

// Make the functions available globally
declare global {
  interface Window {
    fix2FA: () => void;
    forceUnlock: () => void;
    logStorageState: () => any;
    resetTwoFactorTest: () => void;
  }
}

// Fix two-factor authentication by setting both verification flags
export function fix2FA() {
  // Set all authentication flags to true
  localStorage.setItem('doge_password_verified', 'true');
  localStorage.setItem('doge_pin_verified', 'true');
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  console.log('✅ Authentication bypass applied: Both password and PIN verified');
  console.log('🔓 Wallet should now be unlocked');
  
  // Force reload to apply changes
  window.location.reload();
}

// Force unlock the wallet regardless of verification state
export function forceUnlock() {
  // Extract security settings to temporarily disable protection
  const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
  
  // Clear existing verification flags
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  
  // Set the main security unlock flags directly
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  // Disable PIN and password protection temporarily if we have security settings
  if (securitySettings && typeof securitySettings === 'object') {
    const tempSettings = {
      ...securitySettings,
      passwordProtection: false,
      pinProtection: false
    };
    localStorage.setItem('doge_security_settings', JSON.stringify(tempSettings));
    console.log('⚠️ Warning: Security protections temporarily disabled');
    console.log('👉 Remember to re-enable security settings after using this bypass');
  }
  
  console.log('🔓 FORCE UNLOCK APPLIED - Security bypass active');
  
  // Force reload to apply changes
  window.location.reload();
}

// Utility to log all authentication-related storage state
export function logStorageState() {
  // Extract security settings to check protection status
  const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
  
  const state = {
    logged_in: localStorage.getItem('doge_logged_in') === 'true',
    password_verified: localStorage.getItem('doge_password_verified') === 'true',
    pin_verified: localStorage.getItem('doge_pin_verified') === 'true',
    security_unlocked: localStorage.getItem('doge_security_unlocked') === 'true',
    test_mode: localStorage.getItem('doge_test_mode') === 'true',
    test_auth_type: localStorage.getItem('doge_test_auth_type'),
    username: localStorage.getItem('doge_username'),
    password_protection_enabled: securitySettings.passwordProtection === true,
    pin_protection_enabled: securitySettings.pinProtection === true
  };
  
  console.table(state);
  
  // Diagnose common problems
  if (state.test_mode && state.test_auth_type === 'two_factor') {
    if (state.password_verified && state.pin_verified && !state.security_unlocked) {
      console.warn('⚠️ Issue detected: Both factors verified but security not unlocked');
      console.log('👉 Suggested fix: Run window.fix2FA() to complete authentication');
    } else if ((state.password_verified || state.pin_verified) && !state.security_unlocked) {
      console.log('⚠️ Two-factor authentication in progress...');
      console.log(`✅ ${state.password_verified ? 'Password' : 'PIN'} verified`);
      console.log(`❌ ${!state.password_verified ? 'Password' : 'PIN'} not verified yet`);
    }
  }
  
  return state;
}

// Utility to reset test state for fresh testing
export function resetTwoFactorTest() {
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
}

// Add the utility functions to the global window object when this file is loaded
if (typeof window !== 'undefined') {
  window.fix2FA = fix2FA;
  window.forceUnlock = forceUnlock;
  window.logStorageState = logStorageState;
  window.resetTwoFactorTest = resetTwoFactorTest;
  
  // Log available functions
  console.log('🔧 Auth bypass tools available in console:');
  console.log('- window.fix2FA() - Fix two-factor authentication issues');
  console.log('- window.forceUnlock() - Force unlock the wallet (emergency bypass)');
  console.log('- window.logStorageState() - Log current authentication storage state');
  console.log('- window.resetTwoFactorTest() - Reset two-factor test state for fresh testing');
}