/**
 * Comprehensive Logout Module
 * 
 * This module provides a thorough logout mechanism that ensures all auth state is properly
 * cleared, regardless of how the user logs out (profile icon, inactivity timeout, app closure).
 * 
 * It provides:
 * 1. Complete state clearing from localStorage and sessionStorage
 * 2. Input field resetting
 * 3. Tab state resetting
 * 4. Verification flag clearing
 */

/**
 * Perform a comprehensive logout, clearing all authentication state
 * @param reason The reason for logout (e.g. 'user_action', 'inactivity', 'app_close')
 */
export function performLogout(reason: 'user_action' | 'inactivity' | 'app_close' | 'security' = 'user_action') {
  console.log(`Performing comprehensive logout (reason: ${reason})`);
  
  // Store the time of logout to help with detecting re-login attempts
  localStorage.setItem('doge_last_logout_time', Date.now().toString());
  localStorage.setItem('doge_last_logout_reason', reason);
  
  // Optionally preserve credentials in a special storage location for easier re-login
  // These will only be used as suggestions and still require re-authentication
  const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
  if (securitySettings) {
    try {
      console.log('Preserving user credentials during logout for later login');
      localStorage.setItem('doge_stored_credentials', JSON.stringify({
        passwordProtection: securitySettings.passwordProtection,
        pinProtection: securitySettings.pinProtection
      }));
    } catch (error) {
      console.error('Error preserving credentials:', error);
    }
  }
  
  // CRITICAL: Clear all authentication flags
  
  // 1. Clear all verification flags
  localStorage.removeItem('doge_password_verified');
  localStorage.removeItem('doge_pin_verified');
  localStorage.removeItem('doge_password_manually_entered');
  localStorage.removeItem('doge_pin_manually_entered');
  localStorage.removeItem('doge_security_unlocked');
  localStorage.removeItem('doge_logged_in');
  
  // 2. Clear all test mode and auth type flags
  localStorage.removeItem('doge_test_in_progress');
  localStorage.removeItem('doge_test_auth_type');
  
  // 3. Clear stored credential values used during authentication
  localStorage.removeItem('doge_last_password_entry');
  localStorage.removeItem('doge_last_pin_entry');
  localStorage.removeItem('doge_test_password_value');
  localStorage.removeItem('doge_test_pin_value');
  
  // 4. Clear tab state and transitions
  localStorage.removeItem('doge_active_auth_tab');
  localStorage.removeItem('doge_force_pin_tab');
  localStorage.removeItem('doge_force_password_tab');
  localStorage.removeItem('doge_auth_completion_pending');
  localStorage.removeItem('doge_auth_completion_timestamp');
  localStorage.removeItem('doge_auth_fixed_timestamp');
  
  // 5. Set requires_auth flag to ensure login screen appears
  localStorage.setItem('doge_requires_auth', 'true');
  
  // 6. Also clear sessionStorage to be thorough
  sessionStorage.removeItem('doge_password_verified');
  sessionStorage.removeItem('doge_pin_verified');
  sessionStorage.removeItem('doge_password_manually_entered');
  sessionStorage.removeItem('doge_pin_manually_entered');
  sessionStorage.removeItem('doge_security_unlocked');
  sessionStorage.removeItem('doge_logged_in');
  sessionStorage.removeItem('doge_test_password_value');
  sessionStorage.removeItem('doge_test_pin_value');
  sessionStorage.removeItem('doge_last_password_entry');
  sessionStorage.removeItem('doge_last_pin_entry');
  sessionStorage.removeItem('doge_requires_auth');
  sessionStorage.removeItem('doge_test_in_progress');
  
  // 7. Clear any pending auth fix states
  localStorage.removeItem('doge_auth_reason');
  sessionStorage.removeItem('doge_auth_reason');
  
  // 8. Set a flag to detect first app load after logout
  localStorage.setItem('doge_post_logout', 'true');
  
  // Update activity timestamp to prevent immediate inactivity timeout
  localStorage.setItem('doge_last_activity', Date.now().toString());
}

/**
 * Clear any temporary post-logout flags that should be reset on a fresh app load
 */
export function clearPostLogoutFlags() {
  const hasPostLogoutFlag = localStorage.getItem('doge_post_logout') === 'true';
  
  if (hasPostLogoutFlag) {
    console.log('Detected recent logout, clearing temporary flags');
    localStorage.removeItem('doge_post_logout');
    
    // Ensure we're still marked as requiring authentication
    localStorage.setItem('doge_requires_auth', 'true');
  }
}

/**
 * Initialize logout handlers for various scenarios
 */
export function initLogoutHandlers() {
  console.log('Initializing comprehensive logout handlers');
  
  // Clear post-logout flags on startup
  clearPostLogoutFlags();
  
  // Set up beforeunload handler for app closure
  window.addEventListener('beforeunload', () => {
    // Only perform logout if currently logged in
    if (localStorage.getItem('doge_logged_in') === 'true') {
      performLogout('app_close');
    }
  });
  
  // Also check last activity timestamp for inactivity timeout
  const checkInactivity = () => {
    // Check if security settings require inactivity timeout
    const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
    if (securitySettings.autoLock && securitySettings.inactivityTimeout) {
      const lastActivity = parseInt(localStorage.getItem('doge_last_activity') || '0');
      const currentTime = Date.now();
      const timeoutMs = securitySettings.inactivityTimeout * 60 * 1000; // Convert minutes to ms
      
      if (lastActivity > 0 && (currentTime - lastActivity) > timeoutMs) {
        // Perform logout due to inactivity
        performLogout('inactivity');
        
        // Reload page to enforce login screen
        window.location.reload();
      }
    }
  };
  
  // Check inactivity every minute
  setInterval(checkInactivity, 60000);
  
  // Update activity timestamp on user interaction
  ['mousedown', 'keydown', 'touchstart', 'scroll'].forEach(eventType => {
    window.addEventListener(eventType, () => {
      // Only update if logged in
      if (localStorage.getItem('doge_logged_in') === 'true') {
        localStorage.setItem('doge_last_activity', Date.now().toString());
      }
    });
  });
}

// Initialize handlers when this file is imported
if (typeof window !== 'undefined') {
  // Expose the logout function to the window object for debugging
  (window as any).performLogout = performLogout;
  (window as any).clearPostLogoutFlags = clearPostLogoutFlags;
  
  // Auto-initialize logout handlers
  setTimeout(() => {
    initLogoutHandlers();
  }, 1000);
}