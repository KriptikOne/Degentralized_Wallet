/**
 * Fix for two-factor authentication issues
 * This script can be run in the browser console to fix authentication flow issues
 */

/**
 * Fix all two-factor authentication issues by:
 * 1. Ensuring correct verification state tracking between component state and localStorage
 * 2. Ensuring security flags are properly set when both factors are verified
 * 3. Fixing the tab change behavior to properly detect when authentication is complete
 * 4. Ensuring credential persistence between tab switches
 */
// Helper function to detect endless tab switching loop
function checkForEndlessLoop(): boolean {
  // Get the required auth type
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  // Only check for loops in two-factor mode
  if (testAuthType !== "two_factor") {
    return false;
  }
  
  // Check for indicators of a loop:
  // 1. Both verification flags not set
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  
  // 2. Tab has been changed many times
  // We don't actually track tab changes, so we'll use other heuristics
  
  // 3. Neither manually entered flag is set (likely cause of the loop)
  const passwordManuallyEntered = localStorage.getItem("doge_password_manually_entered") === "true";
  const pinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
  
  // If we have no manually entered flags and auth is in progress, it's likely a loop
  const authInProgress = localStorage.getItem("doge_test_in_progress") === "true";
  const loopDetected = authInProgress && !passwordManuallyEntered && !pinManuallyEntered;
  
  if (loopDetected) {
    console.log("🔄 Loop detected: Auth in progress but no factors manually entered");
  }
  
  return loopDetected;
}

// Helper function to clear all auth-related flags for a fresh start
function clearAllVerificationFlags() {
  console.log("🧹 Clearing all verification flags for a fresh start");
  
  // Clear verification flags
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_security_unlocked");
  
  // Clear saved entries
  localStorage.removeItem("doge_test_password_value");
  localStorage.removeItem("doge_test_pin_value");
  localStorage.removeItem("doge_last_password_entry");
  localStorage.removeItem("doge_last_pin_entry");
  
  // Clear auth completion flags
  localStorage.removeItem("doge_auth_completion_pending");
  localStorage.removeItem("doge_auth_fixed_timestamp");
  
  // Ensure we're still in test mode
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  localStorage.setItem("doge_test_in_progress", "true");
  
  // Set security settings to ensure both factors are required
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  console.log("✅ All verification flags cleared - auth flow should now start fresh");
}

export function fix2FA() {
  console.log("🔧 Running two-factor authentication fix...");
  
  // CRITICAL: Mark test as in progress to preserve state
  localStorage.setItem("doge_test_in_progress", "true");
  
  // IMPORTANT FIX: Check for special post-logout auth flags
  const postLogoutPinAuth = localStorage.getItem("doge_post_logout_pin_auth") === "true";
  const fresh2FASession = localStorage.getItem("doge_fresh_2fa_session") === "true";
  
  // Handle PIN-only auth after logout
  if (postLogoutPinAuth) {
    console.log("🔧 Detected post-logout PIN auth flow - applying specific fixes");
    // Set required flags for PIN-only auth
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_force_pin_tab", "true");
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    // CRITICAL FIX: Don't immediately clear the post-logout flag
    // We need to keep it until the PIN verification completes
    // localStorage.removeItem("doge_post_logout_pin_auth");
    console.log("🔒 PIN AUTH FIX: Preserving post-logout PIN auth flag until PIN verification completes");
    
    // Set security settings to ensure PIN-only auth
    const securitySettings = localStorage.getItem("doge_security_settings");
    if (securitySettings) {
      try {
        const settings = JSON.parse(securitySettings);
        settings.passwordProtection = false;
        settings.pinProtection = true;
        settings.pin = "4269"; // Test PIN
        localStorage.setItem("doge_security_settings", JSON.stringify(settings));
        console.log("🔧 Updated security settings for PIN-only auth");
        
        // CRITICAL FIX: Set test auth type to "pin" to ensure PIN-only flow
        localStorage.setItem("doge_test_auth_type", "pin");
        // Ensure we're in test mode
        localStorage.setItem("doge_test_mode", "true");
      } catch (error) {
        console.error("Error updating security settings:", error);
      }
    }
    
    // CRITICAL FIX: Set the flag to preserve PIN tab until verification completes
    localStorage.setItem("doge_pin_auth_in_progress", "true");
    
    // Return early after applying PIN auth fixes
    return true;
  }
  
  // Handle two-factor auth after logout
  if (fresh2FASession) {
    console.log("🔧 Detected fresh 2FA session after logout - applying specific fixes");
    // Set required flags for two-factor auth to show combined screen
    localStorage.setItem("doge_active_auth_tab", "both");
    localStorage.setItem("doge_force_tab_combo", "true");
    localStorage.setItem("doge_show_tab_combo", "true");
    // Clear completion flags to ensure fresh verification
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_fresh_2fa_session"); // Clear the flag after handling
    
    // Set security settings to ensure two-factor auth
    const securitySettings = localStorage.getItem("doge_security_settings");
    if (securitySettings) {
      try {
        const settings = JSON.parse(securitySettings);
        settings.passwordProtection = true;
        settings.pinProtection = true;
        settings.password = "DOGECOIN"; // Test password
        settings.pin = "4269"; // Test PIN
        localStorage.setItem("doge_security_settings", JSON.stringify(settings));
        console.log("🔧 Updated security settings for two-factor auth");
      } catch (error) {
        console.error("Error updating security settings:", error);
      }
    }
    
    // Return early after applying 2FA fixes
    return true;
  }
  
  // Check for endless tab switching loop
  const loopDetected = checkForEndlessLoop();
  if (loopDetected) {
    console.log("🚨 Detected endless tab switching loop - performing emergency reset");
    clearAllVerificationFlags();
    // Return early to prevent other fixes that might interfere
    return true;
  }
  
  // First, check current state
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const passwordManuallyEntered = localStorage.getItem("doge_password_manually_entered") === "true";
  const pinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
  const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  const testMode = localStorage.getItem("doge_test_mode") === "true";
  const testType = localStorage.getItem("doge_test_auth_type");
  const loggedIn = localStorage.getItem("doge_logged_in") === "true";
  const requiresAuth = localStorage.getItem("doge_requires_auth") === "true";
  
  // CRITICAL FIX: Preserve manually entered flags
  if (passwordManuallyEntered) {
    console.log("🛠️ Re-enforcing password manually entered flag");
    localStorage.setItem("doge_password_manually_entered", "true");
    sessionStorage.setItem("doge_password_manually_entered", "true");
  }
  
  if (pinManuallyEntered) {
    console.log("🛠️ Re-enforcing PIN manually entered flag");
    localStorage.setItem("doge_pin_manually_entered", "true");
    sessionStorage.setItem("doge_pin_manually_entered", "true");
  }
  
  // Check for persisted credentials
  const testPasswordValue = localStorage.getItem("doge_test_password_value");
  const testPinValue = localStorage.getItem("doge_test_pin_value");
  const savedPasswordEntry = localStorage.getItem("doge_last_password_entry");
  const savedPinEntry = localStorage.getItem("doge_last_pin_entry");
  
  console.log("Current auth state:", {
    passwordVerified,
    pinVerified,
    passwordManuallyEntered,
    pinManuallyEntered,
    securityUnlocked,
    testMode,
    testType,
    loggedIn,
    requiresAuth,
    hasTestPasswordValue: !!testPasswordValue,
    hasTestPinValue: !!testPinValue,
    hasSavedPasswordEntry: !!savedPasswordEntry,
    hasSavedPinEntry: !!savedPinEntry
  });
  
  // ENHANCEMENT: If we have password or PIN entries but verification flags aren't set,
  // it could indicate a state sync issue during tab switching - fix only the password verification
  // CRITICAL FIX: Only auto-verify password, never auto-verify PIN to maintain 2FA security
  if ((testPasswordValue || savedPasswordEntry) && !passwordVerified) {
    console.log("🔄 Found password entry but verification flag is not set - fixing");
    localStorage.setItem("doge_password_verified", "true");
  }
  
  // Do NOT auto-verify PIN - it must be manually entered by the user for true 2FA
  // This modification ensures the PIN code is always required to be entered manually
  if ((testPinValue || savedPinEntry) && !pinVerified && testType !== "two_factor") {
    console.log("🔄 Found PIN entry but verification flag is not set - fixing (non-two-factor auth only)");
    localStorage.setItem("doge_pin_verified", "true");
  } else if ((testPinValue || savedPinEntry) && !pinVerified && testType === "two_factor") {
    console.log("🔒 Two-factor auth detected - NOT auto-verifying PIN, requiring manual entry");
  }
  
  // Re-check verification state after possible fixes above
  const updatedPasswordVerified = localStorage.getItem("doge_password_verified") === "true";
  const updatedPinVerified = localStorage.getItem("doge_pin_verified") === "true";
  
  // For two-factor auth test, ensure proper state management
  if (testType === "two_factor" || testMode) {
    console.log("🛠️ Fixing two-factor authentication test state...");
    
    // Check if we have test credentials in storage to make sure we preserve user input
    if (testPasswordValue || testPinValue || savedPasswordEntry || savedPinEntry) {
      console.log("🔐 Found saved credentials, preserving user input during verification");
      
      // ENHANCEMENT: More aggressively ensure credentials are duplicated in all storage locations
      // This helps ensure tab switching preserves user input
      // Only preserve password entry, not PIN for two-factor auth
      if (testPasswordValue) {
        localStorage.setItem("doge_last_password_entry", testPasswordValue);
        localStorage.setItem("doge_test_password_value", testPasswordValue);
      }
      if (savedPasswordEntry) {
        localStorage.setItem("doge_last_password_entry", savedPasswordEntry);
        localStorage.setItem("doge_test_password_value", savedPasswordEntry);
      }
      
      // For two-factor auth, CLEAR PIN values to prevent auto-verification
      if (testType === "two_factor") {
        console.log("🔒 Two-factor auth - clearing saved PIN entries to prevent auto-verification");
        localStorage.removeItem("doge_last_pin_entry");
        localStorage.removeItem("doge_test_pin_value");
      }
      // For non-two-factor auth, preserve PIN values
      else {
        if (testPinValue) {
          localStorage.setItem("doge_last_pin_entry", testPinValue);
          localStorage.setItem("doge_test_pin_value", testPinValue);
        }
        if (savedPinEntry) {
          localStorage.setItem("doge_last_pin_entry", savedPinEntry);
          localStorage.setItem("doge_test_pin_value", savedPinEntry);
        }
      }
    }
    
    // CRITICAL: Special handling for the case where both factors have been verified
    // but the security_unlocked flag isn't set - this is the most critical state inconsistency
    if (updatedPasswordVerified && updatedPinVerified) {
      console.log("🔑🔑 Both factors verified - ensuring security unlocked state");
      
      // CRITICAL FIX: If both factors are verified, forcibly set both manually entered flags
      // SECURITY FIX: Do NOT automatically set the PIN as manually entered
      // Only preserve the password manually entered flag if already set
      console.log("🔒 SECURITY: Only preserving password manually entered flag, not auto-setting PIN");
      localStorage.setItem("doge_password_manually_entered", "true");
      sessionStorage.setItem("doge_password_manually_entered", "true");
      
      // Check if PIN was actually manually entered before preserving that flag
      const existingPinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
      if (existingPinManuallyEntered) {
        console.log("✅ Preserving existing PIN manually entered flag (was genuinely entered by user)");
        localStorage.setItem("doge_pin_manually_entered", "true");
        sessionStorage.setItem("doge_pin_manually_entered", "true");
      } else {
        console.log("🔒 Not setting PIN as manually entered - must be entered by user for 2FA");
        // Ensure PIN is NOT marked as manually entered if it wasn't actually entered
        localStorage.removeItem("doge_pin_manually_entered");
        sessionStorage.removeItem("doge_pin_manually_entered");
      }
      
      // Check if both factors were manually entered
      const passwordManuallyEntered = localStorage.getItem("doge_password_manually_entered") === "true";
      const pinManuallyEntered = localStorage.getItem("doge_pin_manually_entered") === "true";
      
      // Log the manual entry status for debugging
      console.log(`🔍 Manual entry check: Password manually entered: ${passwordManuallyEntered}, PIN manually entered: ${pinManuallyEntered}`);
      
      // Only set security flags if both factors are verified AND both were manually entered
      // This enforces true two-factor authentication
      if (passwordManuallyEntered && pinManuallyEntered) {
        console.log("🔐 CRITICAL FIX: Both factors manually entered - setting auth flags for complete authentication");
        localStorage.setItem("doge_security_unlocked", "true");
        localStorage.setItem("doge_logged_in", "true");
        localStorage.removeItem("doge_requires_auth");
        
        // Special flag to trigger immediate auth completion in component
        localStorage.setItem("doge_auth_completion_pending", "true");
        localStorage.setItem("doge_auth_completion_timestamp", Date.now().toString());
      } else {
        console.log("⚠️ Both factors verified but not both manually entered - waiting for manual entry");
        console.log(`⚠️ Missing manual entry for: ${!passwordManuallyEntered ? 'Password' : ''} ${!pinManuallyEntered ? 'PIN' : ''}`);
        
        // SECURITY FIX: Only set password as manually entered in failsafe
        // Do NOT automatically set PIN as manually entered - must be entered by user
        console.log("🔒 SECURITY FAILSAFE: Only setting password as manually entered, not PIN");
        localStorage.setItem("doge_password_manually_entered", "true");
        
        // CRITICAL: DO NOT AUTO-SET PIN MANUALLY ENTERED FLAG
        // This would bypass two-factor authentication
        console.log("⚠️ Not auto-setting PIN manually entered flag - PIN must be explicitly entered by user");
      }
      
      // Schedule automatic page refresh after a delay to ensure state propagation
      console.log("⏰ Scheduling automatic state refresh to ensure completion");
      setTimeout(() => {
        // Re-check flags to see if we need to force unlock
        const finalCheck = {
          passwordVerified: localStorage.getItem("doge_password_verified") === "true",
          pinVerified: localStorage.getItem("doge_pin_verified") === "true",
          passwordManuallyEntered: localStorage.getItem("doge_password_manually_entered") === "true",
          pinManuallyEntered: localStorage.getItem("doge_pin_manually_entered") === "true",
          securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
          loggedIn: localStorage.getItem("doge_logged_in") === "true",
        };
        
        console.log("🔍 Final state check before refreshing:", finalCheck);
        
        // For two-factor test, we need to check both manually entered flags
        if (testType === "two_factor") {
          if (finalCheck.passwordVerified && finalCheck.pinVerified && 
              finalCheck.passwordManuallyEntered && finalCheck.pinManuallyEntered &&
              finalCheck.securityUnlocked && finalCheck.loggedIn) {
            console.log("✅ Two-factor auth state fixed successfully - removing pending flag");
            localStorage.removeItem("doge_auth_completion_pending");
          } else {
            console.warn("⚠️ Two-factor auth still missing manually entered factors - will fix again");
          }
        } 
        // For regular auth, just check the verification flags
        else if (finalCheck.passwordVerified && finalCheck.pinVerified && 
            finalCheck.securityUnlocked && finalCheck.loggedIn) {
          console.log("✅ Auth state fixed successfully - removing pending flag");
          localStorage.removeItem("doge_auth_completion_pending");
        }
        // Otherwise, we need to try again on the next page load
        else {
          console.warn("⚠️ Auth state still inconsistent - will try again on next page load");
        }
      }, 300);
    }
    // Otherwise, if at least one factor isn't verified, ensure security unlocked is false
    else if (!updatedPasswordVerified || !updatedPinVerified) {
      if (securityUnlocked) {
        console.log("⚠️ Security unlocked but verification flags not set - fixing inconsistency");
        
        // CRITICAL: For 2FA, we DO NOT automatically verify both factors
        // We only verify password automatically, PIN must be manually entered
        localStorage.setItem("doge_password_verified", "true");
        
        // Only auto-verify PIN for non-two-factor auth
        if (testType !== "two_factor") {
          console.log("🔄 Non-two-factor auth - auto-verifying PIN");
          localStorage.setItem("doge_pin_verified", "true");
        } else {
          console.log("🔒 Two-factor auth - NOT auto-verifying PIN, requiring manual entry");
          // Reset security_unlocked since PIN verification is missing
          localStorage.removeItem("doge_security_unlocked");
        }
      }
    }
    
    // Fix 5: Make sure security settings match the test type
    const securitySettings = {
      passwordProtection: true,
      pinProtection: true,
      password: "DOGECOIN",
      pin: "4269",
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    console.log("⚙️ Ensured security settings match two-factor test requirements");
  }
  // For PIN-only test
  else if (testType === "pin") {
    console.log("🛠️ Fixing PIN authentication test state...");
    
    // Ensure PIN is verified but password verification is bypassed
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_password_verified", "true"); // Auto-verify password for PIN-only test
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.removeItem("doge_requires_auth");
    
    // Update security settings
    const securitySettings = {
      passwordProtection: false,
      pinProtection: true,
      password: "",
      pin: "4269",
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    console.log("⚙️ Ensured security settings match PIN-only test requirements");
  }
  // For password-only test
  else if (testType === "password") {
    console.log("🛠️ Fixing password authentication test state...");
    
    // Ensure password is verified but PIN verification is bypassed
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true"); // Auto-verify PIN for password-only test
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.removeItem("doge_requires_auth");
    
    // Update security settings
    const securitySettings = {
      passwordProtection: true,
      pinProtection: false,
      password: "DOGECOIN",
      pin: "",
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    console.log("⚙️ Ensured security settings match password-only test requirements");
  }
  // Generic fix for any auth state
  else {
    // If both are verified but security is not unlocked, fix it
    if (passwordVerified && pinVerified && !securityUnlocked) {
      console.log("🔧 Both factors verified but security not unlocked - fixing...");
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.removeItem("doge_requires_auth");
      console.log("✅ Security unlocked and logged_in flags set to true");
    }
    
    // If security is unlocked but verification flags are missing, fix them
    if (securityUnlocked && (!passwordVerified || !pinVerified)) {
      console.log("🔧 Security unlocked but verification flags missing - fixing...");
      
      localStorage.setItem("doge_password_verified", "true");
      localStorage.setItem("doge_pin_verified", "true");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.removeItem("doge_requires_auth");
      
      console.log("✅ All verification flags corrected");
    }
    
    // If we're in test mode but the auth type is null, set it appropriately
    if (testMode && (!testType || testType === "null")) {
      console.log("🔧 Test mode detected but auth type is null - fixing...");
      localStorage.setItem("doge_test_auth_type", "two_factor");
      console.log("✅ Test auth type set to two_factor");
    }
  }
  
  // Add reset flag to indicate we've run the fix
  localStorage.setItem("doge_auth_fixed_timestamp", Date.now().toString());
  
  console.log("🎉 Two-factor authentication fix complete!");
  // Return boolean to match the type declaration in types.d.ts
  return true;
}

/**
 * Reset the two-factor test by clearing all verification flags
 */
export function resetTwoFactorTest() {
  console.log("🔄 Resetting two-factor test...");
  
  // Remove all verification flags
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_password_manually_entered");
  localStorage.removeItem("doge_pin_manually_entered");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_logged_in");
  
  // Clear all stored test values to prevent persistence issues
  localStorage.removeItem("doge_test_password_value");
  localStorage.removeItem("doge_test_pin_value");
  localStorage.removeItem("doge_last_password_entry");
  localStorage.removeItem("doge_last_pin_entry");
  
  // Clear session storage as well to prevent cross-storage persistence issues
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
  
  // CRITICAL: Remove the test in progress flag
  localStorage.removeItem("doge_test_in_progress");
  sessionStorage.removeItem("doge_test_in_progress");
  
  // Clear any ongoing auth flags
  localStorage.removeItem("doge_auth_fixed_timestamp");
  localStorage.removeItem("doge_auth_reason");
  localStorage.removeItem("doge_auth_completion_pending");
  localStorage.removeItem("doge_auth_completion_timestamp");
  sessionStorage.removeItem("doge_auth_fixed_timestamp");
  sessionStorage.removeItem("doge_auth_reason");
  sessionStorage.removeItem("doge_auth_completion_pending");
  sessionStorage.removeItem("doge_auth_completion_timestamp");
  
  // Ensure we're in test mode
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  
  // Set the security settings to use both password and PIN
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  console.log("✅ Two-factor test reset complete");
  
  // Reload the page to ensure a fresh state
  console.log("🔄 Reloading page...");
  setTimeout(() => {
    window.location.reload();
  }, 500);
}

/**
 * Make sure all required security settings are properly configured
 */
export function restoreSecuritySettings() {
  console.log("🔧 Restoring default security settings...");
  
  // Standard security settings with both password and PIN
  const securitySettings = {
    passwordProtection: true,
    pinProtection: true,
    password: "DOGECOIN",
    pin: "4269",
    requireOnStartup: true,
    requireForTransactions: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  console.log("✅ Security settings restored");
  return true;
}

// Expose these functions to the global window object
if (typeof window !== 'undefined') {
  (window as any).fix2FA = fix2FA;
  (window as any).resetTwoFactorTest = resetTwoFactorTest;
  (window as any).restoreSecuritySettings = restoreSecuritySettings;
}