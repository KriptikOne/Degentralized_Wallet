/**
 * This file provides utilities for setting up and testing two-factor authentication
 * Use window.setupTwoFactorTest() from the console to enable the two-factor testing mode
 */

// Add global utility function to window
declare global {
  interface Window {
    setupTwoFactorTest: () => void;
    setupPinTest: () => void;
    setupPasswordTest: () => void;
    resetWalletState: () => void;
  }
}

/**
 * Set up the application for two-factor authentication testing
 * This will require both password and PIN verification
 */
export function setupTwoFactorTest() {
  // Clear existing auth flags
  localStorage.removeItem('doge_security_unlocked');
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  
  // Set test mode flags
  localStorage.setItem('doge_test_mode', 'true');
  localStorage.setItem('doge_test_auth_type', 'two_factor');
  localStorage.setItem('doge_logged_in', 'true');
  
  // Create test security settings
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: 'DOGECOIN',
    pin: '4269',
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  // Save settings
  localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
  
  // Force reload to apply settings
  window.location.reload();
}

/**
 * Set up the application for PIN-only authentication testing
 */
export function setupPinTest() {
  // Clear existing auth flags
  localStorage.removeItem('doge_security_unlocked');
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  
  // Set test mode flags
  localStorage.setItem('doge_test_mode', 'true');
  localStorage.setItem('doge_test_auth_type', 'pin');
  localStorage.setItem('doge_logged_in', 'true');
  
  // Create test security settings
  const securitySettings = {
    passwordProtection: false,
    pinProtection: true,
    password: '',
    pin: '4269',
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  // Save settings
  localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
  
  // Force reload to apply settings
  window.location.reload();
}

/**
 * Set up the application for password-only authentication testing
 */
export function setupPasswordTest() {
  // Clear existing auth flags
  localStorage.removeItem('doge_security_unlocked');
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  
  // Set test mode flags
  localStorage.setItem('doge_test_mode', 'true');
  localStorage.setItem('doge_test_auth_type', 'password');
  localStorage.setItem('doge_logged_in', 'true');
  
  // Create test security settings
  const securitySettings = {
    passwordProtection: true,
    pinProtection: false,
    password: 'DOGECOIN',
    pin: '',
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  // Save settings
  localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
  
  // Force reload to apply settings
  window.location.reload();
}

/**
 * Reset the wallet state completely
 */
export function resetWalletState() {
  // Remove all auth flags
  localStorage.removeItem('doge_security_unlocked');
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  localStorage.removeItem('doge_test_mode');
  localStorage.removeItem('doge_test_auth_type');
  localStorage.removeItem('doge_logged_in');
  
  // Force page reload
  window.location.reload();
}

// Add global utility functions to window object
window.setupTwoFactorTest = setupTwoFactorTest;
window.setupPinTest = setupPinTest;
window.setupPasswordTest = setupPasswordTest;
window.resetWalletState = resetWalletState;

// Initialize test functions message
console.log('🧪 Test functions available in console:');
console.log('- window.setupTwoFactorTest() - Set up two-factor authentication test');
console.log('- window.setupPinTest() - Set up PIN-only authentication test');
console.log('- window.setupPasswordTest() - Set up password-only authentication test');
console.log('- window.resetWalletState() - Reset wallet state completely');