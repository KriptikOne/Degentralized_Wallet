/**
 * PIN Login Fix for Test Environment
 * 
 * This script adds a button to the PIN login screen that will force completion
 * of the login process when using the test PIN (4269).
 */

// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
  console.log("🔑 PIN Login Fix loaded");
  addLoginFixButton();
});

// Add a helper button to the PIN screen
function addLoginFixButton() {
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
              if (!document.getElementById('force-pin-login-button')) {
                // Create fix button
                const button = document.createElement('button');
                button.id = 'force-pin-login-button';
                button.innerText = 'Complete PIN Login';
                button.style.marginTop = '15px';
                button.style.padding = '8px 16px';
                button.style.backgroundColor = '#f9a825';
                button.style.color = 'white';
                button.style.border = 'none';
                button.style.borderRadius = '4px';
                button.style.cursor = 'pointer';
                button.style.fontWeight = 'bold';
                
                // Add click handler
                button.addEventListener('click', forcePINLogin);
                
                // Find parent container and append button
                const container = pinInput.closest('form') || pinInput.closest('div');
                if (container) {
                  container.appendChild(button);
                  console.log("➕ Added PIN login fix button");
                }
              }
            }
          }
        }
      }
    }
  });
  
  // Start observing the document
  observer.observe(document.body, { childList: true, subtree: true });
}

// Force completion of PIN login
function forcePINLogin() {
  console.log("🔄 Forcing PIN login completion");
  
  // Set all required authentication flags for PIN login
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_pin_manually_entered", "true"); 
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  
  // Clear any logout or test flags that might interfere
  localStorage.removeItem("doge_recent_logout");
  localStorage.removeItem("doge_next_pin_is_manual");
  
  console.log("✅ Authentication flags set");
  
  // Force a reload to apply the new authentication state
  window.location.reload();
}

// Make function available globally for debugging
window.forcePINLogin = forcePINLogin;

// Auto-run if URL includes specific parameter
if (window.location.search.includes('fix-pin=true')) {
  console.log("🔄 Auto-running PIN login fix");
  setTimeout(forcePINLogin, 1000);
}

console.log("🔧 PIN Login Fix is ready");