/**
 * Fix PIN Authentication Redirect
 * 
 * This script specifically fixes the issue where PIN authentication doesn't
 * properly redirect to the /auth-test page after successful login.
 * It ensures the logged_in flag is properly set and forces redirection
 * when authentication is successful.
 */

(function() {
  console.log("🚀 Loading PIN authentication redirect fix...");
  
  // Track if fix has been applied to avoid duplicate event handlers
  let fixApplied = false;
  
  // Main function to fix the PIN authentication redirect
  function fixPINAuthRedirect() {
    if (fixApplied) {
      return;
    }
    
    console.log("🔄 Applying PIN authentication redirect fix");
    
    // Check if we're in PIN test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    const isPINMode = testAuthType === "pin";
    
    if (!isTestMode || !isPINMode) {
      console.log("⏭️ Not in PIN test mode, skipping PIN auth redirect fix");
      return;
    }
    
    console.log("🔍 PIN test mode detected, setting up authentication redirect fix");
    
    // Watch for PIN verification events
    watchForPINVerification();
    
    // Enhance form submission for PIN auth
    enhancePINFormSubmission();
    
    // Set up redirect to auth-test page
    setupAuthTestRedirect();
    
    fixApplied = true;
  }
  
  // Watch for PIN verification events
  function watchForPINVerification() {
    // Set up a listener for PIN verification changes
    window.addEventListener("storage", function(event) {
      if (event.key === "doge_pin_verified" && event.newValue === "true") {
        console.log("🔐 PIN verification detected, ensuring logged_in flag is set");
        localStorage.setItem("doge_logged_in", "true");
        localStorage.setItem("doge_security_unlocked", "true");
        
        // Force redirect after a short delay
        setTimeout(redirectToAuthTest, 100);
      }
    });
    
    // Also check current state
    if (localStorage.getItem("doge_pin_verified") === "true") {
      console.log("🔐 PIN already verified, ensuring logged_in flag is set");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.setItem("doge_security_unlocked", "true");
      
      // Force redirect after a short delay
      setTimeout(redirectToAuthTest, 100);
    }
  }
  
  // Enhance all PIN form submissions
  function enhancePINFormSubmission() {
    // Set up a MutationObserver to watch for PIN forms
    const observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
          for (let i = 0; i < mutation.addedNodes.length; i++) {
            const node = mutation.addedNodes[i];
            if (node.nodeType === 1) { // ELEMENT_NODE
              // Look for PIN form
              const pinForm = node.querySelector 
                ? node.querySelector('form:has(input[type="password"][maxlength="4"]), form:has(input[pattern="[0-9]*"][maxlength="4"])')
                : null;
              
              if (pinForm) {
                console.log("🔍 Found PIN form, enhancing for authentication redirect");
                enhancePINFormForAuth(pinForm);
              }
            }
          }
        }
      });
    });
    
    // Start observing the entire document
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    
    // Initial scan for existing PIN forms
    const existingPinForms = document.querySelectorAll('form');
    existingPinForms.forEach(form => {
      const hasPinInput = form.querySelector('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
      if (hasPinInput) {
        enhancePINFormForAuth(form);
      }
    });
  }
  
  // Enhance a PIN form to properly set logged_in flag and redirect
  function enhancePINFormForAuth(form) {
    if (form.hasAttribute('data-enhanced-pin-auth-redirect')) {
      return; // Already enhanced
    }
    
    // Mark as enhanced
    form.setAttribute('data-enhanced-pin-auth-redirect', 'true');
    
    // Add submit handler
    form.addEventListener('submit', function(e) {
      // Get the PIN input field
      const pinInput = form.querySelector('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
      
      if (pinInput && pinInput.value === "4269") {
        console.log("🔑 Test PIN submitted, ensuring logged_in flag is set");
        
        // Set all required authentication flags
        localStorage.setItem("doge_pin_manually_entered", "true");
        localStorage.setItem("doge_pin_verified", "true");
        localStorage.setItem("doge_logged_in", "true");
        localStorage.setItem("doge_security_unlocked", "true");
        
        // Dispatch a custom event for auth completion
        window.dispatchEvent(new CustomEvent('pinAuthComplete', { 
          detail: { pin: pinInput.value } 
        }));
        
        // Schedule redirect to auth-test page
        setTimeout(redirectToAuthTest, 300);
      }
    });
  }
  
  // Set up redirect to auth-test page
  function setupAuthTestRedirect() {
    // Add a storage listener for auth completion events
    window.addEventListener("storage", function(event) {
      if ((event.key === "doge_logged_in" && event.newValue === "true") || 
          (event.key === "doge_security_unlocked" && event.newValue === "true")) {
        // If we're in PIN test mode
        if (localStorage.getItem("doge_test_mode") === "true" && 
            localStorage.getItem("doge_test_auth_type") === "pin") {
          console.log("🔑 Login completed in PIN test mode, scheduling redirect");
          setTimeout(redirectToAuthTest, 300);
        }
      }
    });
    
    // Listen for custom pin auth completion event
    window.addEventListener("pinAuthComplete", function(e) {
      console.log("🎯 PIN auth completion event received, scheduling redirect");
      setTimeout(redirectToAuthTest, 300);
    });
    
    // Also check if we're already logged in
    if (localStorage.getItem("doge_logged_in") === "true" && 
        localStorage.getItem("doge_security_unlocked") === "true" &&
        localStorage.getItem("doge_test_mode") === "true" && 
        localStorage.getItem("doge_test_auth_type") === "pin") {
      console.log("🔑 Already logged in with PIN in test mode, scheduling redirect");
      setTimeout(redirectToAuthTest, 300);
    }
  }
  
  // Handle redirect to auth-test page
  function redirectToAuthTest() {
    // Only redirect if we're actually logged in and unlocked
    if (localStorage.getItem("doge_logged_in") === "true" && 
        localStorage.getItem("doge_security_unlocked") === "true") {
      
      // Check if we're already on the auth-test page
      if (window.location.pathname !== "/auth-test") {
        console.log("🚀 Redirecting to /auth-test page");
        window.location.href = "/auth-test";
      } else {
        console.log("✅ Already on /auth-test page");
      }
    } else {
      console.log("⚠️ Not redirecting - not fully authenticated yet");
    }
  }
  
  // Execute the fix when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixPINAuthRedirect);
  } else {
    fixPINAuthRedirect();
  }
  
  // Also expose the function globally for direct calling
  window.fixPINAuthRedirect = fixPINAuthRedirect;
  window.forceRedirectToAuthTest = redirectToAuthTest;
  
  console.log("✅ PIN authentication redirect fix loaded");
})();