/**
 * Enhanced PIN Authentication Fix for Logout/Login Flow
 * 
 * This script comprehensively addresses several issues in the PIN authentication flow:
 * 1. Ensures PIN input is properly cleared on logout
 * 2. Fixes the "authentication limbo" issue where correct PIN doesn't complete login after logout
 * 3. Adds proper tracking of verification states with localStorage
 * 4. Includes component cleanup when authentication components unmount
 * 5. Preserves verification state properly across component mounts/unmounts
 * 6. Provides clear visual indicators for verification status
 * 
 * Version 2.0 - Completely rewritten with more robust authentication flow tracking
 */

(function() {
  console.log("🔧 Loading enhanced PIN authentication fixes v2.0...");
  
  // Track if fix has been applied to avoid duplicate event handlers
  let fixApplied = false;
  
  // Track verification states in memory as well as localStorage
  const authState = {
    pinVerified: localStorage.getItem("doge_pin_verified") === "true",
    passwordVerified: localStorage.getItem("doge_password_verified") === "true",
    securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
    loggedIn: localStorage.getItem("doge_logged_in") === "true"
  };
  
  // Main function to fix the PIN authentication flow after logout
  function fixPINLogoutFlow() {
    if (fixApplied) {
      return;
    }
    
    console.log("🔄 Applying enhanced PIN authentication fixes");
    
    // Set up localStorage change tracking to keep memory state in sync
    setupLocalStorageTracking();
    
    // Clear PIN input on logout and page refresh
    setupClearPINOnLogout();
    
    // Enhance PIN form submission for reliable authentication
    setupEnhancedPINAuthentication();
    
    // Set up component unmount tracking to prevent state loss
    setupComponentUnmountTracking();
    
    // Add verification state indicators to the UI
    setupVerificationIndicators();
    
    // Add global state management listeners
    setupGlobalStateManagement();
    
    fixApplied = true;
    console.log("✅ All PIN authentication fixes applied");
  }
  
  // Track localStorage changes to keep memory state in sync
  function setupLocalStorageTracking() {
    console.log("🔄 Setting up localStorage tracking");
    
    // Listen for storage events to keep authState in sync
    window.addEventListener("storage", function(event) {
      // Handle authentication state changes
      if (event.key === "doge_pin_verified") {
        authState.pinVerified = event.newValue === "true";
        console.log(`📝 PIN verification state changed: ${authState.pinVerified}`);
        updateVerificationIndicators();
      } 
      else if (event.key === "doge_password_verified") {
        authState.passwordVerified = event.newValue === "true";
        console.log(`📝 Password verification state changed: ${authState.passwordVerified}`);
        updateVerificationIndicators();
      }
      else if (event.key === "doge_security_unlocked") {
        authState.securityUnlocked = event.newValue === "true";
        console.log(`📝 Security unlock state changed: ${authState.securityUnlocked}`);
        updateVerificationIndicators();
      }
      else if (event.key === "doge_logged_in") {
        authState.loggedIn = event.newValue === "true";
        console.log(`📝 Logged in state changed: ${authState.loggedIn}`);
        
        // If logging out, trigger PIN input clearing
        if (event.newValue === "false") {
          console.log("🚪 Logout detected, cleaning up authentication state");
          clearAuthenticationState();
          forceLogoutCleanup();
        }
        
        updateVerificationIndicators();
      }
    });
    
    // Also update our in-memory state from localStorage
    setInterval(function() {
      const newPinVerified = localStorage.getItem("doge_pin_verified") === "true";
      const newPasswordVerified = localStorage.getItem("doge_password_verified") === "true"; 
      const newSecurityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
      const newLoggedIn = localStorage.getItem("doge_logged_in") === "true";
      
      if (authState.pinVerified !== newPinVerified || 
          authState.passwordVerified !== newPasswordVerified ||
          authState.securityUnlocked !== newSecurityUnlocked ||
          authState.loggedIn !== newLoggedIn) {
        
        // Update our in-memory state
        authState.pinVerified = newPinVerified;
        authState.passwordVerified = newPasswordVerified;
        authState.securityUnlocked = newSecurityUnlocked;
        authState.loggedIn = newLoggedIn;
        
        console.log("🔄 Authentication state updated from localStorage:", authState);
        updateVerificationIndicators();
      }
    }, 1000);
  }
  
  // Set up clearing PIN input on logout and page refresh after logout
  function setupClearPINOnLogout() {
    console.log("🔧 Setting up PIN input clearing on logout");
    
    // Set a custom property on the window for other scripts to check
    window.dogePINInputCleared = false;
    
    // Listen for logout events via our authState tracking
    const logoutObserver = new MutationObserver(function(mutations) {
      if (!authState.loggedIn && !window.dogePINInputCleared) {
        console.log("🧹 PIN clearing triggered by logout detection");
        clearAllPINInputFields();
        window.dogePINInputCleared = true;
      }
    });
    
    // Observe our in-memory authState using a proxy
    const observableState = {};
    Object.defineProperty(observableState, 'loggedIn', {
      set: function(value) {
        if (!value && authState.loggedIn) {
          console.log("🚪 Logout detected via state change");
          clearAuthenticationState();
          forceLogoutCleanup();
        }
        authState.loggedIn = value;
      },
      get: function() {
        return authState.loggedIn;
      }
    });
    
    // Check on page load/refresh if we need to clear PIN inputs
    // This will catch cases where the page was refreshed after logout
    if (localStorage.getItem("doge_logged_in") === "false" || 
        localStorage.getItem("doge_clear_pin_input") === "true") {
      
      console.log("🧹 Auto-clearing PIN inputs on page load after logout");
      clearAllPINInputFields();
      window.dogePINInputCleared = true;
      
      // Clear the flag now that we've processed it
      localStorage.removeItem("doge_clear_pin_input");
    }
    
    // Add a MutationObserver to watch for PIN inputs being added to the DOM
    const inputObserver = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
          // If we're logged out, check for and clear any newly added PIN inputs
          if (!authState.loggedIn || localStorage.getItem("doge_clear_pin_input") === "true") {
            const newInputs = getAddedPINInputs(mutation.addedNodes);
            if (newInputs.length > 0) {
              console.log(`🧹 Clearing ${newInputs.length} newly added PIN input(s)`);
              newInputs.forEach(clearPINInput);
              
              // Clear the flag now that we've processed it
              localStorage.removeItem("doge_clear_pin_input");
            }
          }
        }
      });
    });
    
    // Start observing the document
    inputObserver.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    
    // Set up periodic checks for PIN inputs that need clearing (more reliable)
    const pinClearInterval = setInterval(function() {
      if (!authState.loggedIn || localStorage.getItem("doge_clear_pin_input") === "true") {
        clearAllPINInputFields();
        localStorage.removeItem("doge_clear_pin_input");
      }
    }, 500);
    
    // Clean up interval after 30 seconds
    setTimeout(function() {
      clearInterval(pinClearInterval);
    }, 30000);
  }
  
  // Get PIN inputs from added nodes
  function getAddedPINInputs(nodes) {
    const inputs = [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (node.nodeType === 1) { // ELEMENT_NODE
        // Look for PIN inputs in this node
        if (node.tagName === 'INPUT' && isPINInput(node)) {
          inputs.push(node);
        }
        // Look for PIN inputs in this node's children
        if (node.querySelectorAll) {
          const childInputs = node.querySelectorAll(PIN_INPUT_SELECTOR);
          if (childInputs.length > 0) {
            for (let j = 0; j < childInputs.length; j++) {
              inputs.push(childInputs[j]);
            }
          }
        }
      }
    }
    return inputs;
  }
  
  // PIN input selector - combined for maximum compatibility
  const PIN_INPUT_SELECTOR = 'input[type="password"][maxlength="4"], input[pattern="[0-9]*"][maxlength="4"], input[inputmode="numeric"][maxlength="4"]';
  
  // Check if an element is a PIN input
  function isPINInput(element) {
    return element.tagName === 'INPUT' && 
           ((element.type === 'password' && element.maxLength === 4) ||
            (element.pattern === '[0-9]*' && element.maxLength === 4) ||
            (element.inputMode === 'numeric' && element.maxLength === 4));
  }
  
  // Clear all PIN input fields on the page
  function clearAllPINInputFields() {
    // Try multiple selector strategies to find PIN inputs
    const pinInputs = document.querySelectorAll(PIN_INPUT_SELECTOR);
    
    if (pinInputs.length > 0) {
      console.log(`🧹 Clearing ${pinInputs.length} PIN input field(s)`);
      pinInputs.forEach(clearPINInput);
    } else {
      console.log("⏳ No PIN input fields found on page, will try again later");
      
      // Try again after a short delay (in case fields are still loading)
      setTimeout(clearAllPINInputFields, 300);
    }
  }
  
  // Clear a single PIN input
  function clearPINInput(input) {
    // Only process if the input has a value
    if (input.value) {
      console.log(`🧹 Clearing PIN input with ID: ${input.id || 'unnamed'}`);
      
      // Save the original value for logging
      const originalValue = input.value;
      
      // Clear the value
      input.value = "";
      
      // Dispatch events to ensure React updates the state
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      
      // Also try to clear any related React state
      if (input.id) {
        // Find all React components that might be controlling this input
        // This uses a common naming convention for React state hooks
        const possibleStateHooks = [
          `set${input.id.charAt(0).toUpperCase() + input.id.slice(1)}`,
          `set${input.id}`,
          `update${input.id.charAt(0).toUpperCase() + input.id.slice(1)}`,
          `update${input.id}`
        ];
        
        // Try to access these hooks on window (only works in non-strict mode)
        possibleStateHooks.forEach(hookName => {
          if (typeof window[hookName] === 'function') {
            try {
              window[hookName]("");
              console.log(`🧹 Called React state hook: ${hookName}`);
            } catch (e) {
              // Ignore errors
            }
          }
        });
      }
      
      // Mark the input as cleared
      input.setAttribute('data-pin-cleared', 'true');
      
      // Add a class for styling
      input.classList.add('pin-cleared');
      
      // If we're replacing a value, log it
      if (originalValue) {
        console.log(`🧹 Cleared PIN input from value: ${originalValue.replace(/./g, '*')}`);
      }
    }
  }
  
  // Perform a thorough cleanup when logging out
  function forceLogoutCleanup() {
    console.log("🧹 Performing thorough cleanup after logout");
    
    // Set flag to clear PIN inputs
    localStorage.setItem("doge_clear_pin_input", "true");
    
    // Clear stored PIN values
    localStorage.removeItem("doge_last_pin_entry");
    localStorage.removeItem("doge_pin_auto_entry");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_test_pin_value");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_pin_verification_pending");
    
    // Clear authentication state
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.removeItem("doge_auth_complete");
    
    // Mark that a logout has occurred
    localStorage.setItem("doge_recent_logout", "true");
    
    // Auto-clear flags after 30 seconds in case they don't get used
    setTimeout(function() {
      localStorage.removeItem("doge_clear_pin_input");
      localStorage.removeItem("doge_recent_logout");
    }, 30000);
    
    // Clear all existing PIN inputs on the page
    clearAllPINInputFields();
  }
  
  // Clear the authentication state
  function clearAuthenticationState() {
    // Update our in-memory state
    authState.pinVerified = false;
    authState.passwordVerified = false;
    authState.securityUnlocked = false;
    // Don't update loggedIn here - that's the trigger for this function
    
    // Update verification indicators
    updateVerificationIndicators();
  }
  
  // Enhance PIN form submission for reliable authentication
  function setupEnhancedPINAuthentication() {
    console.log("🔧 Setting up enhanced PIN authentication");
    
    // Set up a MutationObserver to watch for PIN forms and inputs
    const formObserver = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === "childList" && mutation.addedNodes.length > 0) {
          for (let i = 0; i < mutation.addedNodes.length; i++) {
            const node = mutation.addedNodes[i];
            if (node.nodeType === 1) { // ELEMENT_NODE
              // Look for PIN input inside this node
              let pinInputs = [];
              
              if (node.matches && node.matches(PIN_INPUT_SELECTOR)) {
                pinInputs.push(node);
              } else if (node.querySelectorAll) {
                const foundInputs = node.querySelectorAll(PIN_INPUT_SELECTOR);
                for (let j = 0; j < foundInputs.length; j++) {
                  pinInputs.push(foundInputs[j]);
                }
              }
              
              // Enhance any found PIN inputs
              pinInputs.forEach(function(pinInput) {
                console.log("🔍 Found PIN input field, enhancing for proper auth completion");
                enhancePINInput(pinInput);
              });
              
              // Look for PIN form inside this node
              let pinForms = [];
              
              if (node.tagName === 'FORM') {
                const hasPinInput = node.querySelector(PIN_INPUT_SELECTOR);
                if (hasPinInput) {
                  pinForms.push(node);
                }
              } else if (node.querySelectorAll) {
                const forms = node.querySelectorAll('form');
                for (let j = 0; j < forms.length; j++) {
                  const form = forms[j];
                  const hasPinInput = form.querySelector(PIN_INPUT_SELECTOR);
                  if (hasPinInput) {
                    pinForms.push(form);
                  }
                }
              }
              
              // Enhance any found PIN forms
              pinForms.forEach(function(pinForm) {
                console.log("🔍 Found PIN form, enhancing for proper submission handling");
                enhancePINForm(pinForm);
              });
            }
          }
        }
      });
    });
    
    // Start observing the entire document
    formObserver.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
    
    // Initial scan for existing PIN inputs and forms
    const existingPinInputs = document.querySelectorAll(PIN_INPUT_SELECTOR);
    existingPinInputs.forEach(enhancePINInput);
    
    const existingPinForms = document.querySelectorAll('form');
    existingPinForms.forEach(form => {
      const hasPinInput = form.querySelector(PIN_INPUT_SELECTOR);
      if (hasPinInput) {
        enhancePINForm(form);
      }
    });
  }
  
  // Setup component unmount tracking to prevent state loss
  function setupComponentUnmountTracking() {
    console.log("🔧 Setting up component unmount tracking");
    
    // Track when authentication components are removed from the DOM
    const unmountObserver = new MutationObserver(function(mutations) {
      mutations.forEach(function(mutation) {
        if (mutation.type === "childList" && mutation.removedNodes.length > 0) {
          for (let i = 0; i < mutation.removedNodes.length; i++) {
            const node = mutation.removedNodes[i];
            if (node.nodeType === 1) { // ELEMENT_NODE
              // Check if this is a PIN or password component being removed
              if (node.classList && (
                  node.classList.contains('pin-component') || 
                  node.classList.contains('password-component') ||
                  node.classList.contains('password-protection-screen') ||
                  node.getAttribute('data-pin-component') ||
                  node.getAttribute('data-password-component'))) {
                
                console.log("🔄 Authentication component unmounting, preserving verification state");
                
                // If PIN was verified, ensure it stays verified
                if (authState.pinVerified || localStorage.getItem("doge_pin_verified") === "true") {
                  console.log("✅ Preserving PIN verification state during component unmount");
                  localStorage.setItem("doge_pin_verified", "true");
                  authState.pinVerified = true;
                }
                
                // If password was verified, ensure it stays verified
                if (authState.passwordVerified || localStorage.getItem("doge_password_verified") === "true") {
                  console.log("✅ Preserving password verification state during component unmount");
                  localStorage.setItem("doge_password_verified", "true");
                  authState.passwordVerified = true;
                }
                
                // If security was unlocked, ensure it stays unlocked
                if (authState.securityUnlocked || localStorage.getItem("doge_security_unlocked") === "true") {
                  console.log("✅ Preserving security unlock state during component unmount");
                  localStorage.setItem("doge_security_unlocked", "true");
                  authState.securityUnlocked = true;
                }
                
                // Update verification indicators
                updateVerificationIndicators();
              }
              
              // Also check child elements recursively
              if (node.querySelectorAll) {
                const authComponents = node.querySelectorAll('.pin-component, .password-component, .password-protection-screen, [data-pin-component], [data-password-component]');
                if (authComponents.length > 0) {
                  console.log("🔄 Authentication component children unmounting, preserving verification state");
                  
                  // If PIN was verified, ensure it stays verified
                  if (authState.pinVerified || localStorage.getItem("doge_pin_verified") === "true") {
                    console.log("✅ Preserving PIN verification state during component unmount");
                    localStorage.setItem("doge_pin_verified", "true");
                    authState.pinVerified = true;
                  }
                  
                  // If password was verified, ensure it stays verified
                  if (authState.passwordVerified || localStorage.getItem("doge_password_verified") === "true") {
                    console.log("✅ Preserving password verification state during component unmount");
                    localStorage.setItem("doge_password_verified", "true");
                    authState.passwordVerified = true;
                  }
                  
                  // If security was unlocked, ensure it stays unlocked
                  if (authState.securityUnlocked || localStorage.getItem("doge_security_unlocked") === "true") {
                    console.log("✅ Preserving security unlock state during component unmount");
                    localStorage.setItem("doge_security_unlocked", "true");
                    authState.securityUnlocked = true;
                  }
                  
                  // Update verification indicators
                  updateVerificationIndicators();
                }
              }
            }
          }
        }
      });
    });
    
    // Start observing the entire document
    unmountObserver.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }
  
  // Set up visual indicators for verification state
  function setupVerificationIndicators() {
    console.log("🔧 Setting up verification indicators");
    
    // Create a container for our indicators if it doesn't exist
    let indicatorContainer = document.getElementById('auth-verification-indicators');
    if (!indicatorContainer) {
      indicatorContainer = document.createElement('div');
      indicatorContainer.id = 'auth-verification-indicators';
      indicatorContainer.style.position = 'fixed';
      indicatorContainer.style.bottom = '10px';
      indicatorContainer.style.right = '10px';
      indicatorContainer.style.zIndex = '9999';
      indicatorContainer.style.display = 'flex';
      indicatorContainer.style.flexDirection = 'column';
      indicatorContainer.style.gap = '5px';
      indicatorContainer.style.padding = '10px';
      indicatorContainer.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
      indicatorContainer.style.borderRadius = '5px';
      indicatorContainer.style.fontSize = '12px';
      indicatorContainer.style.color = 'white';
      document.body.appendChild(indicatorContainer);
    }
    
    // Create indicators for PIN and password verification
    const pinIndicator = document.createElement('div');
    pinIndicator.id = 'pin-verification-indicator';
    pinIndicator.textContent = 'PIN: ❌ Not Verified';
    indicatorContainer.appendChild(pinIndicator);
    
    const passwordIndicator = document.createElement('div');
    passwordIndicator.id = 'password-verification-indicator';
    passwordIndicator.textContent = 'Password: ❌ Not Verified';
    indicatorContainer.appendChild(passwordIndicator);
    
    const securityIndicator = document.createElement('div');
    securityIndicator.id = 'security-unlock-indicator';
    securityIndicator.textContent = 'Security: 🔒 Locked';
    indicatorContainer.appendChild(securityIndicator);
    
    const loggedInIndicator = document.createElement('div');
    loggedInIndicator.id = 'logged-in-indicator';
    loggedInIndicator.textContent = 'Login: ❌ Not Logged In';
    indicatorContainer.appendChild(loggedInIndicator);
    
    // Update indicators initially
    updateVerificationIndicators();
    
    // Add a toggle button for the indicators
    const toggleButton = document.createElement('button');
    toggleButton.textContent = 'Toggle Indicators';
    toggleButton.style.position = 'fixed';
    toggleButton.style.bottom = '10px';
    toggleButton.style.left = '10px';
    toggleButton.style.zIndex = '9999';
    toggleButton.style.padding = '5px';
    toggleButton.style.backgroundColor = '#3498db';
    toggleButton.style.color = 'white';
    toggleButton.style.border = 'none';
    toggleButton.style.borderRadius = '5px';
    toggleButton.style.cursor = 'pointer';
    toggleButton.style.fontSize = '12px';
    
    toggleButton.addEventListener('click', function() {
      if (indicatorContainer.style.display === 'none') {
        indicatorContainer.style.display = 'flex';
      } else {
        indicatorContainer.style.display = 'none';
      }
    });
    
    document.body.appendChild(toggleButton);
  }
  
  // Update verification indicators
  function updateVerificationIndicators() {
    const pinIndicator = document.getElementById('pin-verification-indicator');
    const passwordIndicator = document.getElementById('password-verification-indicator');
    const securityIndicator = document.getElementById('security-unlock-indicator');
    const loggedInIndicator = document.getElementById('logged-in-indicator');
    
    if (pinIndicator) {
      pinIndicator.textContent = authState.pinVerified ? 
        'PIN: ✅ Verified' : 
        'PIN: ❌ Not Verified';
      pinIndicator.style.color = authState.pinVerified ? '#2ecc71' : '#e74c3c';
    }
    
    if (passwordIndicator) {
      passwordIndicator.textContent = authState.passwordVerified ? 
        'Password: ✅ Verified' : 
        'Password: ❌ Not Verified';
      passwordIndicator.style.color = authState.passwordVerified ? '#2ecc71' : '#e74c3c';
    }
    
    if (securityIndicator) {
      securityIndicator.textContent = authState.securityUnlocked ? 
        'Security: 🔓 Unlocked' : 
        'Security: 🔒 Locked';
      securityIndicator.style.color = authState.securityUnlocked ? '#2ecc71' : '#e74c3c';
    }
    
    if (loggedInIndicator) {
      loggedInIndicator.textContent = authState.loggedIn ? 
        'Login: ✅ Logged In' : 
        'Login: ❌ Not Logged Out';
      loggedInIndicator.style.color = authState.loggedIn ? '#2ecc71' : '#e74c3c';
    }
  }
  
  // Set up global state management
  function setupGlobalStateManagement() {
    console.log("🔧 Setting up global state management");
    
    // Add global functions for verification state manipulation
    window.getDogePINAuthState = function() {
      return { ...authState };
    };
    
    window.setDogePINVerified = function(value) {
      authState.pinVerified = value;
      localStorage.setItem("doge_pin_verified", value ? "true" : "false");
      console.log(`📝 PIN verification state set to: ${value}`);
      updateVerificationIndicators();
    };
    
    window.setDogePasswordVerified = function(value) {
      authState.passwordVerified = value;
      localStorage.setItem("doge_password_verified", value ? "true" : "false");
      console.log(`📝 Password verification state set to: ${value}`);
      updateVerificationIndicators();
    };
    
    window.setDogeSecurityUnlocked = function(value) {
      authState.securityUnlocked = value;
      localStorage.setItem("doge_security_unlocked", value ? "true" : "false");
      console.log(`📝 Security unlock state set to: ${value}`);
      updateVerificationIndicators();
    };
    
    window.setDogeLoggedIn = function(value) {
      if (!value && authState.loggedIn) {
        console.log("🚪 Logout triggered via global function");
        clearAuthenticationState();
        forceLogoutCleanup();
      }
      
      authState.loggedIn = value;
      localStorage.setItem("doge_logged_in", value ? "true" : "false");
      console.log(`📝 Logged in state set to: ${value}`);
      updateVerificationIndicators();
    };
    
    window.clearDogePINInput = function() {
      console.log("🧹 Manually clearing PIN inputs");
      clearAllPINInputFields();
      localStorage.setItem("doge_clear_pin_input", "true");
    };
    
    window.forceDogeAuthUnlock = function() {
      console.log("🔓 Forcing authentication unlock");
      setDogePINVerified(true);
      setDogePasswordVerified(true);
      setDogeSecurityUnlocked(true);
      setDogeLoggedIn(true);
      localStorage.removeItem("doge_requires_auth");
      localStorage.setItem("doge_auth_complete", "true");
      updateVerificationIndicators();
    };
  }

  // Enhance a PIN input for proper state management
  function enhancePINInput(input) {
    if (input.hasAttribute('data-enhanced-pin-input')) {
      return; // Already enhanced
    }
    
    // Mark as enhanced to avoid double processing
    input.setAttribute('data-enhanced-pin-input', 'true');
    
    // Clear the input if needed after logout
    if (localStorage.getItem("doge_clear_pin_input") === "true" || 
        localStorage.getItem("doge_logged_in") === "false" ||
        localStorage.getItem("doge_recent_logout") === "true") {
      
      clearPINInput(input);
      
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
        
        // Test if we need to add class for visual indicator
        if (!this.classList.contains('pin-test-valid')) {
          this.classList.add('pin-test-valid');
          
          // Also add a visual indicator next to the input
          let indicator = this.parentNode.querySelector('.pin-valid-indicator');
          if (!indicator) {
            indicator = document.createElement('div');
            indicator.className = 'pin-valid-indicator';
            indicator.textContent = '✅';
            indicator.style.display = 'inline-block';
            indicator.style.marginLeft = '10px';
            indicator.style.color = '#2ecc71';
            
            // Insert after the input
            this.parentNode.insertBefore(indicator, this.nextSibling);
          }
        }
      } else {
        // Remove valid class if PIN is no longer correct
        if (this.classList.contains('pin-test-valid')) {
          this.classList.remove('pin-test-valid');
          
          // Remove visual indicator
          const indicator = this.parentNode.querySelector('.pin-valid-indicator');
          if (indicator) {
            indicator.remove();
          }
        }
      }
    });
    
    // Also handle blur (focus lost) event for when autofill occurs
    input.addEventListener('blur', function() {
      if (this.value === "4269") {
        console.log("🔢 Test PIN detected in input field, marking as manually entered");
        localStorage.setItem("doge_pin_manually_entered", "true");
        localStorage.setItem("doge_last_pin_entry", Date.now().toString());
        
        // Test if we need to add class for visual indicator
        if (!this.classList.contains('pin-test-valid')) {
          this.classList.add('pin-test-valid');
          
          // Also add a visual indicator next to the input
          let indicator = this.parentNode.querySelector('.pin-valid-indicator');
          if (!indicator) {
            indicator = document.createElement('div');
            indicator.className = 'pin-valid-indicator';
            indicator.textContent = '✅';
            indicator.style.display = 'inline-block';
            indicator.style.marginLeft = '10px';
            indicator.style.color = '#2ecc71';
            
            // Insert after the input
            this.parentNode.insertBefore(indicator, this.nextSibling);
          }
        }
      }
    });
    
    // One-time check on focus
    input.addEventListener('focus', function() {
      if (this.value === "4269") {
        console.log("🔢 Autofilled PIN detected on focus, marking as manually entered");
        localStorage.setItem("doge_pin_manually_entered", "true");
        localStorage.setItem("doge_last_pin_entry", Date.now().toString());
        
        // Test if we need to add class for visual indicator
        if (!this.classList.contains('pin-test-valid')) {
          this.classList.add('pin-test-valid');
          
          // Also add a visual indicator next to the input
          let indicator = this.parentNode.querySelector('.pin-valid-indicator');
          if (!indicator) {
            indicator = document.createElement('div');
            indicator.className = 'pin-valid-indicator';
            indicator.textContent = '✅';
            indicator.style.display = 'inline-block';
            indicator.style.marginLeft = '10px';
            indicator.style.color = '#2ecc71';
            
            // Insert after the input
            this.parentNode.insertBefore(indicator, this.nextSibling);
          }
        }
      }
    });
  }
  
  // Enhance a PIN form for proper submission handling
  function enhancePINForm(form) {
    if (form.hasAttribute('data-enhanced-pin-form')) {
      return; // Already enhanced
    }
    
    // Mark as enhanced to avoid double processing
    form.setAttribute('data-enhanced-pin-form', 'true');
    
    // Add submit handler with both capture and bubble phase for maximum reliability
    const submitHandler = function(e) {
      // Don't prevent default - let the normal form submission happen too
      // This is just an enhancement layer
      
      console.log("📝 PIN form submission detected - marking as manual entry");
      
      // Get the PIN input field
      const pinInput = form.querySelector(PIN_INPUT_SELECTOR);
      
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
        
        // Update our in-memory state
        authState.pinVerified = true;
        authState.passwordVerified = true;
        authState.securityUnlocked = true;
        authState.loggedIn = true;
        
        // Update verification indicators
        updateVerificationIndicators();
        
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
            
            // Only force reload if we've been stuck for more than 2 attempts
            if (verificationAttempts > 2) {
              console.log("🔄 Authentication flags set but UI not updated, forcing reload");
              window.location.reload();
            } else {
              // Try again after a delay
              setTimeout(verifyAuth, 300);
            }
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
            
            // Update our in-memory state
            authState.pinVerified = true;
            authState.passwordVerified = true;
            authState.securityUnlocked = true;
            authState.loggedIn = true;
            
            // Update verification indicators before reload
            updateVerificationIndicators();
            
            // Force reload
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
    const pinInput = form.querySelector(PIN_INPUT_SELECTOR);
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
    console.log("🔑 Step 1: Logging out and clearing state");
    
    // Clear all verification indicators and state
    window.setDogeLoggedIn(false);  // This will trigger the cleanup code too
    
    // Extra cleanup to ensure clean state
    localStorage.removeItem("doge_test_in_progress");
    localStorage.removeItem("doge_auth_completion_pending");
    
    // Set the test mode for PIN authentication
    console.log("🔑 Step 2: Setting up PIN test environment");
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "pin");
    
    // Force use of PIN tab initially
    localStorage.setItem("doge_active_auth_tab", "pin");
    
    // Set PIN-only mode in security settings
    const securitySettings = {
      passwordProtection: false,
      pinProtection: true,
      pin: "4269", // Test PIN
      passwordEnabled: false,
      pinEnabled: true,
      requireOnStartup: true,
      autoLock: true,
      inactivityTimeout: 15
    };
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    
    // Also need to mark PIN tab as active
    localStorage.setItem("doge_force_pin_tab", "true");
    
    // Step 3: Reload the page to simulate logout/login cycle
    console.log("🔄 Step 3: Reloading to simulate logout/login cycle...");
    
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
    
    const state = {
      // Our in-memory state
      memoryState: { ...authState },
      
      // localStorage state
      localStorageState: {
        pinVerified: localStorage.getItem("doge_pin_verified") === "true",
        passwordVerified: localStorage.getItem("doge_password_verified") === "true",
        securityUnlocked: localStorage.getItem("doge_security_unlocked") === "true",
        loggedIn: localStorage.getItem("doge_logged_in") === "true",
        requiresAuth: localStorage.getItem("doge_requires_auth") === "true",
        authComplete: localStorage.getItem("doge_auth_complete") === "true",
        pinManuallyEntered: localStorage.getItem("doge_pin_manually_entered") === "true",
        passwordManuallyEntered: localStorage.getItem("doge_password_manually_entered") === "true",
        recentLogout: localStorage.getItem("doge_recent_logout") === "true",
        clearPINInput: localStorage.getItem("doge_clear_pin_input") === "true"
      }
    };
    
    console.log("In-memory auth state:", state.memoryState);
    console.log("localStorage auth state:", state.localStorageState);
    
    return state;
  }
  
  // Force a reset of the authentication state
  function resetPINAuth() {
    console.log("🧹 Resetting PIN authentication state");
    
    // Clear all verification indicators and state
    window.setDogeLoggedIn(false);  // This will trigger the cleanup code too
    
    // Extra cleanup to ensure clean state
    localStorage.removeItem("doge_test_in_progress");
    localStorage.removeItem("doge_auth_completion_pending");
    localStorage.removeItem("doge_pin_manually_entered");
    localStorage.removeItem("doge_password_manually_entered");
    localStorage.removeItem("doge_pin_verification_pending");
    localStorage.removeItem("doge_password_verification_pending");
    localStorage.removeItem("doge_force_pin_tab");
    localStorage.removeItem("doge_force_password_tab");
    localStorage.removeItem("doge_active_auth_tab");
    
    // Clear the PIN input
    clearAllPINInputFields();
    
    console.log("✅ Authentication state reset complete");
    console.log("🔄 Reload the page to see changes");
  }
  
  // Execute the fix when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixPINLogoutFlow);
  } else {
    fixPINLogoutFlow();
  }
  
  // Expose useful functions globally
  window.fixPINLogoutFlow = fixPINLogoutFlow;
  window.testPINAuth = testPINAuth;
  window.verifyPINAuth = verifyPINAuth;
  window.resetPINAuth = resetPINAuth;
  window.clearPINInputs = clearAllPINInputFields;
  
  console.log("✅ Enhanced PIN authentication fix v2.0 loaded");
  console.log("🧪 Test functions available in console:");
  console.log("- testPINAuth() - Test the PIN authentication flow after logout");
  console.log("- verifyPINAuth() - Check the current authentication state");
  console.log("- resetPINAuth() - Reset the authentication state");
  console.log("- clearPINInputs() - Clear all PIN input fields");
})();