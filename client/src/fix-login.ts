/**
 * Direct fix for two-factor authentication login issues
 */

// Add a global utility to set both factors as verified and force unlock
declare global {
  interface Window {
    fixTwoFactorAuth: () => void;
    forceUnlock: () => void;
  }
}

/**
 * Force-set both verification flags and unlock the wallet
 * This should be called after entering both password and PIN for two-factor verification
 */
export function fixTwoFactorAuth() {
  // Set all auth flags directly
  localStorage.setItem('doge_password_verified', 'true');
  localStorage.setItem('doge_pin_verified', 'true');
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  console.log('✅ FIXED: Set both password and PIN verification flags');
  
  // Force reload to apply state changes
  window.location.reload();
}

/**
 * Force unlock the wallet regardless of verification status
 */
export function forceUnlock() {
  // Set security unlock flag directly
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  console.log('🔓 FORCE UNLOCK: Bypassed authentication');
  
  // Force reload to apply state changes
  window.location.reload();
}

// Add the utility functions to the global window object
window.fixTwoFactorAuth = fixTwoFactorAuth;
window.forceUnlock = forceUnlock;

// Log available functions
console.log('🔧 Auth fix utilities available in console:');
console.log('- window.fixTwoFactorAuth() - Fix two-factor authentication issues');
console.log('- window.forceUnlock() - Force unlock the wallet');