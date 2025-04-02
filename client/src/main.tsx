import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setupTwoFactorTest, logStorageState, forceVerify } from "./setup-2fa-test";
import { fix2FA, resetTwoFactorTest, restoreSecuritySettings } from "./fix-2fa-auth";
import { forceUnlock } from "./setup-auth-bypass";
import { initAuthFixes } from "./auth-auto-fix";
import { initPINReset } from "./fix-pin-reset";

// Create interfaces for our fix functions
interface PinAfterLogoutFix {
  clearInputField: () => void;
  resetAuthState: () => void;
  fixLoginState: () => void;
  forceUnlock: () => void;
}

// Load PIN after logout fix (needs to be loaded unconditionally)
import "./fix-pin-after-logout";

// Define a global variable for our PIN fix
let pinAfterLogoutFix: PinAfterLogoutFix | null = null;

// Make key functions available globally
if (typeof window !== 'undefined') {
  // Functions from setup-2fa-test.ts
  (window as any).setupTwoFactorTest = setupTwoFactorTest;
  (window as any).logStorageState = logStorageState;
  (window as any).forceVerify = forceVerify;
  
  // Functions from fix-2fa-auth.ts
  (window as any).fix2FA = fix2FA;
  (window as any).resetTwoFactorTest = resetTwoFactorTest;
  (window as any).restoreSecuritySettings = restoreSecuritySettings;
  
  // Functions from setup-auth-bypass.ts
  (window as any).forceUnlock = forceUnlock;
  
  // Functions from fix-pin-reset.js
  (window as any).resetPINAfterLogout = initPINReset;
  (window as any).forcePINReset = (window as any).forcePINReset;
  
  // Create robust PIN after logout fix functions and add to the global scope
  (window as any).fixPinAfterLogout = function() {
    console.log("🔧 Applying emergency PIN after logout fix");
    // Force PIN verification to be true
    localStorage.setItem('doge_pin_verified', 'true');
    // Force PIN manually entered to be true
    localStorage.setItem('doge_pin_manually_entered', 'true');
    // Force security unlocked to be true
    localStorage.setItem('doge_security_unlocked', 'true');
    // Force logged in to be true (this is the critical one)
    localStorage.setItem('doge_logged_in', 'true');
    // Clear any requires_auth flag
    localStorage.removeItem('doge_requires_auth');
    console.log("✅ PIN auth state fixed - reloading page to apply changes");
    // Reload the page after a short delay to apply the fixes
    setTimeout(() => {
      window.location.reload();
    }, 500);
  };
  
  (window as any).resetPinAfterLogoutFix = function() {
    console.log("🔄 Resetting PIN fix state");
    // Clear all verification flags
    localStorage.removeItem('doge_pin_verified');
    localStorage.removeItem('doge_password_verified');
    localStorage.removeItem('doge_security_unlocked');
    localStorage.removeItem('doge_logged_in');
    localStorage.removeItem('doge_pin_manually_entered');
    localStorage.removeItem('doge_password_manually_entered');
    console.log("✅ PIN fix state reset - reload to test again");
  };
  
  // Initialize authentication auto fixes
  initAuthFixes();
  
  // Initialize PIN reset fix
  initPINReset();
  
  // Log available test functions to console
  console.log("🧪 Test functions available in console:");
  console.log("- window.setupTwoFactorTest() - Set up two-factor authentication test");
  console.log("- window.logStorageState() - Show current authentication state");
  console.log("- window.forceVerify(type) - Force verify one or both factors (type can be 'password', 'pin', or 'both')");
  console.log("- window.fix2FA() - Fix two-factor authentication state");
  console.log("- window.resetTwoFactorTest() - Reset two-factor test state for fresh testing");
  console.log("- window.restoreSecuritySettings() - Restore default security settings");
  console.log("- window.resetPINAfterLogout() - Fix PIN authentication after logout");
  console.log("- window.forcePINReset() - Force reset PIN component state");
  console.log("- window.fixPinAfterLogout() - Fix PIN auth when stuck after logout");
  console.log("- window.resetPinAfterLogoutFix() - Reset the logout PIN fix state");
  console.log("- window.forceUnlock() - Force unlock the wallet (emergency bypass)");
  console.log("- window.emergencyUnlock() - Emergency escape hatch for stuck authentication");
  console.log("- window.superOverride() - Super override to forcibly reset all auth state and redirect home");
}

createRoot(document.getElementById("root")!).render(<App />);
