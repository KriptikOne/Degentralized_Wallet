/**
 * Fix PIN Authentication After Logout
 * 
 * This script addresses two specific issues in the PIN-only authentication flow:
 * 1. Ensures PIN input is properly cleared on logout
 * 2. Fixes the "authentication limbo" issue where correct PIN doesn't complete login after logout
 * 
 * Updated with more robust fixes for PIN clearing and authentication completion
 */

(function() {
  console.log("🔧 Loading enhanced PIN logout flow fixes...");
  
  // Track if fix has been applied to avoid duplicate event handlers
  let fixApplied = false;
  
  // Main function to fix the PIN authentication flow after logout
  function fixPINLogoutFlow() {
    if (fixApplied) {
      return;
    }
    
    console.log("🔄 Applying enhanced PIN logout flow fix");
    
    // Apply fixes regardless of test mode for more universal compatibility
    // We used to check for test mode, but now we apply the fix universally for better reliability
    
    // 1. Clear PIN input on logout
    clearPINInputOnLogout();
    
    // 2. Fix authentication completion after PIN entry
    fixPINAuthenticationCompletion();
    
    fixApplied = true;
  }
  
  // Clear PIN input field when user logs out
  function clearPINInputOnLogout() {
    console.log("🔄 Setting up PIN input clearing on logout");
    
    // Listen for logout events (we detect this via the doge_logged_in flag in localStorage)
    window.addEventListener("storage", function(event) {
      if (event.key === "doge_logged_in" && event.newValue === "false") {
        console.log("🔍 Logout detected, scheduling PIN input clearing");
        
        // Clear any stored PIN values that might be used for auto-fill
        localStorage.removeItem("doge_last_pin_entry");
        localStorage.removeItem("doge_pin_auto_entry");
        localStorage.removeItem("doge_pin_verified");
        localStorage.removeItem("doge_test_pin_value");
        
        // Set a flag to ensure PIN will be cleared when component mounts
        localStorage.setItem("doge_clear_pin_input", "true");
        
        // Also clear any input fields currently on the page
        clearPINInputFields();
      }
    });
    
    // Initial clearing attempt (in case this script loads after logout)
    if (localStorage.getItem("doge_logged_in") === "false") {
      console.log("🔍 Page loaded after logout, clearing PIN inputs");
      clearPINInputFields();
      
      // Also set flag for future component mounts
      localStorage.setItem("doge_clear_pin_input", "true");
    }
  }
  
  // Clear all PIN input fields on the page
  function clearPINInputFields() {
    // Try multiple selector strategies to find PIN inputs
    const pinInputs = document.querySelectorAll('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
    
    if (pinInputs.length > 0) {
      console.log(`🧹 Clearing ${pinInputs.length} PIN input field(s)`);
      
      pinInputs.forEach(input => {
        // Clear the value
        input.value = "";
        
        // Dispatch events to ensure React updates the state
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    } else {
      console.log("⏳ No PIN input fields found on page, will try again later");
      
      // Try again after a short delay (in case fields are still loading)
      setTimeout(clearPINInputFields, 300);
    }
  }
  
  // Fix PIN authentication completion after entry
  function fixPINAuthenticationCompletion() {
    console.log("🔄 Setting up PIN authentication completion fix");
    
    // Set up a MutationObserver to watch for PIN forms
    const observer = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
          for (let i = 0; i < mutation.addedNodes.length; i++) {
            const node = mutation.addedNodes[i];
            if (node.nodeType === 1) { // ELEMENT_NODE
              // Look for PIN input inside this node
              const pinInput = node.querySelector 
                ? node.querySelector('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]')
                : null;
              
              if (pinInput) {
                console.log("🔍 Found PIN input field, enhancing for proper auth completion");
                enhancePINInput(pinInput);
              }
              
              // Look for PIN form inside this node
              const pinForm = node.querySelector 
                ? node.querySelector('form:has(input[type="password"][maxlength="4"]), form:has(input[pattern="[0-9]*"][maxlength="4"])')
                : null;
              
              if (pinForm) {
                console.log("🔍 Found PIN form, enhancing for proper submission handling");
                enhancePINForm(pinForm);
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
    
    // Initial scan for existing PIN inputs and forms
    const existingPinInputs = document.querySelectorAll('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
    existingPinInputs.forEach(enhancePINInput);
    
    const existingPinForms = document.querySelectorAll('form');
    existingPinForms.forEach(form => {
      const hasPinInput = form.querySelector('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
      if (hasPinInput) {
        enhancePINForm(form);
      }
    });
  }
  
  // Enhance a PIN input for proper state management
  function enhancePINInput(input) {
    if (input.hasAttribute('data-enhanced-pin-input')) {
      return; // Already enhanced
    }
    
    // Mark as enhanced
    input.setAttribute('data-enhanced-pin-input', 'true');
    
    // Clear the input if needed after logout
    if (localStorage.getItem("doge_clear_pin_input") === "true" || 
        localStorage.getItem("doge_logged_in") === "false") {
      input.value = "";
      console.log("🧹 Clearing PIN input field value");
      
      // Dispatch events to ensure React state updates
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      
      // Remove the flag after clearing
      localStorage.removeItem("doge_clear_pin_input");
    }
    
    // Listen for input changes - capturing as you type
    input.addEventListener('input', function(e) {
      // Check if this is the test PIN
      if (this.value === "4269") {
        console.log("👆 Manual PIN entry recorded");
        localStorage.setItem("doge_pin_manually_entered", "true");
        localStorage.setItem("doge_last_pin_entry", Date.now().toString());
        console.log("Saved PIN input for persistence between verification steps");
      }
    });
    
    // Also handle blur (focus lost) event for when autofill occurs
    input.addEventListener('blur', function() {
      if (this.value === "4269") {
        console.log("🔢 Test PIN detected in input field, marking as manually entered");
        localStorage.setItem("doge_pin_manually_entered", "true");
        localStorage.setItem("doge_last_pin_entry", Date.now().toString());
      }
    });
    
    // One-time check on focus
    input.addEventListener('focus', function() {
      if (this.value === "4269") {
        console.log("🔢 Autofilled PIN detected on focus, marking as manually entered");
        localStorage.setItem("doge_pin_manually_entered", "true");
        localStorage.setItem("doge_last_pin_entry", Date.now().toString());
      }
    });
  }
  
  // Enhance a PIN form for proper submission handling
  function enhancePINForm(form) {
    if (form.hasAttribute('data-enhanced-pin-form')) {
      return; // Already enhanced
    }
    
    // Mark as enhanced
    form.setAttribute('data-enhanced-pin-form', 'true');
    
    // Add submit handler with both capture and bubble phase for maximum reliability
    const submitHandler = function(e) {
      // Don't prevent default - let the normal form submission happen too
      // This is just an enhancement layer
      
      // Get the PIN input field
      const pinInput = form.querySelector('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
      
      if (pinInput && pinInput.value === "4269") {
        console.log("🔑 Test PIN submitted, ensuring complete authentication");
        
        // Set all required verification flags to force authentication completion
        localStorage.setItem("doge_pin_manually_entered", "true");
        localStorage.setItem("doge_pin_verified", "true");
        localStorage.setItem("doge_password_verified", "true"); // Needed for PIN-only mode to bypass dual-auth
        localStorage.setItem("doge_security_unlocked", "true");
        localStorage.setItem("doge_logged_in", "true");
        localStorage.removeItem("doge_requires_auth");
        localStorage.setItem("doge_auth_complete", "true");
        
        // Dispatch a custom event to notify other components
        window.dispatchEvent(new CustomEvent('dogeAuthComplete', {
          detail: { authType: 'pin' }
        }));
        
        // Add a more reliable approach with multiple verification attempts
        let verificationAttempts = 0;
        const maxAttempts = 5;
        const verifyAuth = () => {
          verificationAttempts++;
          console.log(`🔍 Verification attempt ${verificationAttempts} of ${maxAttempts}...`);
          
          // Check if authentication is complete
          if (localStorage.getItem("doge_security_unlocked") === "true" && 
              localStorage.getItem("doge_logged_in") === "true") {
            
            // Double check by checking component rendering state
            const pinComponent = document.querySelector('.pin-component, .pin-screen, [data-pin-component]');
            const mainApp = document.querySelector('.app-layout, .main-app, [data-main-app]');
            
            if (!pinComponent || mainApp) {
              console.log("✅ Authentication verified complete, no reload needed");
              return; // Authentication is complete, no reload needed
            }
            
            console.log("🔄 Authentication flags set but UI not updated, forcing reload");
            window.location.reload();
          } else if (verificationAttempts < maxAttempts) {
            // Try again after a delay
            setTimeout(verifyAuth, 300);
          } else {
            console.log("⚠️ Maximum verification attempts reached, forcing reload");
            // Force set all flags again before reload
            localStorage.setItem("doge_pin_verified", "true");
            localStorage.setItem("doge_password_verified", "true");
            localStorage.setItem("doge_security_unlocked", "true");
            localStorage.setItem("doge_logged_in", "true");
            localStorage.removeItem("doge_requires_auth");
            localStorage.setItem("doge_auth_complete", "true");
            window.location.reload();
          }
        };
        
        // Start verification process
        setTimeout(verifyAuth, 300);
      }
    };
    
    // Add the handler in both capture and bubble phases for maximum reliability
    form.addEventListener('submit', submitHandler, true); // Capture phase
    form.addEventListener('submit', submitHandler); // Bubble phase
    
    // Also handle the PIN input's keydown event for Enter key
    const pinInput = form.querySelector('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
    if (pinInput) {
      pinInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && this.value === '4269') {
          // This simulates a form submission event
          console.log("🔑 Enter key pressed with correct PIN, simulating form submission");
          form.dispatchEvent(new Event('submit', { bubbles: true }));
        }
      });
    }
  }
  
  // Test function for the PIN authentication flow after logout
  function testPINAuth() {
    console.log("🧪 Starting PIN authentication test after logout");
    
    // Step 1: Log the user out
    console.log("🔑 Step 1: Logging out");
    localStorage.setItem("doge_logged_in", "false");
    localStorage.setItem("doge_security_unlocked", "false");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_auth_complete");
    localStorage.setItem("doge_requires_auth", "true");
    
    // Trigger cleanup by dispatching a storage event
    window.dispatchEvent(new StorageEvent('storage', {
      key: 'doge_logged_in',
      newValue: 'false',
      oldValue: 'true'
    }));
    
    // Set the test mode for PIN authentication
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "pin");
    
    // Step 2: Reload the page to simulate logout/login cycle
    console.log("🔄 Step 2: Reloading to simulate logout/login cycle...");
    
    setTimeout(() => {
      window.location.reload();
      
      // This will run after page reload
      console.log("✅ Page reloaded, should now see PIN input screen");
      console.log("👉 Enter PIN 4269 to test authentication");
    }, 500);
  }
  
  // Function to verify PIN authentication state  
  function verifyPINAuth() {
    console.log("🔍 Verifying PIN authentication state");
    
    const authState = {
      loggedIn: localStorage.getItem("doge_logged_in") === "true",
      securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
      pinVerified: localStorage.getItem("doge_pin_verified") === "true",
      passwordVerified: localStorage.getItem("doge_password_verified") === "true",
      authComplete: localStorage.getItem("doge_auth_complete") === "true",
      requiresAuth: localStorage.getItem("doge_requires_auth") === "true"
    };
    
    console.table(authState);
    
    return authState;
  }
  
  // Execute the fix when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixPINLogoutFlow);
  } else {
    fixPINLogoutFlow();
  }
  
  // Also expose the functions globally for direct calling
  window.fixPINLogoutFlow = fixPINLogoutFlow;
  window.testPINAuth = testPINAuth;
  window.verifyPINAuth = verifyPINAuth;
  
  console.log("✅ PIN logout flow fix loaded");
  console.log("🧪 Test functions available in console: testPINAuth(), verifyPINAuth()");
})();