/**
 * Auth Test Page Fix Loader
 * 
 * This script loads the authentication fix specifically for the auth-test page
 * to ensure that all authentication test buttons work correctly.
 */

(function() {
  console.log("🔧 Auth Test Fix Loader initializing...");
  
  function loadAuthFix() {
    // Check if we're on the auth-test page
    if (window.location.pathname.includes('/auth-test')) {
      console.log("📍 Auth test page detected - loading authentication fix");
      
      // Load the authentication fix script dynamically
      const script = document.createElement('script');
      script.src = '/fix-auth-flow.js';
      script.async = true;
      
      // Add load handlers
      script.onload = () => {
        console.log("✅ Auth fix script loaded successfully for auth test page");
        
        // Add special handling for PIN and 2FA test buttons
        enhanceAuthTestButtons();
      };
      
      script.onerror = () => {
        console.error("❌ Failed to load auth fix script for auth test page");
      };
      
      // Add script to page
      document.head.appendChild(script);
    }
  }
  
  // Function to enhance auth test buttons with special handling
  function enhanceAuthTestButtons() {
    console.log("🔍 Scanning for auth test buttons to enhance...");
    
    // Wait for buttons to be fully rendered
    setTimeout(() => {
      // Get all buttons on the page
      const allButtons = document.querySelectorAll('button');
      
      // Find auth test buttons by text content
      const pinButton = Array.from(allButtons).find(btn => 
        btn.textContent && btn.textContent.includes('PIN Protection')
      );
      
      const twoFactorButton = Array.from(allButtons).find(btn => 
        btn.textContent && btn.textContent.includes('Two-Factor Auth')
      );
      
      const resetButton = Array.from(allButtons).find(btn => 
        btn.textContent && btn.textContent.includes('RESET')
      );
      
      // Add special hover effects to indicate enhanced buttons
      [pinButton, twoFactorButton, resetButton].forEach(btn => {
        if (btn) {
          // Add special hover effect to indicate enhanced buttons
          btn.dataset.enhanced = "true";
          
          // Add a subtle green border to indicate enhanced buttons
          const originalTransition = btn.style.transition || '';
          const originalBorder = btn.style.border || '';
          
          btn.style.transition = originalTransition + ', border 0.3s ease-in-out';
          
          // Add a custom event to force logout state for PIN and 2FA buttons
          if (btn === pinButton || btn === twoFactorButton) {
            btn.addEventListener('click', () => {
              console.log("🔄 Enhanced auth test button clicked - will ensure proper logout");
              
              // Small delay to let the original handler finish
              setTimeout(() => {
                // Force a clean logout state to ensure proper logout/login cycle
                if (window.doLogout) {
                  window.doLogout();
                  console.log("✅ Forced clean logout state for auth test");
                } else {
                  console.log("⚠️ Logout helper not available, using manual logout");
                  localStorage.setItem("doge_logged_in", "false");
                  localStorage.removeItem("doge_security_unlocked");
                  localStorage.setItem("doge_requires_auth", "true");
                }
              }, 300);
            });
          }
          
          // Add an enhanced reset handler
          if (btn === resetButton) {
            btn.addEventListener('click', () => {
              console.log("🔄 Enhanced reset button clicked - performing deep reset");
              
              // Deep reset all auth state flags
              const appKeys = Object.keys(localStorage).filter(key => key.startsWith('doge_'));
              appKeys.forEach(key => localStorage.removeItem(key));
              
              // Add visual confirmation
              const toast = document.createElement('div');
              toast.textContent = "✅ Enhanced auth reset applied";
              toast.style.position = 'fixed';
              toast.style.bottom = '20px';
              toast.style.right = '20px';
              toast.style.backgroundColor = '#4caf50';
              toast.style.color = 'white';
              toast.style.padding = '10px 15px';
              toast.style.borderRadius = '4px';
              toast.style.zIndex = '9999';
              toast.style.boxShadow = '0 2px 10px rgba(0,0,0,0.2)';
              
              document.body.appendChild(toast);
              
              // Remove toast after delay
              setTimeout(() => {
                if (document.body.contains(toast)) {
                  document.body.removeChild(toast);
                }
              }, 3000);
            });
          }
        }
      });
      
      console.log("✅ Auth test buttons enhanced successfully");
    }, 1500);
  }
  
  // Load auth fix when document is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadAuthFix);
  } else {
    loadAuthFix();
  }
  
  // Also handle page navigation
  window.addEventListener('popstate', loadAuthFix);
  
  console.log("🔧 Auth Test Fix Loader initialized");
})();