/**
 * Global window interface extensions for DogeWallet
 * This file defines TypeScript types for functions that are added
 * to the global window object at runtime by scripts
 */

interface Window {
  // Authentication Fix Script Functions (fix-auth-flow.js)
  fixPasswordAuthentication?: () => boolean;
  fixPINAuthentication?: () => boolean;
  fixTwoFactorAuthentication?: () => boolean;
  resetAuthenticationState?: (authType: string | null) => void;
  initializeSecuritySettings?: (authType: string) => void;
  completePasswordAuthentication?: () => void;
  completePINAuthentication?: () => void;
  
  // Authentication Test Helpers
  fix2FA?: () => void;
  forceUnlock?: () => void;
  logStorageState?: () => void;
  emergencyUnlock?: () => void;
  superOverride?: () => void;
  
  // PIN Authentication Fix (fix-pin-auth.js)
  forceCleanPINAuthState?: () => boolean;
  fixPINAuthAfterLogout?: () => boolean;
  
  // Other Authentication Helper Functions
  setupTwoFactorTest?: () => void;
  restoreSecuritySettings?: () => void;
  forceVerify?: (type: string) => void;
}