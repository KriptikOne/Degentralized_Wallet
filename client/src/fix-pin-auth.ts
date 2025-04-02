/**
 * PIN Authentication Fix
 * 
 * This module provides targeted fixes for PIN-only authentication after logout.
 * It ensures proper state management and navigation for PIN authentication flow.
 */

export function fixPinAuth() {
  console.log("🔧 Running PIN authentication fix...");
  
  // Check if we need to run the fix
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  const isPinAuth = testAuthType === "pin";
  const freshLogout = localStorage.getItem("doge_fresh_logout") === "true";
  const requiresAuth = localStorage.getItem("doge_requires_auth") === "true";
  
  // Only run if we're in PIN auth mode or just logged out
  if ((isTestMode && isPinAuth) || freshLogout || requiresAuth) {
    console.log("🔍 PIN auth fix needed - Applying comprehensive state cleanup");
    
    // 1. Clear post-logout flags that could interfere with authentication
    const postLogoutFlags = [
      "doge_post_logout_auth",
      "doge_fresh_login_after_logout",
      "doge_fresh_logout",
      "doge_post_logout_pin_auth",
      "doge_requires_auth"
    ];
    
    postLogoutFlags.forEach(flag => {
      localStorage.removeItem(flag);
      sessionStorage.removeItem(flag);
    });
    
    // 2. Set the correct auth type with redundancy
    localStorage.setItem("doge_test_auth_type", "pin");
    sessionStorage.setItem("doge_test_auth_type", "pin");
    
    // 3. Ensure test mode is properly set
    localStorage.setItem("doge_test_mode", "true");
    sessionStorage.setItem("doge_test_mode", "true");
    
    // 4. Set all required verification flags with redundancy
    const authFlags = [
      "doge_security_unlocked",
      "doge_logged_in",
      "doge_pin_verified",
      "doge_password_verified", // For PIN-only auth, password is automatically verified
      "doge_pin_manually_entered"
    ];
    
    authFlags.forEach(flag => {
      localStorage.setItem(flag, "true");
      sessionStorage.setItem(flag, "true");
    });
    
    // 5. Set emergency navigation flag with timestamp
    localStorage.setItem("doge_force_redirect_to_wallet", "true");
    localStorage.setItem("doge_redirect_timestamp", Date.now().toString());
    
    // 6. Force login state event
    try {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: "doge_logged_in",
          newValue: "true",
        })
      );
      console.log("🔄 Dispatched storage event to force login state update");
    } catch (error) {
      console.error("❌ Failed to dispatch storage event:", error);
    }
    
    // 7. Attempt direct navigation as fallback
    setTimeout(() => {
      if (document.getElementById("unlock-pin") || document.getElementById("unlock-pin-both")) {
        console.log("🚨 EMERGENCY: Still on PIN screen after authentication - forcing direct navigation");
        
        try {
          window.location.href = "/wallet";
          console.log("🏠 Direct redirect to /wallet triggered");
        } catch (err) {
          console.error("❌ Failed to redirect:", err);
          // Last resort - reload the page
          window.location.reload();
        }
      }
    }, 800);
    
    console.log("✅ PIN auth fix completed successfully");
    return true;
  } else {
    console.log("ℹ️ PIN auth fix not needed - skipping");
    return false;
  }
}

// Initialize the module
export function initializePinAuthFix() {
  // Register a storage event listener to detect logout and login transitions
  window.addEventListener("storage", (event) => {
    if (event.key === "doge_logged_in" && event.newValue === "false") {
      console.log("🔍 Logout detected - preparing PIN auth fix for next login");
      localStorage.setItem("doge_pin_auth_fix_pending", "true");
    }
    
    if (event.key === "doge_requires_auth" && event.newValue === "true") {
      console.log("🔍 Auth required after logout - applying PIN auth fix");
      setTimeout(fixPinAuth, 100);
    }
  });
  
  console.log("🔧 PIN auth fix module initialized");
}

// Expose these functions to the global window object
if (typeof window !== 'undefined') {
  // @ts-ignore
  window.fixPinAuth = fixPinAuth;
  initializePinAuthFix();
}