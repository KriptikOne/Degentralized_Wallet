// Direct authentication bypass utility for Dogecoin Wallet
// This provides global functions to handle all authentication methods

// Make the functions available globally
declare global {
  interface Window {
    fix2FA: () => void;
    forceUnlock: () => void;
    logStorageState: () => void;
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
  // Set the main security unlock flag directly
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  console.log('🔓 FORCE UNLOCK APPLIED - Security bypass active');
  
  // Force reload to apply changes
  window.location.reload();
}

// Utility to log all authentication-related storage state
export function logStorageState() {
  const state = {
    logged_in: localStorage.getItem('doge_logged_in') === 'true',
    password_verified: localStorage.getItem('doge_password_verified') === 'true',
    pin_verified: localStorage.getItem('doge_pin_verified') === 'true',
    security_unlocked: localStorage.getItem('doge_security_unlocked') === 'true',
    test_mode: localStorage.getItem('doge_test_mode') === 'true',
    test_auth_type: localStorage.getItem('doge_test_auth_type'),
    username: localStorage.getItem('doge_username')
  };
  
  console.log('🔐 CURRENT AUTH STATE:', state);
  return state;
}

// Add the utility functions to the global window object when this file is loaded
if (typeof window !== 'undefined') {
  window.fix2FA = fix2FA;
  window.forceUnlock = forceUnlock;
  window.logStorageState = logStorageState;
  
  // Log available functions
  console.log('🔧 Auth bypass tools available in console:');
  console.log('- window.fix2FA() - Fix two-factor authentication issues');
  console.log('- window.forceUnlock() - Force unlock the wallet regardless of auth state');
  console.log('- window.logStorageState() - Log current authentication storage state');
}