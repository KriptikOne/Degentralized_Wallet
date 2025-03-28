import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setupTwoFactorTest, setupPinTest, setupPasswordTest } from "./setup-2fa-test";
import { resetWalletState } from "./reset-wallet";
import { fix2FA, forceUnlock, logStorageState, resetTwoFactorTest } from "./setup-auth-bypass";
import "./fix-2fa-auth"; // Load additional 2FA debugging utilities

// Make key functions available globally
if (typeof window !== 'undefined') {
  (window as any).setupTwoFactorTest = setupTwoFactorTest;
  (window as any).setupPinTest = setupPinTest;
  (window as any).setupPasswordTest = setupPasswordTest;
  (window as any).resetWalletState = resetWalletState;
  (window as any).fix2FA = fix2FA;
  (window as any).forceUnlock = forceUnlock;
  (window as any).logStorageState = logStorageState;
  (window as any).resetTwoFactorTest = resetTwoFactorTest;
  
  // Log available test functions to console
  console.log("🧪 Test functions available in console:");
  console.log("- window.setupTwoFactorTest() - Set up two-factor authentication test");
  console.log("- window.setupPinTest() - Set up PIN-only authentication test");
  console.log("- window.setupPasswordTest() - Set up password-only authentication test");
  console.log("- window.resetWalletState() - Reset wallet state completely");
  console.log("- window.fix2FA() - Fix two-factor authentication (sets all flags to true)");
  console.log("- window.forceUnlock() - Force unlock wallet (emergency bypass)");
  console.log("- window.logStorageState() - Show current authentication state");
  console.log("- window.resetTwoFactorTest() - Reset two-factor test state for fresh testing");
}

createRoot(document.getElementById("root")!).render(<App />);
