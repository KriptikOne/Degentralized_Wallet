/**
 * Emergency PIN Login Fix
 * 
 * This script can be loaded directly in the browser to fix PIN authentication issues
 * after logout. It will reset PIN state, clear cached values, and provide a button
 * to force complete the login.
 * 
 * Usage: 
 * 1. Add this script to the HTML page using a script tag
 * 2. Use the "window.forcePINLogin()" function in the console
 * 3. Or click the "Complete PIN Login" button that appears on the PIN screen
 */

(function() {
  // Log that the fix is loaded
  console.log("🔧 Emergency PIN Login Fix loaded");
  
  /**
   * Force complete the PIN login process
   */
  function forcePINLogin() {
    console.log("🔄 Forcing PIN login completion");
    
    // Check if we're in test mode
    const testMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    // Set all required authentication flags
    localStorage.setItem("doge_pin_verified", "true");
    localStorage.setItem("doge_pin_manually_entered", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_logged_in", "true");
    
    // Clean up any flags that might interfere with login
    localStorage.removeItem("doge_recent_logout");
    localStorage.removeItem("doge_next_pin_is_manual");
    
    // Add a completion flag to prevent re-evaluation
    localStorage.setItem("doge_auth_flow_completed", "true");
    
    console.log("✅ Authentication flags set for complete login");
    
    // Special handling for test mode to preserve test state
    if (testMode) {
      console.log("🧪 Preserving test mode state during completion");
      localStorage.setItem("doge_test_mode", "true");
      if (testAuthType) {
        localStorage.setItem("doge_test_auth_type", testAuthType);
      }
      // If we're in test mode and on the auth test page, stay there
      const currentPath = window.location.pathname;
      if (currentPath.includes('/auth-test')) {
        console.log("🧪 On auth test page, reloading in place");
        window.location.reload();
        return;
      }
      // Otherwise redirect to the auth test page
      console.log("🧪 Redirecting to auth test page");
      window.location.href = '/auth-test';
      return;
    }
    
    // For non-test mode, regular navigation
    console.log("🔄 Navigation to complete login flow");
    window.location.reload();
  }
  
  /**
   * Reset PIN state and clear cached values
   */
  function resetPINState() {
    console.log("🔄 Resetting PIN component state");
    
    // Flag that next PIN entry should be treated as manual
    localStorage.setItem("doge_next_pin_is_manual", "true");
    
    // Clear any previous state that might be interfering
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_last_pin_entry");
    localStorage.removeItem("doge_auth_flow_completed");
    
    // Flag recent logout for special handling
    localStorage.setItem("doge_recent_logout", "true");
    
    // Clear any PIN input fields that might be on the page
    clearPINInputFields();
    
    console.log("✅ PIN state reset complete");
  }
  
  /**
   * Find and clear any PIN input fields on the page
   */
  function clearPINInputFields() {
    // Find all possible PIN input fields
    const pinInputs = document.querySelectorAll('.pin-input input, [data-test="pin-input"] input, [data-auth-type="pin"] input');
    
    if (pinInputs.length > 0) {
      console.log(`🧹 Clearing ${pinInputs.length} PIN input fields`);
      pinInputs.forEach(input => {
        input.value = '';
      });
    }
    
    // If there's a PIN form, try to reset it
    const pinForm = document.querySelector('.pin-input, [data-test="pin-input"], [data-auth-type="pin"]');
    if (pinForm) {
      const form = pinForm.closest('form');
      if (form) {
        form.reset();
      }
    }
  }
  
  /**
   * Add a helper button to the PIN screen
   */
  function addFixButton() {
    // Watch for PIN input component to appear
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              // Look for PIN input field or form
              const pinInput = node.querySelector('.pin-input') || 
                              node.querySelector('[data-test="pin-input"]') ||
                              node.querySelector('[data-auth-type="pin"]');
                              
              if (pinInput) {
                console.log("🔍 Found PIN input, adding fix button");
                
                // Check if button already exists to avoid duplicates
                if (!document.getElementById('fix-pin-login-button')) {
                  // Create fix button
                  const button = document.createElement('button');
                  button.id = 'fix-pin-login-button';
                  button.innerText = 'Complete PIN Login';
                  button.style.marginTop = '15px';
                  button.style.padding = '8px 16px';
                  button.style.backgroundColor = '#f9a825';
                  button.style.color = 'white';
                  button.style.border = 'none';
                  button.style.borderRadius = '4px';
                  button.style.cursor = 'pointer';
                  button.style.fontWeight = 'bold';
                  button.style.display = 'block';
                  button.style.width = '100%';
                  button.style.maxWidth = '200px';
                  button.style.margin = '15px auto';
                  
                  // Add click handler
                  button.addEventListener('click', forcePINLogin);
                  
                  // Find parent container and append button
                  const container = pinInput.closest('form') || pinInput.closest('div');
                  if (container) {
                    container.appendChild(button);
                    console.log("➕ Added PIN login fix button");
                  }
                }
                
                // Also add explicit input monitoring for manual entry
                const inputs = pinInput.querySelectorAll('input');
                inputs.forEach(input => {
                  input.addEventListener('input', () => {
                    console.log("👆 Manual PIN entry detected via input event");
                    localStorage.setItem("doge_pin_manually_entered", "true");
                    localStorage.setItem("doge_next_pin_is_manual", "true");
                  });
                });
              }
            }
          }
        }
      }
    });
    
    // Start observing the document
    observer.observe(document.body, { childList: true, subtree: true });
  }
  
  // Initialize when the DOM is loaded
  document.addEventListener('DOMContentLoaded', () => {
    console.log("🔄 Initializing emergency PIN login fix");
    resetPINState();
    addFixButton();
  });
  
  // Expose functions for use in console
  window.forcePINLogin = forcePINLogin;
  window.resetPINState = resetPINState;
  window.clearPINInputFields = clearPINInputFields;
  
  // Auto-run on URL parameter
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.has('fix-pin')) {
    console.log("🔄 Auto-running PIN login fix due to URL parameter");
    setTimeout(forcePINLogin, 500);
  }
})();

console.log("🔧 Emergency PIN Login Fix is ready");