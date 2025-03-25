import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setupTwoFactorTest, setupPinTest, setupPasswordTest } from "./setup-2fa-test";
import { resetWalletState } from "./reset-wallet";

// Make key functions available globally
if (typeof window !== 'undefined') {
  (window as any).setupTwoFactorTest = setupTwoFactorTest;
  (window as any).setupPinTest = setupPinTest;
  (window as any).setupPasswordTest = setupPasswordTest;
  (window as any).resetWalletState = resetWalletState;
  
  // Log available test functions to console
  console.log("🧪 Test functions available in console:");
  console.log("- window.setupTwoFactorTest() - Set up two-factor authentication test");
  console.log("- window.setupPinTest() - Set up PIN-only authentication test");
  console.log("- window.setupPasswordTest() - Set up password-only authentication test");
  console.log("- window.resetWalletState() - Reset wallet state completely");
}

createRoot(document.getElementById("root")!).render(<App />);
