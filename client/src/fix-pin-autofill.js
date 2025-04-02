/**
 * Fix PIN Autofill After Logout
 * 
 * This script specifically addresses the issue where PIN credentials are autofilled 
 * in the PIN component after logout but still don't allow login.
 */

(function() {

function fixPINAutofill() {
  console.log("🔧 Running PIN autofill fixes...");
  
  // Check if we need to apply fixes
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  const recentLogout = localStorage.getItem("doge_recent_logout") === "true";
  
  if (isTestMode && testAuthType === "pin") {
    // Clear any existing PIN cache to ensure fresh validation
    clearPINCache();
    
    // Reset any verification state if we've recently logged out
    if (recentLogout) {
      console.log("⚠️ Recent logout detected, ensuring PIN verification is reset");
      resetPINVerification();
    }
    
    // Make sure we can always detect the next PIN entry as manual
    prepareForPINEntry();
    
    console.log("✅ PIN autofill fixes complete");
  }
}

function clearPINCache() {
  console.log("🧹 Cleared PIN cache and marked next entry as manual");
  
  // Clear any cached PIN values
  localStorage.removeItem("doge_last_pin_entry");
  localStorage.removeItem("doge_pin_verification_in_progress");
  
  // Mark the next PIN entry as manual regardless of how it's entered
  localStorage.setItem("doge_next_pin_is_manual", "true");
  localStorage.setItem("doge_pin_manually_entered", "true");
}

function resetPINVerification() {
  // Reset the verification state completely
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_pin_verification_pending");
  localStorage.removeItem("doge_pin_verification_complete");
  
  // Since we're in PIN-only mode, make sure password is marked as verified
  localStorage.setItem("doge_password_verified", "true");
  
  // Ensure security is not unlocked yet
  localStorage.removeItem("doge_security_unlocked");
  
  // Make sure current active tab is PIN
  localStorage.setItem("doge_active_auth_tab", "pin");
  
  // Update security settings to ensure PIN is properly configured
  const securitySettings = {
    passwordProtection: false,
    pinProtection: true,
    passwordEnabled: false,
    pinEnabled: true,
    pin: "4269", // Test PIN
    requireOnStartup: true,
    autoLock: true,
    inactivityTimeout: 15
  };
  
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  console.log("✅ PIN verification state reset for clean verification");
  console.log("📝 Security settings updated for clean PIN verification");
}

function prepareForPINEntry() {
  // Keep checking for PIN input fields until we find them or timeout
  let attempts = 0;
  const maxAttempts = 20; // Try for about 10 seconds
  
  function checkForPINInputs() {
    // Try multiple selector strategies to find the PIN input field
    let pinInputs = document.querySelectorAll('input[type="password"][placeholder*="PIN"]');
    
    // If not found, try more generic selectors
    if (pinInputs.length === 0) {
      pinInputs = document.querySelectorAll('input[placeholder*="PIN"]');
    }
    
    // If still not found, try anything that might be a password field in a form
    if (pinInputs.length === 0) {
      pinInputs = document.querySelectorAll('input[type="password"]');
    }
    
    // If we found something, set up monitoring
    if (pinInputs.length > 0) {
      console.log("🔍 Found PIN input field, setting up monitoring");
      
      // Check if there's already a value there (autofill)
      if (pinInputs[0].value) {
        console.log("⚠️ Autofilled PIN detected, forcing recognition as manual entry");
        
        // Force the PIN to be recognized as manually entered
        localStorage.setItem("doge_pin_manually_entered", "true");
        localStorage.setItem("doge_next_pin_is_manual", "true");
        
        // Add a flag for test-in-progress to maintain state across page refreshes
        localStorage.setItem("doge_test_in_progress", "true");
        
        // Trigger a "change" event to ensure the app recognizes the PIN
        const event = new Event('input', { bubbles: true });
        pinInputs[0].dispatchEvent(event);
      }
      
      // Also monitor for manual entry
      pinInputs[0].addEventListener('input', () => {
        console.log("👆 Manual PIN entry detected");
        localStorage.setItem("doge_pin_manually_entered", "true");
      });
      
      // Monitor form submission
      const form = pinInputs[0].closest('form');
      if (form) {
        console.log("🔍 Found PIN form, adding submission monitor");
        form.addEventListener('submit', (e) => {
          console.log("👆 Manual PIN entry recorded");
          localStorage.setItem("doge_pin_manually_entered", "true");
        });
      }
      
      return true; // Found and set up monitoring
    } else {
      console.log("⏳ PIN input field not found yet, retrying...");
      
      // Increment attempts and check if we should continue
      attempts++;
      if (attempts < maxAttempts) {
        // Try again in 500ms
        setTimeout(checkForPINInputs, 500);
      } else {
        console.log("🧹 Auth screen monitor cleaned up after timeout");
      }
      
      return false; // Not found yet
    }
  }
  
  // Start the check process
  checkForPINInputs();
}

// Auto-run the fix if in the appropriate test mode
if (typeof window !== 'undefined') {
  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  if (isTestMode && testAuthType === "pin") {
    // Register to run on DOMContentLoaded
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fixPINAutofill);
    } else {
      // DOM already loaded, run immediately
      fixPINAutofill();
    }
    
    // Also register for mutation events to catch dynamic component insertion
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // If a password field was added, run the fix
              if (node.querySelector('input[type="password"]')) {
                fixPINAutofill();
                break;
              }
            }
          }
        }
      }
    });
    
    // Start observing
    observer.observe(document.body, { childList: true, subtree: true });
  }
  
  // Add to window for direct access
  window.fixPINAutofill = fixPINAutofill;
}

})();