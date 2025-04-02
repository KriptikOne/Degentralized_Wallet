/**
 * Fix for Test Authentication Redirect
 * 
 * This script handles redirecting to the /auth-test page after successful authentication
 * in test/demo mode. It resolves the issue where PIN authentication doesn't properly redirect
 * after successful verification.
 */

(function() {
  console.log("🔧 Loading fix for test auth redirect...");
  
  // Function to check if we should redirect to auth-test page
  function setupAuthTestRedirect() {
    // Listen for authentication state changes
    window.addEventListener('storage', function(event) {
      if (event.key === "doge_pin_verified" && event.newValue === "true") {
        checkForAuthTestRedirect();
      }
      else if (event.key === "doge_security_unlocked" && event.newValue === "true") {
        checkForAuthTestRedirect();
      }
      else if (event.key === "doge_logged_in" && event.newValue === "true") {
        checkForAuthTestRedirect();
      }
      else if (event.key === "doge_auth_complete" && event.newValue === "true") {
        checkForAuthTestRedirect();
      }
    });
    
    // Also set up a custom event listener for authentication completion
    window.addEventListener('dogeAuthComplete', function(event) {
      console.log("📢 Auth complete event received, checking for redirect");
      checkForAuthTestRedirect();
    });
    
    // Check if we're in a state that requires redirect
    checkForAuthTestRedirect();
    
    // Also check again after a small delay for race condition cases
    setTimeout(checkForAuthTestRedirect, 500);
    setTimeout(checkForAuthTestRedirect, 1000);
    setTimeout(checkForAuthTestRedirect, 2000);
  }
  
  // Check if we're in test mode and should redirect to auth-test page
  function checkForAuthTestRedirect() {
    console.log("🔍 Checking if auth-test redirect needed");
    
    // Only proceed if we have the needed authentication state
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const isSecurityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
    const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
    const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
    
    if (isTestMode && isSecurityUnlocked && isPinVerified && isLoggedIn) {
      // Check if we're currently at the login/unlock screen
      const currentPath = window.location.pathname;
      const isOnAppPage = 
        !currentPath.includes('auth-test') && 
        (currentPath === '/' || currentPath === '');
        
      if (isOnAppPage) {
        console.log("🔄 Test mode authentication complete, redirecting to /auth-test");
        
        // Set a flag to prevent redirect loops
        if (localStorage.getItem("doge_redirect_in_progress") !== "true") {
          localStorage.setItem("doge_redirect_in_progress", "true");
          
          // Force redirect to the auth-test page
          console.log("🔗 Redirecting to /auth-test page after PIN verification");
          window.location.href = "/auth-test";
          
          // Clear the redirect flag after a delay
          setTimeout(function() {
            localStorage.removeItem("doge_redirect_in_progress");
          }, 3000);
        }
      }
    }
  }
  
  // Run the setup when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupAuthTestRedirect);
  } else {
    setupAuthTestRedirect();
  }
  
  // Set up periodic check for edge cases
  setInterval(checkForAuthTestRedirect, 1000);
  
  console.log("✅ Test auth redirect fix loaded");
})();