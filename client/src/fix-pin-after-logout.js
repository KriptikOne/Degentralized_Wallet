/**
 * Fix PIN Input Clearing After Logout
 * 
 * This script specifically addresses the issue where PIN input fields aren't 
 * properly cleared after logout, making re-login difficult.
 */

(function() {
  console.log("🔧 Loading PIN input clearing fix after logout...");
  
  // Track if fix has been applied to avoid duplicate event handlers
  let fixApplied = false;
  
  // Main function to fix PIN input clearing after logout
  function fixPINInputClearing() {
    if (fixApplied) {
      return;
    }
    
    console.log("🔄 Applying PIN input clearing fix");
    
    // Listen for logout events
    window.addEventListener("storage", function(event) {
      if (event.key === "doge_logged_in" && event.newValue === "false") {
        console.log("🔍 Logout detected, clearing PIN input cache");
        
        // Clear any stored PIN values that might be used for auto-fill
        localStorage.removeItem("doge_last_pin_entry");
        localStorage.removeItem("doge_pin_auto_entry");
        localStorage.removeItem("doge_pin_verified");
        localStorage.removeItem("doge_pin_manually_entered");
        localStorage.removeItem("doge_test_pin_value");
        
        // Set a special flag to ensure PIN fields will be cleared on component mount
        localStorage.setItem("doge_clear_pin_input_after_logout", "true");
        
        // Find and clear any PIN input fields currently on page
        setTimeout(clearPINInputFields, 100);
      }
    });
    
    // Monitor for PIN input fields and ensure they're cleared if the logout flag is set
    const pinInputObserver = new MutationObserver(function(mutations) {
      if (localStorage.getItem("doge_clear_pin_input_after_logout") === "true") {
        const pinInputs = document.querySelectorAll('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
        
        if (pinInputs.length > 0) {
          console.log("🧹 Found PIN input field to clear after logout");
          clearPINInputFields();
          
          // Remove the flag after clearing to prevent repeated clearing
          localStorage.removeItem("doge_clear_pin_input_after_logout");
        }
      }
    });
    
    // Start observing the document for PIN input fields
    pinInputObserver.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    
    // Mark as applied
    fixApplied = true;
  }
  
  // Function to clear all PIN input fields on the page
  function clearPINInputFields() {
    // Find all PIN input fields (password inputs with maxlength=4 or numeric inputs with maxlength=4)
    const pinInputs = document.querySelectorAll('input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"]');
    
    if (pinInputs.length > 0) {
      console.log(`🧹 Clearing ${pinInputs.length} PIN input field(s) after logout`);
      
      pinInputs.forEach(input => {
        // Clear the value
        input.value = "";
        
        // Dispatch events to ensure React state updates
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    } else {
      console.log("⏳ No PIN input fields found, will try again when they appear");
    }
  }
  
  // Apply fix when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixPINInputClearing);
  } else {
    fixPINInputClearing();
  }
  
  // Also check if we're loaded after a logout and need immediate clearing
  if (localStorage.getItem("doge_logged_in") === "false") {
    console.log("🔍 Page loaded after logout, setting up PIN input clearing");
    localStorage.setItem("doge_clear_pin_input_after_logout", "true");
  }
  
  console.log("✅ PIN input clearing fix loaded");
})();