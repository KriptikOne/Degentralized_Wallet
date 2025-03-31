/**
 * Complete Authentication Flow Fix Script (v2)
 * 
 * This script provides a comprehensive fix for authentication flow issues
 * with password-only, PIN-only, and two-factor authentication modes.
 * 
 * It ensures proper behavior during:
 * 1. Initial login
 * 2. Logout
 * 3. Subsequent login attempts
 */

console.log("🔧 Loading comprehensive authentication flow fix (v2)...");

(function() {
  /**
   * Completely reset authentication state to ensure a clean slate
   * @param {string} authType - The authentication type ('password', 'pin', or 'two_factor')
   */
  function resetAuthenticationState(authType = null) {
    console.log(`🔄 Complete reset of authentication state ${authType ? `for ${authType} mode` : ''}`);
    
    // Log current state before reset
    const currentState = {
      doge_logged_in: localStorage.getItem("doge_logged_in"),
      doge_password_verified: localStorage.getItem("doge_password_verified"),
      doge_pin_verified: localStorage.getItem("doge_pin_verified"),
      doge_security_unlocked: localStorage.getItem("doge_security_unlocked"),
      doge_requires_auth: localStorage.getItem("doge_requires_auth"),
      doge_password_manually_entered: localStorage.getItem("doge_password_manually_entered"),
      doge_pin_manually_entered: localStorage.getItem("doge_pin_manually_entered"),
      doge_2fa_first_factor_complete: localStorage.getItem("doge_2fa_first_factor_complete"),
      doge_auth_in_progress: localStorage.getItem("doge_auth_in_progress"),
      doge_force_pin_tab: localStorage.getItem("doge_force_pin_tab"),
      doge_force_password_tab: localStorage.getItem("doge_force_password_tab"),
      doge_active_auth_tab: localStorage.getItem("doge_active_auth_tab"),
      doge_test_auth_type: localStorage.getItem("doge_test_auth_type"),
      doge_test_mode: localStorage.getItem("doge_test_mode"),
      doge_force_tab_combo: localStorage.getItem("doge_force_tab_combo"),
      doge_show_tab_combo: localStorage.getItem("doge_show_tab_combo"),
      doge_prevent_tab_switching: localStorage.getItem("doge_prevent_tab_switching"),
      doge_fresh_2fa_session: localStorage.getItem("doge_fresh_2fa_session"),
      doge_auth_completion_pending: localStorage.getItem("doge_auth_completion_pending")
    };
    
    console.log("🧾 Auth state before reset:", JSON.stringify(currentState));
    
    // Clear all verification flags
    localStorage.setItem("doge_logged_in", "false");
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.setItem("doge_requires_auth", "true");
    
    // Clear manual entry flags
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_2fa_first_factor_complete");
    
    // Clear progress flags
    localStorage.removeItem("doge_auth_in_progress");
    localStorage.removeItem("doge_force_pin_tab");
    localStorage.removeItem("doge_force_password_tab");
    localStorage.removeItem("doge_force_tab_combo");
    localStorage.removeItem("doge_show_tab_combo");
    localStorage.removeItem("doge_prevent_tab_switching");
    localStorage.removeItem("doge_fresh_2fa_session");
    localStorage.removeItem("doge_auth_completion_pending");
    
    // Preserve test mode flags if we're resetting for a specific auth type
    if (authType) {
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_test_auth_type", authType);
      localStorage.setItem("doge_test_in_progress", "true");
    }
    
    console.log("✅ Authentication state reset completed");
  }
  
  /**
   * Initialize security settings for a specific authentication mode
   * @param {string} authType - The authentication type ('password', 'pin', or 'two_factor')
   */
  function initializeSecuritySettings(authType) {
    console.log(`🔧 Initializing security settings for ${authType} authentication...`);
    
    // Define test credentials for each auth type
    const TEST_PASSWORD = "DOGECOIN";
    const TEST_PIN = "4269";
    
    // Create security settings object based on auth type
    let securitySettings = {};
    
    if (authType === "password") {
      securitySettings = {
        passwordProtection: true,
        pinProtection: false,
        password: TEST_PASSWORD,
        requireOnStartup: true,
        requireForTransactions: true,
        autoLock: true,
        inactivityTimeout: 15,
        passwordEnabled: true,
        pinEnabled: false,
        twoFactorEnabled: false
      };
      
      // Set password-only mode flags
      localStorage.setItem("doge_password_protection_enabled", "true");
      localStorage.setItem("doge_pin_protection_enabled", "false");
      localStorage.setItem("doge_active_auth_tab", "password");
      
    } else if (authType === "pin") {
      securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        pin: TEST_PIN,
        requireOnStartup: true,
        requireForTransactions: true,
        autoLock: true,
        inactivityTimeout: 15,
        passwordEnabled: false,
        pinEnabled: true,
        twoFactorEnabled: false
      };
      
      // Set PIN-only mode flags
      localStorage.setItem("doge_password_protection_enabled", "false");
      localStorage.setItem("doge_pin_protection_enabled", "true");
      localStorage.setItem("doge_active_auth_tab", "pin");
      localStorage.setItem("doge_force_pin_tab", "true");
      
      // For PIN-only mode, password is auto-verified 
      localStorage.setItem("doge_password_verified", "true");
      
    } else if (authType === "two_factor") {
      securitySettings = {
        passwordProtection: true,
        pinProtection: true,
        password: TEST_PASSWORD,
        pin: TEST_PIN,
        requireOnStartup: true,
        requireForTransactions: true,
        autoLock: true,
        inactivityTimeout: 15,
        passwordEnabled: true,
        pinEnabled: true,
        twoFactorEnabled: true
      };
      
      // Set two-factor mode flags
      localStorage.setItem("doge_password_protection_enabled", "true");
      localStorage.setItem("doge_pin_protection_enabled", "true");
      localStorage.setItem("doge_active_auth_tab", "password");
      localStorage.setItem("doge_fresh_2fa_session", "true");
    }
    
    // Save the security settings
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    console.log("✅ Security settings initialized for", authType);
  }
  
  /**
   * Fix function for password-only authentication (reference implementation)
   */
  window.fixPasswordAuthentication = function() {
    console.log("🔧 Fixing password-only authentication flow...");
    
    // Check if we're in password test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (isTestMode && testAuthType === "password") {
      console.log("🔍 Password-only authentication test detected");
      
      // Reset authentication state completely
      resetAuthenticationState("password");
      
      // Initialize security settings for password-only mode
      initializeSecuritySettings("password");
      
      // Setup verification listener if not already set
      setupPasswordVerificationListener();
      
      console.log("✅ Password-only authentication flow fixed");
      return true;
    }
    
    return false;
  };
  
  /**
   * Fix function for PIN-only authentication
   */
  window.fixPINAuthentication = function() {
    console.log("🔧 Fixing PIN authentication flow...");
    
    // Check if we're in PIN test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (isTestMode && testAuthType === "pin") {
      console.log("🔍 PIN authentication test detected");
      
      // Get current logged in state before resetting
      const wasLoggedIn = localStorage.getItem("doge_logged_in") === "true";
      const requiresAuth = localStorage.getItem("doge_requires_auth") === "true";
      
      console.log("🔄 Resetting authentication state on logout");
      console.log("🧾 Auth state before reset:", JSON.stringify({
        doge_logged_in: localStorage.getItem("doge_logged_in"),
        doge_password_verified: localStorage.getItem("doge_password_verified"),
        doge_pin_verified: localStorage.getItem("doge_pin_verified"),
        doge_security_unlocked: localStorage.getItem("doge_security_unlocked"),
        doge_requires_auth: localStorage.getItem("doge_requires_auth"),
        doge_password_manually_entered: localStorage.getItem("doge_password_manually_entered"),
        doge_pin_manually_entered: localStorage.getItem("doge_pin_manually_entered"),
        doge_2fa_first_factor_complete: localStorage.getItem("doge_2fa_first_factor_complete"),
        doge_auth_in_progress: localStorage.getItem("doge_auth_in_progress"),
        doge_force_pin_tab: localStorage.getItem("doge_force_pin_tab"),
        doge_force_password_tab: localStorage.getItem("doge_force_password_tab"),
        doge_force_tab_combo: localStorage.getItem("doge_force_tab_combo"),
        doge_show_tab_combo: localStorage.getItem("doge_show_tab_combo"),
        doge_prevent_tab_switching: localStorage.getItem("doge_prevent_tab_switching"),
        doge_fresh_2fa_session: localStorage.getItem("doge_fresh_2fa_session"),
        doge_auth_completion_pending: localStorage.getItem("doge_auth_completion_pending"),
      }));
      
      // Reset authentication state completely - this is CRITICAL for fixing the issue
      resetAuthenticationState("pin");
      
      // Initialize security settings for PIN-only mode
      initializeSecuritySettings("pin");
      
      // LOG THE RESET STATE
      console.log("🧾 Auth state after reset:", JSON.stringify({
        doge_logged_in: localStorage.getItem("doge_logged_in"),
        doge_password_verified: localStorage.getItem("doge_password_verified"),
        doge_pin_verified: localStorage.getItem("doge_pin_verified"),
        doge_security_unlocked: localStorage.getItem("doge_security_unlocked"),
        doge_requires_auth: localStorage.getItem("doge_requires_auth"),
        doge_password_manually_entered: localStorage.getItem("doge_password_manually_entered"),
        doge_pin_manually_entered: localStorage.getItem("doge_pin_manually_entered"),
        doge_2fa_first_factor_complete: localStorage.getItem("doge_2fa_first_factor_complete"),
        doge_auth_in_progress: localStorage.getItem("doge_auth_in_progress"),
        doge_force_pin_tab: localStorage.getItem("doge_force_pin_tab"),
        doge_force_password_tab: localStorage.getItem("doge_force_password_tab"),
        doge_force_tab_combo: localStorage.getItem("doge_force_tab_combo"),
        doge_show_tab_combo: localStorage.getItem("doge_show_tab_combo"),
        doge_prevent_tab_switching: localStorage.getItem("doge_prevent_tab_switching"),
        doge_fresh_2fa_session: localStorage.getItem("doge_fresh_2fa_session"),
        doge_auth_completion_pending: localStorage.getItem("doge_auth_completion_pending"),
      }));
      
      // CRITICAL: For PIN-only auth, password should always be auto-verified
      localStorage.setItem("doge_password_verified", "true");
      
      // Set PIN and password protection flags correctly for PIN-only mode
      localStorage.setItem("doge_pin_protection_enabled", "true");
      localStorage.setItem("doge_password_protection_enabled", "false");
      
      // Reset logged in state to false to force proper authentication cycle
      localStorage.setItem("doge_logged_in", "false");
      localStorage.removeItem("doge_security_unlocked");
      localStorage.setItem("doge_requires_auth", "true");
      
      // Force PIN tab to be shown
      localStorage.setItem("doge_force_pin_tab", "true");
      
      // Setup verification listener if not already set
      setupPINVerificationListener();
      
      // Extra critical fix: Force a state update via DOM event
      const fixEvent = new CustomEvent('doge_auth_fixed', { 
        detail: { 
          authType: 'pin',
          action: 'fix'
        }
      });
      window.dispatchEvent(fixEvent);
      
      console.log("✅ PIN authentication flow fixed");
      return true;
    }
    
    return false;
  };
  
  /**
   * Fix function for two-factor authentication
   */
  window.fixTwoFactorAuthentication = function() {
    console.log("🔧 Fixing two-factor authentication flow...");
    
    // Check if we're in two-factor test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (isTestMode && testAuthType === "two_factor") {
      console.log("🔍 Two-factor authentication test detected");
      
      // Reset authentication state completely
      resetAuthenticationState("two_factor");
      
      // Initialize security settings for two-factor mode
      initializeSecuritySettings("two_factor");
      
      // Setup verification listeners for both factors
      setupPasswordVerificationListener();
      setupPINVerificationListener();
      setupTwoFactorCompletionListener();
      
      console.log("✅ Two-factor authentication flow fixed");
      return true;
    }
    
    return false;
  };
  
  /**
   * Helper method to complete authentication with the password factor
   */
  function completePasswordAuthentication() {
    console.log("🔧 Completing password authentication...");
    
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (testAuthType === "password") {
      // For password-only mode, completing auth means fully unlocking
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.removeItem("doge_requires_auth");
      localStorage.removeItem("doge_auth_in_progress");
      console.log("✅ Password authentication completed");
    } else if (testAuthType === "two_factor") {
      // For two-factor, we need to trigger the PIN screen next
      localStorage.setItem("doge_2fa_first_factor_complete", "true");
      localStorage.setItem("doge_active_auth_tab", "pin");
      localStorage.setItem("doge_force_pin_tab", "true");
      console.log("✅ First factor (password) completed in two-factor auth");
    }
  }
  
  /**
   * Helper method to complete authentication with the PIN factor
   */
  function completePINAuthentication() {
    console.log("🔧 Completing PIN authentication...");
    
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    if (testAuthType === "pin") {
      // For PIN-only mode, completing auth means fully unlocking
      localStorage.setItem("doge_password_verified", "true"); // Ensure password is verified
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.removeItem("doge_requires_auth");
      localStorage.removeItem("doge_auth_in_progress");
      console.log("✅ PIN authentication completed");
    } else if (testAuthType === "two_factor") {
      // For two-factor, check if password is verified before completing
      const isPwdVerified = localStorage.getItem("doge_password_verified") === "true";
      if (isPwdVerified) {
        console.log("🔐 Second factor (PIN) completed in two-factor auth");
        localStorage.setItem("doge_security_unlocked", "true");
        localStorage.setItem("doge_logged_in", "true");
        localStorage.removeItem("doge_requires_auth");
        localStorage.removeItem("doge_auth_in_progress");
        localStorage.removeItem("doge_force_pin_tab");
        localStorage.removeItem("doge_force_password_tab");
        console.log("✅ Two-factor authentication completed");
      } else {
        console.log("⚠️ PIN verified but password not verified in two-factor mode");
        // Force password first
        localStorage.setItem("doge_active_auth_tab", "password");
        localStorage.setItem("doge_force_password_tab", "true");
      }
    }
  }
  
  /**
   * Setup listener to handle password verification
   */
  function setupPasswordVerificationListener() {
    // Remove any existing listener to prevent duplicates
    if (window._passwordVerificationListener) {
      window.removeEventListener("storage", window._passwordVerificationListener);
    }
    
    window._passwordVerificationListener = function(event) {
      if (event.key === "doge_password_verified" && event.newValue === "true") {
        console.log("🔐 Password verification detected");
        
        // Small delay to ensure state is synchronized
        setTimeout(function() {
          completePasswordAuthentication();
        }, 100);
      }
    };
    
    // Add the listener
    window.addEventListener("storage", window._passwordVerificationListener);
    console.log("🔧 Password verification listener installed");
  }
  
  /**
   * Setup listener to handle PIN verification
   */
  function setupPINVerificationListener() {
    // Remove any existing listener to prevent duplicates
    if (window._pinVerificationListener) {
      window.removeEventListener("storage", window._pinVerificationListener);
    }
    
    window._pinVerificationListener = function(event) {
      if (event.key === "doge_pin_verified" && event.newValue === "true") {
        console.log("🔐 PIN verification detected");
        
        // Small delay to ensure state is synchronized
        setTimeout(function() {
          completePINAuthentication();
        }, 100);
      }
    };
    
    // Add the listener
    window.addEventListener("storage", window._pinVerificationListener);
    console.log("🔧 PIN verification listener installed");
  }
  
  /**
   * Setup special listener for two-factor authentication completion
   */
  function setupTwoFactorCompletionListener() {
    // Remove any existing listener to prevent duplicates
    if (window._twoFactorCompletionListener) {
      window.removeEventListener("storage", window._twoFactorCompletionListener);
    }
    
    window._twoFactorCompletionListener = function(event) {
      // Listen for manual entry flags to ensure proper sequence
      if (event.key === "doge_password_manually_entered" && event.newValue === "true") {
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        if (testAuthType === "two_factor") {
          console.log("👆 Password manually entered in two-factor mode");
        }
      }
      
      if (event.key === "doge_pin_manually_entered" && event.newValue === "true") {
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        if (testAuthType === "two_factor") {
          console.log("👆 PIN manually entered in two-factor mode");
          
          // Check if both factors have been entered and verified
          const isPwdVerified = localStorage.getItem("doge_password_verified") === "true";
          const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
          const isPwdManuallyEntered = localStorage.getItem("doge_password_manually_entered") === "true";
          
          if (isPwdVerified && isPinVerified && isPwdManuallyEntered) {
            // Both factors verified and manually entered, complete auth
            console.log("🔐 Both factors verified and manually entered in two-factor mode");
            localStorage.setItem("doge_security_unlocked", "true");
            localStorage.setItem("doge_logged_in", "true");
            localStorage.removeItem("doge_requires_auth");
            localStorage.removeItem("doge_auth_in_progress");
            
            console.log("✅ Two-factor authentication fully completed");
          }
        }
      }
    };
    
    // Add the listener
    window.addEventListener("storage", window._twoFactorCompletionListener);
    console.log("🔧 Two-factor completion listener installed");
  }
  
  /**
   * Detect auth type changes to apply correct fixes
   */
  function setupAuthTypeChangeListener() {
    // Remove any existing listener to prevent duplicates
    if (window._authTypeChangeListener) {
      window.removeEventListener("storage", window._authTypeChangeListener);
    }
    
    window._authTypeChangeListener = function(event) {
      if (event.key === "doge_test_auth_type") {
        console.log(`🔄 Auth type changed to: ${event.newValue}`);
        
        // Apply the correct fix based on the new auth type
        if (event.newValue === "password") {
          window.fixPasswordAuthentication();
        } else if (event.newValue === "pin") {
          window.fixPINAuthentication();
        } else if (event.newValue === "two_factor") {
          window.fixTwoFactorAuthentication();
        }
      }
    };
    
    // Add the listener
    window.addEventListener("storage", window._authTypeChangeListener);
    console.log("🔧 Auth type change listener installed");
  }
  
  /**
   * Detect logout events to trigger fixes
   */
  function setupLogoutDetectionListener() {
    // Remove any existing listener to prevent duplicates
    if (window._logoutDetectionListener) {
      window.removeEventListener("storage", window._logoutDetectionListener);
    }
    
    window._logoutDetectionListener = function(event) {
      if (event.key === "doge_logged_in" && event.newValue === "false") {
        console.log("🔑 Logout detected");
        
        // Force a complete state reset on logout
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        const isTestMode = localStorage.getItem("doge_test_mode") === "true";
        
        console.log(`🧪 Test mode with auth type '${testAuthType}' detected during logout`);
        console.log(`🔧 Initializing test environment for ${testAuthType} authentication`);
        
        // First perform a complete state reset - IMPORTANT! This cleans up stale state
        resetAuthenticationState(testAuthType);
        
        // Then initialize proper settings for the auth type
        initializeSecuritySettings(testAuthType);
        
        console.log("✅ Test environment for " + testAuthType + " authentication initialized");
        
        // Apply the specific auth type fix based on the test mode
        if (testAuthType === "pin") {
          // Critical for PIN mode: password is auto-verified
          localStorage.setItem("doge_password_verified", "true");
          
          // Force setting specific PIN mode flags
          localStorage.setItem("doge_pin_protection_enabled", "true");
          localStorage.setItem("doge_password_protection_enabled", "false");
        } else if (testAuthType === "two_factor") {
          // For two-factor, both protections must be enabled
          localStorage.setItem("doge_pin_protection_enabled", "true");
          localStorage.setItem("doge_password_protection_enabled", "true");
          
          // Clear any verification flags to start fresh
          localStorage.removeItem("doge_password_verified");
          localStorage.removeItem("doge_pin_verified");
        }
        if (testAuthType === "password") {
          window.fixPasswordAuthentication();
        } else if (testAuthType === "pin") {
          window.fixPINAuthentication();
        } else if (testAuthType === "two_factor") {
          window.fixTwoFactorAuthentication();
        }
        
        // For demo mode, force a refresh of the authentication state
        setTimeout(function() {
          // Dispatch a custom event to notify components of the logout
          const logoutEvent = new CustomEvent('doge_auth_state_changed', { 
            detail: { 
              action: 'logout',
              authType: testAuthType
            }
          });
          window.dispatchEvent(logoutEvent);
          
          console.log("📢 Dispatched auth state changed event after logout");
        }, 100);
      }
    };
    
    // Add the listener
    window.addEventListener("storage", window._logoutDetectionListener);
    console.log("🔧 Logout detection listener installed");
    
    // Set up a custom DOM event to force re-rendering when needed
    window.addEventListener("doge_auth_state_changed", function(event) {
      console.log(`🔄 Auth state change detected: ${event.detail.action} for ${event.detail.authType}`);
      
      // If it's a logout event, make sure we clear all auth flags after a slight delay
      if (event.detail.action === 'logout') {
        setTimeout(function() {
          console.log("🧹 Performing deep cleanup after logout");
          localStorage.setItem("doge_logged_in", "false");
          localStorage.removeItem("doge_security_unlocked");
          localStorage.setItem("doge_requires_auth", "true");
        }, 200);
      }
    });
    
    console.log("🔧 Auth state change event listener installed");
  }
  
  /**
   * Detect page load/refresh events to apply fixes if needed
   */
  function applyFixesOnLoad() {
    console.log("🔄 Checking if auth fixes needed on page load");
    
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    
    // Check for special auth test page integration - look for URL pattern
    const isAuthTestPage = window.location.pathname.includes('/auth-test');
    
    if (isAuthTestPage) {
      console.log("🧪 Auth Test page detected - installing special test button handlers");
      
      // We need to set up special event handlers for the auth test buttons
      setupAuthTestPageHandlers();
    }
    
    if (isTestMode && testAuthType) {
      console.log(`🧪 Test mode detected with auth type: ${testAuthType}`);
      
      // For auth-test page, always make sure auth state is clean
      if (isAuthTestPage) {
        console.log("📝 Auth test page - ensuring clean auth state");
        resetAuthenticationState(testAuthType);
        initializeSecuritySettings(testAuthType);
        
        // If we're on auth test and coming from a test button, set up correct starting state
        const urlSearchParams = new URLSearchParams(window.location.search);
        if (urlSearchParams.has('pin_test') || urlSearchParams.has('two_factor_test')) {
          console.log("🔄 Special test conditions detected in URL, applying fix");
          
          // Special handling for PIN test from auth-test page
          if (urlSearchParams.has('pin_test') && testAuthType === "pin") {
            console.log("🔐 PIN test detected from auth test page");
            window.fixPINAuthentication();
          }
          
          // Special handling for 2FA test from auth-test page
          if (urlSearchParams.has('two_factor_test') && testAuthType === "two_factor") {
            console.log("🔐 Two-factor test detected from auth test page");
            window.fixTwoFactorAuthentication();
          }
        }
      }
      // If not logged in, apply the appropriate fix
      else if (!isLoggedIn) {
        console.log("📝 Not logged in, applying auth fix");
        
        if (testAuthType === "password") {
          window.fixPasswordAuthentication();
        } else if (testAuthType === "pin") {
          window.fixPINAuthentication();
        } else if (testAuthType === "two_factor") {
          window.fixTwoFactorAuthentication();
        }
      } else {
        console.log("📝 Already logged in, no fix needed");
      }
    } else {
      console.log("📝 No test mode detected, no fix needed");
    }
  }
  
  /**
   * Set up special handlers for the auth test page buttons
   */
  function setupAuthTestPageHandlers() {
    // Handle auth test page button clicks by overriding behaviors
    
    // Wait a bit for the page to load fully
    setTimeout(() => {
      const buttons = document.querySelectorAll('button');
      
      // Find the PIN Protection button
      const pinButtons = Array.from(buttons).filter(button => 
        button.textContent && button.textContent.includes('PIN Protection')
      );
      
      if (pinButtons.length > 0) {
        console.log("🔘 Found PIN Protection button in auth test page");
        
        // Add extra handler to run after original click to ensure the fix is applied
        pinButtons[0].addEventListener('click', () => {
          console.log("🔘 PIN Protection button clicked - applying extra fix");
          
          // Small delay to let the original handler finish
          setTimeout(() => {
            const testAuthType = localStorage.getItem("doge_test_auth_type");
            
            if (testAuthType === "pin") {
              console.log("🔄 PIN test mode detected after button click, applying fix");
              window.fixPINAuthentication();
              
              // Force logged out state to ensure proper logout/login cycle
              localStorage.setItem("doge_logged_in", "false");
              localStorage.removeItem("doge_security_unlocked");
              localStorage.setItem("doge_requires_auth", "true");
            }
          }, 200);
        });
      }
      
      // Find the Two-Factor Auth button
      const twoFactorButtons = Array.from(buttons).filter(button => 
        button.textContent && button.textContent.includes('Two-Factor Auth')
      );
      
      if (twoFactorButtons.length > 0) {
        console.log("🔘 Found Two-Factor Auth button in auth test page");
        
        // Add extra handler to run after original click
        twoFactorButtons[0].addEventListener('click', () => {
          console.log("🔘 Two-Factor Auth button clicked - applying extra fix");
          
          // Small delay to let the original handler finish
          setTimeout(() => {
            const testAuthType = localStorage.getItem("doge_test_auth_type");
            
            if (testAuthType === "two_factor") {
              console.log("🔄 Two-factor test mode detected after button click, applying fix");
              window.fixTwoFactorAuthentication();
              
              // Force logged out state to ensure proper logout/login cycle
              localStorage.setItem("doge_logged_in", "false");
              localStorage.removeItem("doge_security_unlocked");
              localStorage.setItem("doge_requires_auth", "true");
            }
          }, 200);
        });
      }
      
      // Find and enhance the Reset Auth State button
      const resetButtons = Array.from(buttons).filter(button => 
        button.textContent && button.textContent.includes('RESET AUTH STATE')
      );
      
      if (resetButtons.length > 0) {
        console.log("🔘 Found Reset Auth State button in auth test page");
        
        // Add enhanced handler to properly clean up state
        resetButtons[0].addEventListener('click', () => {
          console.log("🔄 Reset Auth State button clicked - applying deep cleanup");
          
          // Apply full reset of the authentication state
          resetAuthenticationState();
          
          // Show notification that reset was enhanced
          const toast = document.createElement('div');
          toast.style.position = 'fixed';
          toast.style.bottom = '20px';
          toast.style.right = '20px';
          toast.style.backgroundColor = 'rgba(0,0,0,0.8)';
          toast.style.color = 'white';
          toast.style.padding = '10px 15px';
          toast.style.borderRadius = '5px';
          toast.style.zIndex = '9999';
          toast.textContent = '✅ Enhanced Auth State Reset Applied';
          
          document.body.appendChild(toast);
          
          // Remove the toast after a delay
          setTimeout(() => {
            document.body.removeChild(toast);
          }, 3000);
        });
      }
      
    }, 1000);
  }
  
  /**
   * Emergency override function to fix any authentication issues
   */
  window.emergencyAuthFix = function(authType) {
    console.log(`🚨 Emergency auth fix requested for ${authType || 'all'} mode`);
    
    if (authType) {
      // Set test mode and auth type
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_test_auth_type", authType);
      
      // Force logout state first for cleaner reset
      localStorage.setItem("doge_logged_in", "false");
      localStorage.removeItem("doge_security_unlocked");
      localStorage.setItem("doge_requires_auth", "true");
      
      // Apply specific fix
      if (authType === "password") {
        window.fixPasswordAuthentication();
      } else if (authType === "pin") {
        window.fixPINAuthentication();
      } else if (authType === "two_factor") {
        window.fixTwoFactorAuthentication();
      }
      
      // Force a DOM event to notify the application
      const fixEvent = new CustomEvent('doge_auth_emergency_fix', { 
        detail: { 
          action: 'reset',
          authType: authType
        }
      });
      window.dispatchEvent(fixEvent);
      
    } else {
      // Reset all auth state without specific type
      resetAuthenticationState();
      
      // Force a DOM event to notify complete reset
      const resetEvent = new CustomEvent('doge_auth_emergency_fix', { 
        detail: { 
          action: 'complete_reset',
          authType: null
        }
      });
      window.dispatchEvent(resetEvent);
    }
    
    // Set up event listener for emergency fix events if not already setup
    if (!window._emergencyFixListener) {
      window._emergencyFixListener = function(event) {
        console.log(`🚨 Emergency fix event: ${event.detail.action} for ${event.detail.authType || 'all'}`);
        
        // If this is a complete reset, add a forced page refresh suggestion
        if (event.detail.action === 'complete_reset') {
          console.log("💡 For a complete reset, consider refreshing the page after this operation");
          
          // Set a flag to indicate we're in an emergency recovery operation
          localStorage.setItem("doge_emergency_recovery", "true");
        }
      };
      
      window.addEventListener("doge_auth_emergency_fix", window._emergencyFixListener);
      console.log("🔧 Emergency fix event listener installed");
    }
    
    console.log("✅ Emergency auth fix applied");
  };
  
  /**
   * Force login with specified auth type - use with caution
   */
  window.forceLogin = function(authType) {
    console.log(`🔑 Force login requested for ${authType || 'default'} mode`);
    
    // Ensure we're in test mode with the specified auth type
    if (authType) {
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_test_auth_type", authType);
    }
    
    // Force logged in state
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.removeItem("doge_requires_auth");
    
    // Mark factors as verified based on auth type
    if (authType === "password" || authType === "two_factor") {
      localStorage.setItem("doge_password_verified", "true");
      localStorage.setItem("doge_password_manually_entered", "true");
    }
    
    if (authType === "pin" || authType === "two_factor") {
      localStorage.setItem("doge_pin_verified", "true");
      localStorage.setItem("doge_pin_manually_entered", "true");
    }
    
    if (authType === "two_factor") {
      localStorage.setItem("doge_2fa_first_factor_complete", "true");
    }
    
    // Dispatch event to notify the application
    const loginEvent = new CustomEvent('doge_auth_state_changed', { 
      detail: { 
        action: 'login',
        authType: authType
      }
    });
    window.dispatchEvent(loginEvent);
    
    console.log("✅ Force login applied");
    return true;
  };
  
  // Initialize all listeners
  setupPasswordVerificationListener();
  setupPINVerificationListener();
  setupTwoFactorCompletionListener();
  setupAuthTypeChangeListener();
  setupLogoutDetectionListener();
  
  // Apply fixes on load if needed
  applyFixesOnLoad();
  
  console.log("✅ Comprehensive authentication flow fix installed");
  
  /**
   * Simple and reliable logout function for testing
   */
  window.doLogout = function() {
    console.log("🔑 Performing clean logout");
    
    // Set logged out state
    localStorage.setItem("doge_logged_in", "false");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.setItem("doge_requires_auth", "true");
    
    // Clear verification flags
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_2fa_first_factor_complete");
    
    // Preserve test mode if active
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    // Dispatch logout event
    const logoutEvent = new CustomEvent('doge_auth_state_changed', { 
      detail: { 
        action: 'logout',
        authType: testAuthType
      }
    });
    window.dispatchEvent(logoutEvent);
    
    console.log("✅ Clean logout completed");
    return true;
  };
  
  // Global exports for browser console access
  window.resetAuthState = resetAuthenticationState;
  window.fixPassword = window.fixPasswordAuthentication;
  window.fixPIN = window.fixPINAuthentication;
  window.fix2FA = window.fixTwoFactorAuthentication;
  window.emergencyFix = window.emergencyAuthFix;
})();

console.log("🔧 Authentication flow fix v2 loaded");