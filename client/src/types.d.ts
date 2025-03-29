/**
 * Global type declarations for the application
 */

// Extend Window interface for custom global methods
interface Window {
  // Auth helper functions
  fix2FA: () => boolean;
  resetTwoFactorTest: () => void;
  restoreSecuritySettings: () => boolean;
  checkTwoFactorState: () => { passwordVerified: boolean, pinVerified: boolean, securityUnlocked: boolean };
  forceUnlock: () => void;
  logStorageState: () => void;
  setupTwoFactorTest: () => void;
  forceVerify: (type: "password" | "pin" | "both") => void;
  
  // Other global functions
  resetApp: () => void;
  clearLocalStorage: () => void;
}