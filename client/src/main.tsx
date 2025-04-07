import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setupTwoFactorTest, logStorageState, forceVerify } from "./setup-2fa-test";
import { fix2FA, resetTwoFactorTest, restoreSecuritySettings } from "./fix-2fa-auth";
import { forceUnlock } from "./setup-auth-bypass";
import { initAuthFixes } from "./auth-auto-fix";
import { triggerWalletSync } from "./utils/connection-utils";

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
  
  // Initialize authentication auto fixes
  initAuthFixes();
  
  // Initialize wallet sync test functions
  triggerWalletSync(false);
  
  // Log available test functions to console
  console.log("🧪 Test functions available in console:");
  console.log("- window.setupTwoFactorTest() - Set up two-factor authentication test");
  console.log("- window.logStorageState() - Show current authentication state");
  console.log("- window.forceVerify(type) - Force verify one or both factors (type can be 'password', 'pin', or 'both')");
  console.log("- window.fix2FA() - Fix two-factor authentication state");
  console.log("- window.resetTwoFactorTest() - Reset two-factor test state for fresh testing");
  console.log("- window.restoreSecuritySettings() - Restore default security settings");
  console.log("- window.forceUnlock() - Force unlock the wallet (emergency bypass)");
  console.log("- window.emergencyUnlock() - Emergency escape hatch for stuck authentication");
  console.log("- window.superOverride() - Super override to forcibly reset all auth state and redirect home");
  console.log("- window.testWalletSync() - Test wallet data sync sequence (address→balance→transactions→tokens)");
  console.log("- window.testCriticalSync() - Test critical data sync only (address→balance→transactions)");
  console.log("- window.checkConnectionStatus() - Run connection diagnostics and show connection state details");
}

createRoot(document.getElementById("root")!).render(<App />);
