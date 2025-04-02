import React, { useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from '@/hooks/use-toast';
import { ResetAppButton } from './ResetAppButton';
import { Key, Fingerprint, Info, User, Hash } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function AuthTestPanel() {
  const { toast } = useToast();
  
  // Check for test mode on component mount
  useEffect(() => {
    // Check if we're in a two-factor test
    const isTwoFactorTest = localStorage.getItem("doge_test_auth_type") === "two_factor";
    if (isTwoFactorTest) {
      console.log("Two-factor test detected on auth test panel mount");
    }
  }, []);
  
  // Function to set up password protection
  const setupPasswordProtection = () => {
    try {
      // Reset application state first
      const appKeys = [
        'doge_wallets', 'doge_current_wallet', 'doge_logged_in', 
        'doge_password', 'doge_password_hash', 'doge_pin', 
        'doge_security_settings', 'doge_demo_mode', 'doge_test_mode'
      ];
      
      appKeys.forEach(key => {
        if (localStorage.getItem(key) !== null) {
          localStorage.removeItem(key);
        }
      });
      
      // Setup demo wallet
      const demoWallet = {
        id: 1,
        name: "Password Protected Wallet",
        address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
        balance: 14250.75,
        createdAt: new Date().toISOString(),
        isDemo: true
      };
      
      localStorage.setItem('doge_wallets', JSON.stringify([demoWallet]));
      localStorage.setItem('doge_current_wallet', '1');
      
      // Set user profile data
      const testUsername = "DeezNuts";
      localStorage.setItem('doge_username', testUsername);
      
      // Set password protection with consistent test password "DOGECOIN"
      const testPassword = "DOGECOIN";
      localStorage.setItem('doge_password_hash', btoa(testPassword + "salt123")); // Simple encoding for testing
      localStorage.setItem('doge_test_password', testPassword); // Store for reference
      
      // Set auth type flag for single-factor password
      localStorage.setItem('doge_test_auth_type', 'password');
      
      localStorage.setItem('doge_security_settings', JSON.stringify({
        passwordProtection: true,
        pinProtection: false,
        autoLock: true,
        lockTimeout: 15, // minutes
        requireOnStartup: true,
        inactivityTimeout: 15 // minutes
      }));
      
      // Add test mode flag to indicate we're testing password authentication
      localStorage.setItem('doge_test_mode', 'true');
      localStorage.setItem('doge_test_auth_type', 'password');
      
      // Set logged out state
      localStorage.setItem('doge_logged_in', 'false');
      
      // Clear any existing auth flags
      localStorage.removeItem('doge_security_unlocked');
      localStorage.removeItem('doge_password_verified');
      localStorage.removeItem('doge_pin_verified');
      
      toast({
        title: "Password Protection Enabled",
        description: "App has been configured with password protection. Reloading page...",
      });
      
      // Reload the page after a brief delay
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error) {
      console.error("Error setting up password protection:", error);
      toast({
        title: "Setup Failed",
        description: "An error occurred while setting up password protection.",
        variant: "destructive",
      });
    }
  };
  
  // Function to set up PIN protection (enhanced for direct PIN component testing)
  const setupPinProtection = () => {
    try {
      // Reset application state first - important to clear all flags completely
      const appKeys = Object.keys(localStorage).filter(key => key.startsWith('doge_'));
      
      appKeys.forEach(key => {
        localStorage.removeItem(key);
      });
      
      console.log("Cleared all existing state for clean PIN test");
      
      // Setup demo wallet
      const demoWallet = {
        id: 1,
        name: "PIN Protected Wallet",
        address: "DJ8iWykpcK56HVZzCNLvJehunRyXotGsHH",
        balance: 10250.69,
        createdAt: new Date().toISOString(),
        isDemo: true
      };
      
      localStorage.setItem('doge_wallets', JSON.stringify([demoWallet]));
      localStorage.setItem('doge_current_wallet', '1');
      
      // Set user profile data
      const testUsername = "DogeDude";
      localStorage.setItem('doge_username', testUsername);
      
      // Set PIN value (used for verification)
      const testPin = "4269";
      localStorage.setItem('doge_pin', testPin);
      localStorage.setItem('doge_test_pin', testPin);
      
      // Set security settings - PIN ONLY (no password)
      const securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        password: "",
        pin: "4269",
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
      
      // Critical: Set explicit test mode flags
      localStorage.setItem('doge_test_mode', 'true');
      localStorage.setItem('doge_test_auth_type', 'pin');
      localStorage.setItem('doge_auth_reason', 'pin_test');
      
      // Protection flags - PIN only
      localStorage.setItem('doge_password_protection_enabled', 'false');
      localStorage.setItem('doge_pin_protection_enabled', 'true');
      
      // Auto-verify password since this is PIN-only
      localStorage.setItem('doge_password_verified', 'true');
      
      // Set authentication state to trigger protection screen
      localStorage.setItem('doge_logged_in', 'true');
      localStorage.setItem('doge_requires_auth', 'true');
      
      // Clear any existing verification state
      localStorage.removeItem('doge_security_unlocked');
      localStorage.removeItem('doge_pin_verified');
      
      toast({
        title: "PIN Protection Test Ready",
        description: "App has been configured for PIN-only protection. You'll be redirected to the PIN screen...",
      });
      
      // Force PIN test with URL parameters and reload
      setTimeout(() => {
        // Build URL with multiple parameters to ensure PIN test mode
        const url = new URL(window.location.href);
        url.searchParams.set('pin_test', 'true');
        url.searchParams.set('tab', 'pin');
        url.searchParams.set('test_type', 'pin');
        url.searchParams.set('auth_reason', 'pin_test');
        window.location.href = url.toString();
      }, 800);
    } catch (error) {
      console.error("Error setting up PIN protection:", error);
      toast({
        title: "Setup Failed",
        description: "An error occurred while setting up PIN protection.",
        variant: "destructive",
      });
    }
  };
  
  // Function to set up two-factor authentication (enhanced for more reliable validation)
  const setupTwoFactorAuth = () => {
    try {
      // Reset application state first - important to clear ALL doge_ keys for a clean test
      const appKeys = Object.keys(localStorage).filter(key => key.startsWith('doge_'));
      
      appKeys.forEach(key => {
        localStorage.removeItem(key);
      });
      
      console.log("Cleared all existing state for clean 2FA test");
      
      // Setup demo wallet
      const demoWallet = {
        id: 1,
        name: "Secure Two-Factor Wallet",
        address: "DDXqucKTo3yQKjz9Nw3xTUDCYLvLqwLQ3W",
        balance: 42069.42,
        createdAt: new Date().toISOString(),
        isDemo: true
      };
      
      localStorage.setItem('doge_wallets', JSON.stringify([demoWallet]));
      localStorage.setItem('doge_current_wallet', '1');
      
      // Set user profile data
      const testUsername = "SecureShibe";
      localStorage.setItem('doge_username', testUsername);
      
      // Set password and PIN for two-factor auth with explicit values
      const testPassword = "DOGECOIN";
      const testPin = "4269";
      
      // Store credentials in multiple formats for robust verification
      localStorage.setItem('doge_password', testPassword); // Direct storage for reliable testing
      localStorage.setItem('doge_password_hash', btoa(testPassword + "salt123")); // Encoded for testing
      localStorage.setItem('doge_test_password', testPassword); // Store for reference
      
      localStorage.setItem('doge_pin', testPin); // Direct PIN storage
      localStorage.setItem('doge_test_pin', testPin); // Store for reference
      
      // Set security settings with two-factor auth enabled - important for validation logic
      const securitySettings = {
        passwordProtection: true,
        pinProtection: true,
        password: testPassword, // Store actual password in settings
        pin: testPin, // Store actual PIN in settings
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      
      localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
      
      // Critical test flags
      localStorage.setItem('doge_test_mode', 'true');
      localStorage.setItem('doge_test_auth_type', 'two_factor');
      localStorage.setItem('doge_auth_reason', 'two_factor_test');
      
      // Protection flags - both password and PIN required
      localStorage.setItem('doge_password_protection_enabled', 'true');
      localStorage.setItem('doge_pin_protection_enabled', 'true');
      
      // Clear any existing verification flags to ensure we start fresh
      localStorage.removeItem('doge_password_verified');
      localStorage.removeItem('doge_pin_verified');
      localStorage.removeItem('doge_security_unlocked');
      
      // Authentication state - force re-authentication
      localStorage.setItem('doge_logged_in', 'true');
      localStorage.setItem('doge_requires_auth', 'true');
      
      // Add global test helper function (available in console)
      (window as any).fix2FA = function() {
        console.log("🔧 Fixing 2FA state...");
        localStorage.setItem('doge_password_verified', 'true');
        localStorage.setItem('doge_pin_verified', 'true');
        localStorage.setItem('doge_security_unlocked', 'true');
        console.log("✅ 2FA state fixed - authentication should now complete");
        return true; // Return boolean for type consistency
      };
      
      // Create helper function to check 2FA state
      (window as any).checkTwoFactorState = function() {
        const passwordVerified = localStorage.getItem('doge_password_verified') === 'true';
        const pinVerified = localStorage.getItem('doge_pin_verified') === 'true';
        const securityUnlocked = localStorage.getItem('doge_security_unlocked') === 'true';
        
        console.log(`2FA State Check:
- Password Verified: ${passwordVerified}
- PIN Verified: ${pinVerified}
- Security Unlocked: ${securityUnlocked}
- Test Mode: ${localStorage.getItem('doge_test_mode')}
- Auth Type: ${localStorage.getItem('doge_test_auth_type')}
- Auth Reason: ${localStorage.getItem('doge_auth_reason')}
        `);
        
        return {
          passwordVerified,
          pinVerified,
          securityUnlocked
        };
      };
      
      toast({
        title: "Two-Factor Authentication Test",
        description: "Two-factor auth test has been set up. You'll need to verify both PASSWORD (DOGECOIN) and PIN (4269) to unlock.",
      });
      
      // Reload the page with test parameters after short delay
      setTimeout(() => {
        // Build URL with multiple parameters to ensure test works properly
        const url = new URL(window.location.href);
        url.searchParams.set('two_factor_test', 'true');
        url.searchParams.set('test_type', 'two_factor');
        url.searchParams.set('auth_reason', 'two_factor_test');
        window.location.href = url.toString();
      }, 800);
    } catch (error) {
      console.error("Error setting up 2FA:", error);
      toast({
        title: "Test Setup Failed",
        description: "There was an error setting up two-factor authentication test.",
        variant: "destructive"
      });
    }
  };
  

  
  // Function to enable demo mode without requiring authentication
  const enableDemoMode = () => {
    try {
      // Reset application state first - important to clear ALL doge_ keys for a clean test
      const appKeys = Object.keys(localStorage).filter(key => key.startsWith('doge_'));
      
      appKeys.forEach(key => {
        localStorage.removeItem(key);
      });
      
      console.log("Cleared all existing state for clean demo mode");
      
      // Set demo mode flag but don't activate authentication yet
      localStorage.setItem('doge_demo_mode', 'true');
      
      // Disable test mode flags to prevent authentication issues
      localStorage.removeItem('doge_test_mode');
      localStorage.removeItem('doge_test_auth_type');
      
      // Create a demo wallet if one doesn't exist already
      const dummyWallet = {
        id: "demo-wallet-1",
        name: "Demo Wallet",
        address: "DG2YpkgqTzvXcLbvkRNb6GfAoXrdqJCE5w",
        privateKey: null,  // No real private key for demo mode
        balance: 420.69,
        createdAt: new Date().toISOString()
      };
      
      // Save to storage
      localStorage.setItem("doge_wallets", JSON.stringify([dummyWallet]));
      localStorage.setItem("doge_current_wallet", dummyWallet.id);
      
      // Initially don't require authentication in demo mode
      const demoAuthSettings = {
        passwordProtection: false,  // Initially false until user explicitly enables a test
        pinProtection: false,       // Initially false until user explicitly enables a test
        password: "DOGECOIN",       // Auth test password stored for later use
        pin: "4269",                // Auth test PIN stored for later use
        requireOnStartup: false,    // Don't require auth on startup in demo mode
        inactivityTimeout: 15
      };
      
      // Save demo settings to localStorage
      localStorage.setItem('doge_security_settings', JSON.stringify(demoAuthSettings));
      localStorage.setItem('doge_password_protection_enabled', 'false');
      localStorage.setItem('doge_pin_protection_enabled', 'false');
      
      // Set auth states
      localStorage.setItem('doge_logged_in', 'true');
      localStorage.setItem('doge_security_unlocked', 'true');
      
      // Mark as verified since we're bypassing the login screens
      localStorage.setItem('doge_password_verified', 'true');
      localStorage.setItem('doge_pin_verified', 'true');
      
      // Set dummy user profile for demo mode with consistent test credentials
      const demoProfile = {
        username: "DeezNuts", 
        email: "demo@dogewallet.com",
        displayName: "DeezNuts",
        avatarUrl: "/doge-avatar.png"
      };
      localStorage.setItem('doge_user_profile', JSON.stringify(demoProfile));
      
      console.log("Demo mode enabled with auth test credentials available but not required");
      
      toast({
        title: "Demo Mode Activated",
        description: "Demo mode has been enabled with no authentication required. Redirecting to main app...",
      });
      
      // Redirect to home page after a brief delay
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
    } catch (error) {
      console.error("Error enabling demo mode:", error);
      toast({
        title: "Setup Failed",
        description: "Failed to enable demo mode.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Authentication Test Panel</CardTitle>
        <CardDescription>
          Test different authentication methods and protection levels
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <Alert className="mb-4">
          <Info className="h-4 w-4" />
          <AlertTitle>Test Information</AlertTitle>
          <AlertDescription>
            These tests will reset the application state and configure various authentication methods. 
            Use the password "DOGECOIN" and PIN "4269" for testing.
          </AlertDescription>
        </Alert>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-4">
          <Button 
            variant="outline" 
            onClick={setupPasswordProtection}
            className="flex flex-col items-center justify-center h-28 gap-2"
          >
            <Key className="h-8 w-8" />
            <div>Test Password Protection</div>
            <div className="text-xs text-muted-foreground">Password: DOGECOIN</div>
          </Button>
          
          <Button 
            variant="outline" 
            onClick={setupPinProtection}
            className="flex flex-col items-center justify-center h-28 gap-2"
          >
            <Hash className="h-8 w-8" />
            <div>Test PIN Protection</div>
            <div className="text-xs text-muted-foreground">PIN: 4269</div>
          </Button>
          
          <Button 
            variant="outline" 
            onClick={setupTwoFactorAuth}
            className="flex flex-col items-center justify-center h-28 gap-2"
          >
            <Fingerprint className="h-8 w-8" />
            <div>Test Two-Factor Auth</div>
            <div className="text-xs text-muted-foreground">Password + PIN</div>
          </Button>
          
          <Button 
            variant="default" 
            onClick={enableDemoMode}
            className="flex flex-col items-center justify-center h-28 gap-2"
          >
            <User className="h-8 w-8" />
            <div>Enable Demo Mode</div>
            <div className="text-xs text-muted-foreground">No authentication required</div>
          </Button>
        </div>
      </CardContent>
      
      <CardFooter className="flex flex-col items-start gap-2">
        <ResetAppButton />
        <p className="text-xs text-muted-foreground mt-2">
          Resetting will clear all test configurations and restore the application to its default state.
        </p>
      </CardFooter>
    </Card>
  );
}