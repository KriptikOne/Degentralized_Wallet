/**
 * Emergency PIN Authentication Fix
 * 
 * This script specifically addresses issues with PIN authentication getting stuck
 * after logout/login cycles, ensuring proper state cleanup and verification.
 */

(function() {
  console.log("🔧 Emergency PIN Authentication Fix Loading...");
  
  /**
   * Force a clean PIN authentication state
   */
  function forceCleanPINAuthState() {
    console.log("🧹 Performing deep cleanup of PIN authentication state");
    
    // Log the current state first
    console.log("📊 Current authentication state:");
    console.log("- Logged in:", localStorage.getItem("doge_logged_in") === "true");
    console.log("- Security unlocked:", localStorage.getItem("doge_security_unlocked") === "true");
    console.log("- Password verified:", localStorage.getItem("doge_password_verified") === "true");
    console.log("- PIN verified:", localStorage.getItem("doge_pin_verified") === "true");
    console.log("- Requires auth:", localStorage.getItem("doge_requires_auth") === "true");
    console.log("- Auth type:", localStorage.getItem("doge_test_auth_type"));
    
    // Step 1: Clear all authentication state completely
    const authKeys = [
      "doge_logged_in",
      "doge_security_unlocked",
      "doge_password_verified",
      "doge_pin_verified",
      "doge_requires_auth",
      "doge_password_manually_entered",
      "doge_pin_manually_entered",
      "doge_2fa_first_factor_complete",
      "doge_auth_in_progress",
      "doge_force_pin_tab",
      "doge_force_password_tab",
      "doge_active_auth_tab",
      "doge_force_tab_combo",
      "doge_show_tab_combo",
      "doge_prevent_tab_switching",
      "doge_fresh_2fa_session",
      "doge_auth_completion_pending"
    ];
    
    // Clear all auth keys
    authKeys.forEach(key => localStorage.removeItem(key));
    
    // Step 2: Set up PIN-only mode correctly
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "pin");
    
    // Critical: Ensure PIN-only protection is set up correctly
    localStorage.setItem("doge_pin_protection_enabled", "true");
    localStorage.setItem("doge_password_protection_enabled", "false");
    
    // Password is auto-verified in PIN-only mode
    localStorage.setItem("doge_password_verified", "true");
    
    // Step 3: Set proper auth state for PIN login
    localStorage.setItem("doge_logged_in", "false");
    localStorage.setItem("doge_requires_auth", "true");
    localStorage.removeItem("doge_security_unlocked");
    
    // Step 4: Force PIN tab to be shown
    localStorage.setItem("doge_force_pin_tab", "true");
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    // Log the new state
    console.log("📊 New authentication state:");
    console.log("- Logged in:", localStorage.getItem("doge_logged_in") === "true");
    console.log("- Security unlocked:", localStorage.getItem("doge_security_unlocked") === "true");
    console.log("- Password verified:", localStorage.getItem("doge_password_verified") === "true");
    console.log("- PIN verified:", localStorage.getItem("doge_pin_verified") === "true");
    console.log("- Requires auth:", localStorage.getItem("doge_requires_auth") === "true");
    console.log("- PIN protection enabled:", localStorage.getItem("doge_pin_protection_enabled") === "true");
    console.log("- Password protection enabled:", localStorage.getItem("doge_password_protection_enabled") === "true");
    
    // Dispatch an event to notify the application
    const authFixEvent = new CustomEvent('doge_auth_fixed', { 
      detail: { 
        authType: 'pin',
        action: 'reset'
      }
    });
    window.dispatchEvent(authFixEvent);
    
    // Force a reload to apply changes
    console.log("🔄 Reloading page to apply changes...");
    
    // Show a visual indication that we're fixing the issue
    const indicator = document.createElement('div');
    indicator.style.position = 'fixed';
    indicator.style.top = '0';
    indicator.style.left = '0';
    indicator.style.width = '100%';
    indicator.style.backgroundColor = '#f59e0b';
    indicator.style.color = 'white';
    indicator.style.textAlign = 'center';
    indicator.style.padding = '8px';
    indicator.style.zIndex = '9999';
    indicator.innerHTML = '⚠️ Fixing PIN authentication state... Page will reload automatically.';
    document.body.appendChild(indicator);
    
    // Force an async logout/reset before reloading
    localStorage.setItem('doge_logged_in', 'false');
    localStorage.removeItem('doge_security_unlocked');
    localStorage.setItem('doge_requires_auth', 'true');
    
    // Delay reload to give the state time to update
    setTimeout(() => window.location.reload(), 1000);
    
    return true;
  }
  
  /**
   * Emergency function to fix PIN authentication if it's stuck after logout
   */
  function fixPINAuthAfterLogout() {
    console.log("🚨 Emergency PIN auth fix after logout");
    
    // Check if we're logged out but PIN protection is not working correctly
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    const isUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
    const isPINMode = localStorage.getItem("doge_test_auth_type") === "pin";
    
    if (isPINMode && (!isLoggedIn || !isUnlocked)) {
      console.log("💡 Detected PIN auth issue - applying emergency fix");
      
      // First set the required test mode flags
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_test_auth_type", "pin");
      
      // Force proper PIN authentication state
      localStorage.setItem("doge_password_verified", "true"); // Password always verified in PIN mode
      localStorage.setItem("doge_pin_verified", "false"); // PIN requires verification
      localStorage.setItem("doge_logged_in", "false"); // Not logged in yet
      localStorage.setItem("doge_requires_auth", "true"); // Auth is required
      localStorage.removeItem("doge_security_unlocked"); // Not unlocked yet
      
      // Force PIN tab to be shown
      localStorage.setItem("doge_force_pin_tab", "true");
      localStorage.setItem("doge_active_auth_tab", "pin");
      
      // Set up proper PIN protection flags
      localStorage.setItem("doge_pin_protection_enabled", "true");
      localStorage.setItem("doge_password_protection_enabled", "false");
      
      // Clean up any stale state
      localStorage.removeItem("doge_password_manually_entered");
      localStorage.removeItem("doge_pin_manually_entered");
      localStorage.removeItem("doge_2fa_first_factor_complete");
      localStorage.removeItem("doge_auth_in_progress");
      localStorage.removeItem("doge_auth_completion_pending");
      
      // Dispatch an event to notify the application
      const authFixEvent = new CustomEvent('doge_auth_fixed', { 
        detail: { 
          authType: 'pin',
          action: 'emergency_reset'
        }
      });
      window.dispatchEvent(authFixEvent);
      
      // Force a reload to apply changes
      console.log("🔄 Reloading page to apply changes...");
      
      // Show a visual indication that we're fixing the issue
      const indicator = document.createElement('div');
      indicator.style.position = 'fixed';
      indicator.style.top = '0';
      indicator.style.left = '0';
      indicator.style.width = '100%';
      indicator.style.backgroundColor = '#dc2626';
      indicator.style.color = 'white';
      indicator.style.textAlign = 'center';
      indicator.style.padding = '8px';
      indicator.style.zIndex = '9999';
      indicator.innerHTML = '🚨 Emergency PIN authentication fix applied - reloading...';
      document.body.appendChild(indicator);
      
      // Force an async logout/reset before reloading
      localStorage.setItem('doge_logged_in', 'false');
      localStorage.removeItem('doge_security_unlocked');
      localStorage.setItem('doge_requires_auth', 'true');
      
      // Delay reload to give the state time to update
      setTimeout(() => window.location.reload(), 1000);
      
      return true;
    } else {
      console.log("✅ PIN auth state appears normal, no fix needed");
      return false;
    }
  }
  
  // Add to window object for direct access
  window.forceCleanPINAuthState = forceCleanPINAuthState;
  window.fixPINAuthAfterLogout = fixPINAuthAfterLogout;
  
  // Automatically check and fix PIN authentication issues on page load
  setTimeout(() => {
    // Only auto-fix if in PIN mode and there appears to be an issue
    const isPINMode = localStorage.getItem("doge_test_auth_type") === "pin";
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
    const requiresAuth = localStorage.getItem("doge_requires_auth") === "true";
    
    if (isPINMode && requiresAuth && isLoggedIn && !pinVerified) {
      console.log("🚨 Detected PIN auth loop - applying automatic fix");
      forceCleanPINAuthState();
    } else if (isPINMode) {
      console.log("🔍 PIN mode detected - auth state looks normal");
    }
  }, 2000);
  
  console.log("✅ Emergency PIN Authentication Fix Loaded");
  
  // Create visual feedback for user
  setTimeout(() => {
    const feedback = document.createElement('div');
    feedback.style.position = 'fixed';
    feedback.style.bottom = '20px';
    feedback.style.right = '20px';
    feedback.style.backgroundColor = 'rgba(0, 150, 0, 0.8)';
    feedback.style.color = 'white';
    feedback.style.padding = '10px 15px';
    feedback.style.borderRadius = '5px';
    feedback.style.zIndex = '9999';
    feedback.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
    feedback.style.display = 'flex';
    feedback.style.alignItems = 'center';
    feedback.style.gap = '8px';
    
    const indicator = document.createElement('span');
    indicator.style.width = '8px';
    indicator.style.height = '8px';
    indicator.style.backgroundColor = 'white';
    indicator.style.borderRadius = '50%';
    indicator.style.display = 'inline-block';
    indicator.style.animation = 'pulse 2s infinite';
    
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { opacity: 0.4; }
        50% { opacity: 1; }
        100% { opacity: 0.4; }
      }
    `;
    document.head.appendChild(style);
    
    feedback.appendChild(indicator);
    feedback.appendChild(document.createTextNode('PIN Auth Fix Active'));
    
    document.body.appendChild(feedback);
    
    setTimeout(() => {
      document.body.removeChild(feedback);
    }, 5000);
  }, 3000);
})();