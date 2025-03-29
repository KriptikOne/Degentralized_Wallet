/**
 * Complete reset of authentication state and test mode
 * This utility completely resets the app to a clean state
 */

function resetAuthState() {
  console.log("⚠️ RESETTING ALL AUTH STATE");
  
  // Clear all test mode flags
  localStorage.removeItem("doge_test_mode");
  localStorage.removeItem("doge_test_auth_type");
  
  // Explicitly disable test mode
  localStorage.setItem("doge_test_mode_disabled", "true");
  
  // Clear verification state
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_logged_in");
  
  // Reset inactivity timer and related flags
  localStorage.removeItem("doge_last_activity");
  
  console.log("✅ Auth state reset complete, test mode disabled");
  
  return true;
}

// Make the function available in the global scope
window.resetAuthState = resetAuthState;

// Add a button to the DOM to allow users to reset auth state
function createResetButton() {
  const existingButton = document.getElementById('auth-reset-button');
  if (existingButton) {
    return; // Button already exists
  }
  
  const button = document.createElement('button');
  button.id = 'auth-reset-button';
  button.textContent = 'RESET AUTH STATE';
  button.style.position = 'fixed';
  button.style.bottom = '20px';
  button.style.right = '20px';
  button.style.zIndex = '9999';
  button.style.padding = '10px 15px';
  button.style.backgroundColor = '#FF4141';
  button.style.color = 'white';
  button.style.border = 'none';
  button.style.borderRadius = '4px';
  button.style.fontWeight = 'bold';
  button.style.cursor = 'pointer';
  button.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.3)';
  
  button.addEventListener('click', () => {
    resetAuthState();
    alert('Auth state has been reset. The application will reload in 3 seconds.');
    setTimeout(() => {
      window.location.reload();
    }, 3000);
  });
  
  document.body.appendChild(button);
}

// Log that the script was loaded
console.log("🔄 Reset auth state script loaded");

// Create the reset button if needed (fallback if React component doesn't load)
if (document.readyState === 'complete') {
  // createResetButton(); // Commented out - using React component instead
} else {
  window.addEventListener('load', () => {
    // createResetButton(); // Commented out - using React component instead
  });
}window.superOverride()
