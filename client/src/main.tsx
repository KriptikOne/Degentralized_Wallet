import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setupTwoFactorTest, logStorageState, forceVerify } from "./setup-2fa-test";
import { fix2FA, resetTwoFactorTest, restoreSecuritySettings, toggleDebugPanel, forceUnlock as forceUnlockSecurity } from "./fix-2fa-auth";
import { forceUnlock } from "./setup-auth-bypass";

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
  (window as any).toggleDebugPanel = toggleDebugPanel;
  
  // Functions from setup-auth-bypass.ts
  (window as any).forceUnlock = forceUnlock;
  
  // Log available auth debug tools
  console.log("🔧 Auth bypass tools available in console:");
  console.log("- window.fix2FA() - Fix two-factor authentication issues");
  console.log("- window.forceUnlock() - Force unlock the wallet (emergency bypass)");
  console.log("- window.restoreSecuritySettings() - Restore security settings after bypass");
  console.log("- window.logStorageState() - Log current authentication storage state");
  console.log("- window.resetTwoFactorTest() - Reset two-factor test state for fresh testing");
  console.log("- window.toggleDebugPanel() - Show/hide authentication debug panel");
  
  // Log available test functions
  console.log("🧪 Test functions available in console:");
  console.log("- window.setupTwoFactorTest() - Set up two-factor authentication test");
  console.log("- window.logStorageState() - Show current authentication state");
  console.log("- window.forceVerify(type) - Force verify one or both factors (type can be 'password', 'pin', or 'both')");
  console.log("- window.fix2FA() - Fix two-factor authentication state");
  console.log("- window.restoreSecuritySettings() - Restore default security settings");
}

createRoot(document.getElementById("root")!).render(<App />);
