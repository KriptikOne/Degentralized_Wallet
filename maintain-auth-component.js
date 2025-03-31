
/**
 * Script to maintain correct authentication component after logout
 * This ensures the two-factor authentication flow uses the correct component
 * when logging back in after logging out
 */

(function() {
  console.log("🔄 Auth Component Persistence script loaded");
  
  // Store the current URL's query parameters when logging out
  window.addEventListener('storage', function(event) {
    // Check if this is a logout event
    if (event.key === 'doge_logged_in' && event.newValue === 'false') {
      console.log("👋 User logged out, storing current authentication configuration");
      
      // Save the current URL parameters
      const url = new URL(window.location.href);
      const twoFactorTest = url.searchParams.get('two_factor_test');
      const testType = url.searchParams.get('test_type');
      const authReason = url.searchParams.get('auth_reason');
      
      if (twoFactorTest === 'true') {
        localStorage.setItem('doge_auth_component_twoFactorTest', 'true');
        localStorage.setItem('doge_auth_component_testType', testType || '');
        localStorage.setItem('doge_auth_component_authReason', authReason || '');
        localStorage.setItem('doge_auth_component_preserve', 'true');
        console.log("💾 Saved two-factor authentication component configuration");
      }
    }
    
    // Check if this is a login event
    if (event.key === 'doge_logged_in' && event.newValue === 'true') {
      // Check if we need to restore the component configuration
      if (localStorage.getItem('doge_auth_component_preserve') === 'true') {
        console.log("🔄 User logged in, restoring previous authentication component");
        
        // Get the saved parameters
        const twoFactorTest = localStorage.getItem('doge_auth_component_twoFactorTest');
        const testType = localStorage.getItem('doge_auth_component_testType');
        const authReason = localStorage.getItem('doge_auth_component_authReason');
        
        if (twoFactorTest === 'true') {
          // Instead of redirecting to auth-test, set flags for password protection screen
          console.log("🔐 Restoring two-factor authentication settings");
          localStorage.setItem('doge_test_mode', 'true');
          localStorage.setItem('doge_test_auth_type', 'two_factor');
          
          // Navigate to home page which will show the password protection screen
          window.location.href = "/";
          
        }
      }
    }
  });
  
  // Also check on page load
  document.addEventListener('DOMContentLoaded', function() {
    // Check if we need to restore the component configuration
    if (localStorage.getItem('doge_auth_component_preserve') === 'true' && 
        localStorage.getItem('doge_logged_in') === 'true') {
      
      // Clear the preservation flag to avoid endless redirects
      localStorage.setItem('doge_auth_component_preserve', 'false');
      
      // Get the saved parameters
      const twoFactorTest = localStorage.getItem('doge_auth_component_twoFactorTest');
      const testType = localStorage.getItem('doge_auth_component_testType');
      const authReason = localStorage.getItem('doge_auth_component_authReason');
      
      if (twoFactorTest === 'true') {
        // Check if we're already on the correct URL
        const currentUrl = new URL(window.location.href);
        const currentTwoFactorTest = currentUrl.searchParams.get('two_factor_test');
        
        if (currentTwoFactorTest !== 'true') {
          // Instead of redirecting to auth-test, set flags for password protection screen
          console.log("🔐 Restoring two-factor authentication settings on page load");
          localStorage.setItem('doge_test_mode', 'true');
          localStorage.setItem('doge_test_auth_type', 'two_factor');
          
          // Navigate to home page which will show the password protection screen
          window.location.href = "/";
        }
      }
    }
  });
})();
