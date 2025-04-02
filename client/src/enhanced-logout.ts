/**
 * Enhanced Logout Handler
 * 
 * Provides comprehensive logout functionality that ensures all authentication state
 * is properly cleaned up to prevent any state persistence between sessions.
 */

import { cleanupAuthState, prepareAuthForLogin } from "./auth-cleanup";
import { useToast } from "./hooks/use-toast";

/**
 * Perform a comprehensive logout with thorough state cleanup
 * @param redirectTo - Optional URL to redirect to after logout
 * @param preserveTestMode - If true, preserves test/demo mode settings
 */
export function performLogout(redirectTo = '/', preserveTestMode = true) {
  console.log("🔒 Performing enhanced logout with thorough state cleanup");
  
  try {
    // Preserve test mode status before cleanup if needed
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    // Clean up all authentication state
    cleanupAuthState(preserveTestMode);
    
    // If we're preserving test mode, restore just those settings
    if (preserveTestMode && (isTestMode || isDemoMode)) {
      localStorage.setItem(isTestMode ? "doge_test_mode" : "doge_demo_mode", "true");
      if (testAuthType) {
        localStorage.setItem("doge_test_auth_type", testAuthType);
      }
      
      // Prepare authentication state for the next login
      prepareAuthForLogin();
    }
    
    // CRITICAL: Explicitly set that authentication is required
    localStorage.setItem("doge_requires_auth", "true");
    
    console.log("✅ Logout complete, authentication state cleaned up");
    
    // If redirect is specified and we're in a browser context, redirect
    if (redirectTo && typeof window !== 'undefined') {
      console.log(`🔄 Redirecting to ${redirectTo} after logout`);
      window.location.href = redirectTo;
    }
    
    return true;
  } catch (error) {
    console.error("❌ Error during logout:", error);
    return false;
  }
}

/**
 * React hook for enhanced logout functionality
 */
export function useEnhancedLogout() {
  const { toast } = useToast();
  
  return {
    logout: (redirectTo = '/', preserveTestMode = true, showToast = true) => {
      if (showToast) {
        toast({
          title: "Logged Out",
          description: "You have been securely logged out.",
        });
      }
      
      return performLogout(redirectTo, preserveTestMode);
    }
  };
}

// Expose the logout function to the global window object for testing
if (typeof window !== 'undefined') {
  (window as any).performLogout = performLogout;
}