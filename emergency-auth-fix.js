// Emergency Authentication Fix Script
// This script provides emergency functions to fix stuck authentication states

console.log("🚨 Loading Emergency Authentication Fix Tools...");

// Force all authentication states to be verified
function forceAuthentication() {
  console.log("🔐 FORCING COMPLETE AUTHENTICATION STATE");
  
  // Clear any problematic flags
  localStorage.removeItem("doge_is_transitioning");
  localStorage.removeItem("doge_requires_auth");
  localStorage.removeItem("doge_test_in_progress");
  
  // Set all verification flags
  localStorage.setItem("doge_password_verified", "true");
  localStorage.setItem("doge_pin_verified", "true");
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  localStorage.setItem("doge_auth_completion_timestamp", Date.now().toString());
  
  console.log("✅ Authentication flags set, redirecting to home");
  window.location.href = "/";
}

// Reset authentication state completely
function resetAuthentication() {
  console.log("🧹 RESETTING AUTHENTICATION STATE");
  
  // Clear all auth flags
  localStorage.removeItem("doge_password_verified");
  localStorage.removeItem("doge_pin_verified");
  localStorage.removeItem("doge_security_unlocked");
  localStorage.removeItem("doge_logged_in");
  localStorage.removeItem("doge_requires_auth");
  localStorage.removeItem("doge_is_transitioning");
  localStorage.removeItem("doge_test_in_progress");
  localStorage.removeItem("doge_test_auth_type");
  localStorage.removeItem("doge_auth_completion_timestamp");
  
  console.log("✅ Authentication reset complete, refreshing page");
  window.location.reload();
}

// Bypass the normal authentication and forcibly redirect to home
function emergencyBypass() {
  console.log("🚀 EMERGENCY BYPASS ACTIVATED");
  
  // Set minimal required flags
  localStorage.setItem("doge_security_unlocked", "true");
  localStorage.setItem("doge_logged_in", "true");
  
  // Force navigation to home
  window.location.href = "/";
}

// Log current authentication state
function logAuthState() {
  const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
  const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
  const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
  const loggedIn = localStorage.getItem("doge_logged_in") === "true";
  const requiresAuth = localStorage.getItem("doge_requires_auth") === "true";
  const isTransitioning = localStorage.getItem("doge_is_transitioning") === "true";
  const testMode = localStorage.getItem("doge_test_mode") === "true";
  const testInProgress = localStorage.getItem("doge_test_in_progress") === "true";
  const testAuthType = localStorage.getItem("doge_test_auth_type");
  
  console.log("📊 CURRENT AUTHENTICATION STATE:");
  console.log(`- Password verified: ${passwordVerified}`);
  console.log(`- PIN verified: ${pinVerified}`);
  console.log(`- Security unlocked: ${securityUnlocked}`);
  console.log(`- Logged in: ${loggedIn}`);
  console.log(`- Requires auth: ${requiresAuth}`);
  console.log(`- Is transitioning: ${isTransitioning}`);
  console.log(`- Test mode: ${testMode}`);
  console.log(`- Test in progress: ${testInProgress}`);
  console.log(`- Test auth type: ${testAuthType}`);
}

// Setup two-factor test for verification
function setupTestMode() {
  console.log("🧪 SETTING UP TWO-FACTOR TEST MODE");
  
  // Reset current auth state
  resetAuthentication();
  
  // Set up test mode
  localStorage.setItem("doge_test_mode", "true");
  localStorage.setItem("doge_test_auth_type", "two_factor");
  localStorage.setItem("doge_requires_auth", "true");
  
  console.log("✅ Test mode enabled, refreshing page");
  window.location.reload();
}

// Make the functions available globally
window.forceAuthentication = forceAuthentication;
window.resetAuthentication = resetAuthentication;
window.emergencyBypass = emergencyBypass;
window.logAuthState = logAuthState;
window.setupTestMode = setupTestMode;

console.log("🛠️ Emergency Authentication Fix Tools Loaded");
console.log("Available functions:");
console.log("- forceAuthentication() - Force complete authentication and redirect home");
console.log("- resetAuthentication() - Reset all authentication state and refresh");
console.log("- emergencyBypass() - Emergency bypass auth and go to home");
console.log("- logAuthState() - Log current authentication state");
console.log("- setupTestMode() - Set up two-factor test mode");