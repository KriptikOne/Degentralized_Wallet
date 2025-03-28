/**
 * Enable test mode utility script
 * This script enables test mode to allow test credentials (PIN 4269) to work
 */

function enableTestMode() {
  console.log("🧪 ENABLING TEST MODE");
  
  // Remove the explicit test mode disabled flag
  localStorage.removeItem("doge_test_mode_disabled");
  
  // Set test mode flags
  localStorage.setItem("doge_test_mode", "true");
  
  // Check what type of authentication is needed
  const pinProtection = localStorage.getItem("doge_pin_protection_enabled") === "true";
  const passwordProtection = localStorage.getItem("doge_password_protection_enabled") === "true";
  
  // Set the appropriate test auth type
  if (pinProtection && passwordProtection) {
    localStorage.setItem("doge_test_auth_type", "two_factor");
    console.log("✅ Test mode enabled with two-factor authentication");
  } else if (pinProtection) {
    localStorage.setItem("doge_test_auth_type", "pin");
    console.log("✅ Test mode enabled with PIN authentication");
  } else {
    localStorage.setItem("doge_test_auth_type", "password");
    console.log("✅ Test mode enabled with password authentication");
  }
  
  // Ensure we have test credentials set
  const securitySettings = JSON.parse(localStorage.getItem("doge_security_settings") || "{}");
  
  if (Object.keys(securitySettings).length > 0) {
    // Keep existing security settings but ensure test credentials exist
    if (securitySettings.pinProtection) {
      securitySettings.pin = "4269";
    }
    if (securitySettings.passwordProtection) {
      securitySettings.password = "DOGECOIN";
    }
  } else {
    // Create default security settings with both protections
    securitySettings.passwordProtection = true;
    securitySettings.pinProtection = true;
    securitySettings.password = "DOGECOIN";
    securitySettings.pin = "4269";
    securitySettings.requireOnStartup = true;
    securitySettings.autoLock = true;
    securitySettings.inactivityTimeout = 15;
  }
  
  // Save updated security settings
  localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
  
  console.log("✅ Test mode fully enabled with credentials:");
  console.log("   - Password: DOGECOIN");
  console.log("   - PIN: 4269");
  
  return true;
}

// Make the function available in the global scope
window.enableTestMode = enableTestMode;

// Add a button to the DOM to allow users to enable test mode
function createEnableTestModeButton() {
  const existingButton = document.getElementById('enable-test-mode-button');
  if (existingButton) {
    return; // Button already exists
  }
  
  const button = document.createElement('button');
  button.id = 'enable-test-mode-button';
  button.textContent = 'ENABLE TEST MODE';
  button.style.position = 'fixed';
  button.style.bottom = '70px';
  button.style.right = '20px';
  button.style.zIndex = '9999';
  button.style.padding = '10px 15px';
  button.style.backgroundColor = '#4CAF50';
  button.style.color = 'white';
  button.style.border = 'none';
  button.style.borderRadius = '4px';
  button.style.fontWeight = 'bold';
  button.style.cursor = 'pointer';
  button.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.3)';
  
  button.addEventListener('click', () => {
    enableTestMode();
    alert('Test mode has been enabled. The application will reload in 3 seconds.');
    setTimeout(() => {
      window.location.reload();
    }, 3000);
  });
  
  document.body.appendChild(button);
}

// Create the enable test mode button when the page is loaded
if (document.readyState === 'complete') {
  createEnableTestModeButton();
} else {
  window.addEventListener('load', createEnableTestModeButton);
}

// Log that the script was loaded
console.log("🔄 Enable test mode script loaded");

// Check if test mode needs to be enabled automatically
const currentUrl = window.location.href;
if (currentUrl.includes('auth-test') || currentUrl.includes('enable-test-mode')) {
  console.log("🧪 Auto-enabling test mode due to URL parameter");
  enableTestMode();
}