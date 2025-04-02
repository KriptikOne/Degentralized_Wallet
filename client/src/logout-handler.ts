/**
 * Comprehensive Logout Handler
 * 
 * This module provides a thorough logout mechanism that ensures all authentication
 * state is properly cleared from both localStorage and sessionStorage while preserving
 * the credentials needed to log back in with the test methods.
 * 
 * It handles:
 * 1. Manual logout (profile icon, logout button)
 * 2. Inactivity timeout logout
 * 3. App closure or refresh
 * 4. Testing scenarios with consistent credentials
 */

/**
 * Performs a complete logout by clearing all authentication-related state
 * while preserving credentials for relogin
 */
export function performLogout(reason: 'manual' | 'timeout' | 'app_close' | 'test' = 'manual') {
  console.log(`Performing comprehensive logout (reason: ${reason})`);
  
  // Capture current auth type for proper test restoration
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
  
  // Mark as logged out
  localStorage.setItem("doge_logged_in", "false");
  localStorage.setItem("doge_security_unlocked", "false");
  
  // ENHANCED: More thoroughly clear all authentication-related flags
  // 1. Reset verification statuses
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_2fa_in_progress");
  localStorage.removeItem("doge_auth_complete");

  // 2. Clear any saved credentials during authentication flow
  localStorage.removeItem("doge_last_password_entry");
  localStorage.removeItem("doge_last_pin_entry");
  localStorage.removeItem("doge_test_password_value");
  localStorage.removeItem("doge_test_pin_value");
  
  // 3. Clear tab state and transitions
  localStorage.removeItem("doge_force_pin_tab");
  localStorage.removeItem("doge_force_password_tab");
  localStorage.removeItem("doge_auth_completion_pending");
  localStorage.removeItem("doge_auth_completion_timestamp");
  localStorage.removeItem("doge_auth_fixed_timestamp");
  localStorage.removeItem("doge_auth_test_access");
  
  // 4. Clear session storage too for thorough cleanup
  sessionStorage.removeItem("doge_password_verified");
  sessionStorage.removeItem("doge_pin_verified");
  sessionStorage.removeItem("doge_password_manually_entered");
  sessionStorage.removeItem("doge_pin_manually_entered");
  sessionStorage.removeItem("doge_security_unlocked");
  sessionStorage.removeItem("doge_logged_in");
  sessionStorage.removeItem("doge_test_password_value");
  sessionStorage.removeItem("doge_test_pin_value");
  sessionStorage.removeItem("doge_last_password_entry");
  sessionStorage.removeItem("doge_last_pin_entry");
  
  // 5. Set requires_auth flag to ensure login screen appears
  localStorage.setItem("doge_requires_auth", "true");
  
  // Set timestamp for logout for potential cooldown checks
  localStorage.setItem("doge_logout_timestamp", Date.now().toString());
  localStorage.setItem("doge_logout_reason", reason);
  
  // Handle test/demo mode differently to preserve test credentials
  if (isTestMode || isDemoMode) {
    // Ensure test credentials are available for next login
    if (testAuthType) {
      localStorage.setItem("doge_test_auth_type", testAuthType);
      
      // Setup security settings for this test auth type
      setupTestSecuritySettings(testAuthType);
    }
    
    // Set test username consistently
    localStorage.setItem("doge_username", "DeezNuts");
    console.log(`Preserving test/demo mode settings during logout - Auth type: ${testAuthType}`);
  } else {
    // In production mode, just preserve credentials but clear auth state
    console.log("Preserving user credentials during logout for later login");
  }
  
  // Clear any active auto-lock timer
  if (window.autoLockTimerId) {
    clearTimeout(window.autoLockTimerId);
    window.autoLockTimerId = undefined;
  }
  
  // Reset any active auth tabs to ensure proper initial state on relogin
  setupInitialAuthTab(testAuthType);
  
  // Broadcast logout event
  window.dispatchEvent(new CustomEvent('doge-logout', {
    detail: { reason, timestamp: Date.now() }
  }));
  
  // Also dispatch storage event for components watching localStorage
  window.dispatchEvent(
    new StorageEvent("storage", {
      key: "doge_logged_in",
      newValue: "false",
    })
  );
}

/**
 * Sets up the correct security settings for test authentication
 */
function setupTestSecuritySettings(testAuthType: string | null) {
  interface SecuritySettings {
    passwordProtection: boolean;
    pinProtection: boolean;
    password?: string;
    pin?: string;
    requireOnStartup: boolean;
    autoLock: boolean;
    inactivityTimeout: number;
  }
  
  // Default test security settings
  let securitySettings: SecuritySettings = {
    passwordProtection: false,
    pinProtection: false,
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  try {
    // Attempt to preserve existing settings like timeouts
    const existingSettings = localStorage.getItem("doge_security_settings");
    if (existingSettings) {
      securitySettings = {
        ...securitySettings,
        ...JSON.parse(existingSettings)
      };
    }
  } catch (e) {
    console.error("Failed to parse security settings:", e);
  }
  
  // Configure security settings based on the test auth type
  if (testAuthType === "password") {
    securitySettings.passwordProtection = true;
    securitySettings.pinProtection = false;
    securitySettings.password = "DOGECOIN";
  } else if (testAuthType === "pin") {
    securitySettings.passwordProtection = false;
    securitySettings.pinProtection = true;
    securitySettings.pin = "4269";
  } else if (testAuthType === "two_factor") {
    securitySettings.passwordProtection = true;
    securitySettings.pinProtection = true;
    securitySettings.password = "DOGECOIN";
    securitySettings.pin = "4269";
  }
  
  // Update settings
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
}

/**
 * Sets the initial authentication tab based on the authentication type
 */
function setupInitialAuthTab(testAuthType: string | null) {
  if (testAuthType === "password") {
    localStorage.setItem("doge_active_auth_tab", "password");
  } else if (testAuthType === "pin") {
    localStorage.setItem("doge_active_auth_tab", "pin");
  } else if (testAuthType === "two_factor") {
    // For two factor, always start with password tab
    localStorage.setItem("doge_active_auth_tab", "password");
  }
}

/**
 * Set up event listeners for various logout scenarios
 */
export function initLogoutHandlers() {
  console.log("Initializing comprehensive logout handlers");
  
  // Listen for manual logout events from header component
  window.addEventListener('doge-logout', (event: Event) => {
    const customEvent = event as CustomEvent;
    const reason = customEvent.detail?.reason || 'manual';
    performLogout(reason);
  });
  
  // Handle app closure with beforeunload
  window.addEventListener('beforeunload', () => {
    // Only perform cleanup if not staying logged in between sessions
    const stayLoggedIn = localStorage.getItem("doge_stay_logged_in") === "true";
    if (!stayLoggedIn) {
      // Don't actually log out on page refresh or close if "stay logged in" is enabled
      performLogout('app_close');
    }
  });
  
  // Check for inactivity and perform automatic logout
  const checkInactivity = () => {
    // Only check if logged in
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    if (!isLoggedIn) return;
    
    // Check if security settings require inactivity timeout
    try {
      const securitySettings = JSON.parse(localStorage.getItem("doge_security_settings") || "{}");
      if (securitySettings.autoLock && securitySettings.inactivityTimeout) {
        const lastActivity = parseInt(localStorage.getItem("doge_last_activity") || "0");
        const currentTime = Date.now();
        const timeoutMs = securitySettings.inactivityTimeout * 60 * 1000; // Convert minutes to ms
        
        if (lastActivity > 0 && (currentTime - lastActivity) > timeoutMs) {
          console.log(`Inactive for ${securitySettings.inactivityTimeout} minutes - auto-logging out`);
          // Perform logout due to inactivity
          performLogout('timeout');
          
          // Show notification or toast about timeout
          // Use alert as fallback notification method
          alert('Your session has been locked due to inactivity.');
          
          // Reload page to enforce login screen if needed
          if (window.location.pathname !== '/' && 
              window.location.pathname !== '/login' && 
              window.location.pathname !== '/auth-test') {
            window.location.href = '/';
          } else {
            // If already on main page, just refresh state
            window.location.reload();
          }
        }
      }
    } catch (error) {
      console.error("Error checking inactivity timeout:", error);
    }
  };
  
  // Check inactivity every minute
  const inactivityInterval = setInterval(checkInactivity, 60000);
  
  // Update activity timestamp on user interaction
  const updateActivity = () => {
    // Only update if logged in
    if (localStorage.getItem("doge_logged_in") === "true") {
      localStorage.setItem("doge_last_activity", Date.now().toString());
    }
  };
  
  // Track user activity
  ['mousedown', 'keydown', 'touchstart', 'scroll'].forEach(eventType => {
    window.addEventListener(eventType, updateActivity, { passive: true });
  });
  
  // Initial activity timestamp
  updateActivity();
  
  return () => {
    // Clean up event listeners
    window.removeEventListener('doge-logout', () => {});
    window.removeEventListener('beforeunload', () => {});
    ['mousedown', 'keydown', 'touchstart', 'scroll'].forEach(eventType => {
      window.removeEventListener(eventType, updateActivity);
    });
    
    // Clear inactivity check interval
    clearInterval(inactivityInterval);
  };
}

/**
 * Triggers a manual logout
 */
export function triggerLogout(reason: 'manual' | 'timeout' | 'test' = 'manual') {
  window.dispatchEvent(new CustomEvent('doge-logout', {
    detail: { reason, timestamp: Date.now() }
  }));
}

/**
 * Clear any temporary post-logout flags that should be reset on a fresh app load
 */
export function clearPostLogoutFlags() {
  const hasPostLogoutFlag = localStorage.getItem("doge_post_logout") === "true";
  
  if (hasPostLogoutFlag) {
    console.log("Detected recent logout, clearing temporary flags");
    localStorage.removeItem("doge_post_logout");
    
    // Double-check that we're still marked as requiring authentication
    localStorage.setItem("doge_requires_auth", "true");
    
    // Ensure all authentication flags are cleared
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.removeItem("doge_logged_in");
    
    // Clear auth test access flag
    localStorage.removeItem("doge_auth_test_access");
    
    // Also clear any auth transition flags
    localStorage.removeItem("doge_auth_completion_pending");
    localStorage.removeItem("doge_auth_fixed_timestamp");
    localStorage.removeItem("doge_force_pin_tab");
    localStorage.removeItem("doge_force_password_tab");
  }
}

/**
 * Checks if the user was recently logged out
 */
export function wasRecentlyLoggedOut(timeframeMs: number = 5000): boolean {
  try {
    const timestamp = localStorage.getItem("doge_logout_timestamp");
    if (!timestamp) return false;
    
    const logoutTime = parseInt(timestamp);
    const currentTime = Date.now();
    
    return currentTime - logoutTime < timeframeMs;
  } catch (e) {
    return false;
  }
}

/**
 * Clear the logout flags once they're no longer needed
 */
export function clearLogoutFlags() {
  localStorage.removeItem("doge_logout_timestamp");
  localStorage.removeItem("doge_logout_reason");
}