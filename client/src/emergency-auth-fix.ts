/**
 * Emergency Authentication Fix for Critical Tab Switching Issue
 * This module provides a forceful fix for the two-factor authentication tab switching issue
 * by directly intercepting and preventing tab switches from PIN back to password.
 */

// Install the emergency tab switching interceptor
export function installEmergencyAuthFix() {
  console.log("🚨 Installing emergency authentication tab switching fix");
  
  // Track original tab value in localStorage to prevent overrides
  let originalTab = localStorage.getItem("doge_active_auth_tab");
  console.log("📝 Original tab value:", originalTab);
  
  // Critical flag to disable all tab switching after password verification
  const pinTabActive = localStorage.getItem("doge_password_verified") === "true" &&
    localStorage.getItem("doge_test_auth_type") === "two_factor";
  
  if (pinTabActive) {
    console.log("🔒 PIN tab should be active - applying emergency lock");
    localStorage.setItem("doge_active_auth_tab", "pin");
    localStorage.setItem("doge_force_pin_tab", "true");
    localStorage.setItem("doge_disable_tab_switching", "true");
  }
  
  // Create a more aggressive solution by intercepting setAttribute and localStorage
  const originalSetAttribute = Element.prototype.setAttribute;
  
  // Override setAttribute to prevent tab changes in the DOM
  Element.prototype.setAttribute = function(name: string, value: string) {
    // Block changes to data-state and aria-selected on tab elements when we should be in PIN tab
    if (pinTabActive && 
        (this.getAttribute("data-value") === "password" || this.getAttribute("value") === "password") && 
        (name === "data-state" || name === "aria-selected") && 
        value === "active") {
      console.log("🛑 Blocked tab switch to password tab via DOM attribute");
      // Force PIN tab active instead
      const pinTabTrigger = document.querySelector('[data-value="pin"], [value="pin"]');
      if (pinTabTrigger) {
        console.log("🎯 Force-activating PIN tab in DOM");
        originalSetAttribute.call(pinTabTrigger, "data-state", "active");
        originalSetAttribute.call(pinTabTrigger, "aria-selected", "true");
      }
      return;
    }
    
    // Allow all other attribute changes
    return originalSetAttribute.apply(this, [name, value]);
  };
  
  // Intercept localStorage setItem to prevent tab switching via storage
  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key: string, value: string) {
    // Block changes to doge_active_auth_tab when it's trying to switch back to password
    if (pinTabActive && key === "doge_active_auth_tab" && value === "password") {
      console.log("🛑 Blocked tab switch to password via localStorage");
      // Force PIN tab instead
      originalSetItem.call(this, "doge_active_auth_tab", "pin");
      return;
    }
    
    // Allow all other localStorage operations
    return originalSetItem.call(this, key, value);
  };
  
  // Install CSS override to ensure PIN tab content is visible
  installCSSOverrides();
  
  console.log("✅ Emergency authentication fix installed successfully");
  return true;
}

// Install CSS overrides to force PIN tab content visible
function installCSSOverrides() {
  try {
    // Create a style element
    const style = document.createElement('style');
    style.id = 'emergency-auth-fix-styles';
    
    // Add styles that force PIN tab content to be visible when needed
    style.textContent = `
      /* Critical fix for PIN tab visibility */
      [data-value="pin"], [value="pin"] {
        pointer-events: auto !important;
      }
      
      /* When password is verified, force PIN tab to be active and password tab inactive */
      body[data-pin-tab-active="true"] [data-value="password"],
      body[data-pin-tab-active="true"] [value="password"] {
        opacity: 0.5 !important;
        pointer-events: none !important;
      }
      
      body[data-pin-tab-active="true"] [data-value="pin"],
      body[data-pin-tab-active="true"] [value="pin"] {
        opacity: 1 !important;
        font-weight: bold !important;
      }
      
      /* Critical: Ensure PIN tab content is always visible when it should be */
      body[data-pin-tab-active="true"] [data-value="pin"] > *,
      body[data-pin-tab-active="true"] [value="pin"] > * {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
      }
    `;
    
    // Add the style element to the document head
    document.head.appendChild(style);
    
    // Set body attribute to trigger the CSS rules when needed
    if (localStorage.getItem("doge_password_verified") === "true" &&
        localStorage.getItem("doge_test_auth_type") === "two_factor") {
      document.body.setAttribute("data-pin-tab-active", "true");
    }
    
    console.log("🎨 CSS overrides installed for emergency auth fix");
    return true;
  } catch (error) {
    console.error("❌ Failed to install CSS overrides:", error);
    return false;
  }
}

// Apply the emergency fix specifically for the tab switching issue
export function applyEmergencyTabSwitchingFix(targetTab: string = "pin") {
  // Always run this immediately to prevent tab switching issues
  setTimeout(() => {
    // Allow forcing to pin tab directly or check verification state
    const forcePin = targetTab === "pin" || (
      localStorage.getItem("doge_password_verified") === "true" &&
      localStorage.getItem("doge_test_auth_type") === "two_factor"
    );
    
    if (forcePin) {
      console.log("🚨 EMERGENCY: Applying critical tab switching fix");
      
      // Apply all possible tab locking mechanisms
      localStorage.setItem("doge_active_auth_tab", "pin");
      localStorage.setItem("doge_force_pin_tab", "true");
      localStorage.setItem("doge_disable_tab_switching", "true");
      document.body.setAttribute("data-pin-tab-active", "true");
      
      // Direct DOM manipulation to force PIN tab active
      try {
        const passwordTabs = document.querySelectorAll('[data-value="password"], [value="password"]');
        const pinTabs = document.querySelectorAll('[data-value="pin"], [value="pin"]');
        
        // Deactivate password tabs
        passwordTabs.forEach(tab => {
          if (tab instanceof HTMLElement) {
            tab.setAttribute("data-state", "inactive");
            tab.setAttribute("aria-selected", "false");
            tab.style.pointerEvents = "none";
          }
        });
        
        // Activate PIN tabs
        pinTabs.forEach(tab => {
          if (tab instanceof HTMLElement) {
            tab.setAttribute("data-state", "active"); 
            tab.setAttribute("aria-selected", "true");
            tab.style.pointerEvents = "auto";
          }
        });
        
        console.log("🎯 Direct DOM manipulation applied to force PIN tab active");
      } catch (error) {
        console.error("❌ DOM manipulation failed:", error);
      }
      
      // Show PIN tab content and hide password tab content
      try {
        const passwordContent = document.querySelector('[role="tabpanel"][data-value="password"], [role="tabpanel"][value="password"]');
        const pinContent = document.querySelector('[role="tabpanel"][data-value="pin"], [role="tabpanel"][value="pin"]');
        
        if (passwordContent instanceof HTMLElement) {
          passwordContent.style.display = "none";
        }
        
        if (pinContent instanceof HTMLElement) {
          pinContent.style.display = "block";
          pinContent.style.visibility = "visible";
          pinContent.style.opacity = "1";
        }
        
        console.log("🎯 Tab content visibility forced: PIN visible, password hidden");
      } catch (error) {
        console.error("❌ Tab content manipulation failed:", error);
      }
    }
  }, 0);
  
  return true;
}

// Initialize the emergency fix on module load
installEmergencyAuthFix();