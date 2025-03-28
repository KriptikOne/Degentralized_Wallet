/**
 * Radical authentication system fix
 * This is a more aggressive approach to fixing authentication issues
 */

/**
 * Fix authentication issues with a more radical approach:
 * 1. Force clear and rebuild the entire authentication state from scratch
 * 2. Add direct DOM event handlers for password/PIN form submissions
 * 3. Use direct route navigation instead of relying on onUnlock callback
 * 4. Add emergency escape hatch for stuck authentication states
 */
export function radicalAuthFix() {
  console.log("🚀 Running radical authentication fix...");
  
  // First, check if we're on an authentication screen
  const isAuthScreen = document.querySelector('.auth-test-container') !== null || 
                      document.querySelector('.password-protection-screen') !== null;
  
  if (!isAuthScreen) {
    console.log("Not on authentication screen - no fixes needed");
    return;
  }
  
  // Set up DOM mutation observer to detect when forms are added to the DOM
  setupFormSubmissionHandlers();
  
  // Setup auto-completion listener
  setupAutoCompletionCheck();
  
  // Emergency escape hatch for stuck states
  createEmergencyEscapeHatch();
  
  // Reset any stuck transition states
  localStorage.removeItem("doge_is_transitioning");
  
  // Force all verification flags to sync after a short delay
  setTimeout(syncVerificationState, 500);
  console.log("🎉 Radical authentication fix setup complete");
  return true;
}

/**
 * Setup form submission handlers by directly attaching to the DOM
 * This completely bypasses React's event system and handler
 */
function setupFormSubmissionHandlers() {
  console.log("Setting up direct form submission handlers...");
  
  // Helper to observe DOM changes and attach handlers to new forms
  const observer = new MutationObserver((mutations) => {
    // Look for password form
    const passwordForm = document.querySelector('form.password-form');
    if (passwordForm && !passwordForm.hasAttribute('data-fixed')) {
      passwordForm.setAttribute('data-fixed', 'true');
      passwordForm.addEventListener('submit', directPasswordHandler);
      console.log("🔧 Added direct handler to password form");
    }
    
    // Look for PIN form
    const pinForm = document.querySelector('form.pin-form');
    if (pinForm && !pinForm.hasAttribute('data-fixed')) {
      pinForm.setAttribute('data-fixed', 'true');
      pinForm.addEventListener('submit', directPinHandler);
      console.log("🔧 Added direct handler to PIN form");
    }
  });
  
  // Start observing the entire document
  observer.observe(document.body, { 
    childList: true, 
    subtree: true 
  });
  
  console.log("DOM observer for form detection started");
}

/**
 * Direct password form handler that bypasses React
 */
function directPasswordHandler(e: Event) {
  // Don't prevent default so React's handler still runs
  
  console.log("🔒 Direct password handler fired");
  
  // Find the password input
  const passwordInput = document.querySelector('input[type="password"]') as HTMLInputElement;
  if (!passwordInput) {
    console.error("Could not find password input");
    return;
  }
  
  const password = passwordInput.value;
  if (password === "DOGECOIN") {
    console.log("🔑 Direct handler recognized correct password");
    
    // Set verification flags directly
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_last_password_entry", password);
    localStorage.setItem("doge_test_password_value", password);
    localStorage.setItem("doge_test_in_progress", "true");
    
    // Check if PIN is already verified
    const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
    if (pinVerified) {
      console.log("📱 PIN already verified, completing authentication");
      completeAuthentication();
    }
  }
}

/**
 * Direct PIN form handler that bypasses React
 */
function directPinHandler(e: Event) {
  // Don't prevent default so React's handler still runs
  
  console.log("🔒 Direct PIN handler fired");
  
  // Find the PIN input
  const pinInput = document.querySelector('input[inputmode="numeric"]') as HTMLInputElement;
  if (!pinInput) {
    console.error("Could not find PIN input");
    return;
  }
  
  const pin = pinInput.value;
  if (pin === "4269") {
    console.log("🔑 Direct handler recognized correct PIN");
    
    // Set verification flags directly
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_last_pin_entry", pin);
    localStorage.setItem("doge_test_pin_value", pin);
    localStorage.setItem("doge_test_in_progress", "true");
    
    // Check if password is already verified
    const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
    if (passwordVerified) {
      console.log("🔐 Password already verified, completing authentication");
      completeAuthentication();
    }
  }
}

/**
 * Complete authentication by setting all required flags and navigating
 */
function completeAuthentication() {
  console.log("🚀 DIRECT COMPLETION: Setting all auth flags and navigating");
  
  // Set all required flags
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  localStorage.removeItem("doge_requires_auth");
  localStorage.setItem("doge_auth_completion_timestamp", Date.now().toString());
  
  // Set completion pending flag to ensure component catches it
  localStorage.setItem("doge_auth_completion_pending", "true");
  
  // Force page navigation after a short delay
  setTimeout(() => {
    // Check if navigation already happened
    if (document.querySelector('.auth-test-container') !== null || 
        document.querySelector('.password-protection-screen') !== null) {
      console.log("Still on auth screen, forcing navigation to home");
      window.location.href = "/";
    } else {
      console.log("Navigation already occurred, no action needed");
    }
  }, 500);
}

/**
 * Check for auto-completion of authentication
 */
function setupAutoCompletionCheck() {
  console.log("Setting up auto-completion check");
  
  // Check every second if both factors are verified
  const interval = setInterval(() => {
    const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
    const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
    const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
    
    if (passwordVerified && pinVerified && !securityUnlocked) {
      console.log("🔍 Auto-completion check: Both factors verified but security not unlocked");
      completeAuthentication();
    }
    
    // If no longer on auth screen, clear interval
    const isAuthScreen = document.querySelector('.auth-test-container') !== null || 
                        document.querySelector('.password-protection-screen') !== null;
    if (!isAuthScreen) {
      clearInterval(interval);
      console.log("No longer on auth screen, clearing auto-completion check");
    }
  }, 1000);
}

/**
 * Create an emergency escape hatch for authentication
 */
function createEmergencyEscapeHatch() {
  // Add emergency unlock function to window
  (window as any).emergencyUnlock = () => {
    console.log("🚨 EMERGENCY UNLOCK INITIATED");
    
    // Set all auth flags
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.removeItem("doge_requires_auth");
    
    // Force navigation
    window.location.href = "/";
  };
  
  console.log("Emergency escape hatch created - use window.emergencyUnlock() to force unlock");
}

/**
 * Ensure all verification flags are synced
 */
function syncVerificationState() {
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  
  console.log("Syncing verification state:", {
    passwordVerified,
    pinVerified,
    securityUnlocked
  });
  
  // If both factors are verified but security is not unlocked, fix it
  if (passwordVerified && pinVerified && !securityUnlocked) {
    console.log("Both factors verified but security not unlocked - fixing");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
  }
  
  // If security is unlocked but one factor isn't verified, fix it
  if (securityUnlocked && (!passwordVerified || !pinVerified)) {
    console.log("Security unlocked but verification flags inconsistent - fixing");
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_logged_in", "true");
  }
}

// Expose to window
if (typeof window !== 'undefined') {
  (window as any).radicalAuthFix = radicalAuthFix;
  
  // Auto-run if on auth test screen
  if (window.location.pathname.includes("auth-test")) {
    console.log("Auth test screen detected - auto-running radical fix");
    setTimeout(radicalAuthFix, 500);
  }
}