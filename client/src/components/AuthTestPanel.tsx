import React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from '@/hooks/use-toast';
import { ResetAppButton } from './ResetAppButton';
import { Key, Fingerprint, Info, User, Hash } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function AuthTestPanel() {
  const { toast } = useToast();
  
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
  
  // Function to set up PIN protection
  const setupPinProtection = () => {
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
      
      // Set PIN protection with consistent test PIN "4269"
      const testPin = "4269";
      localStorage.setItem('doge_pin', testPin); // Simple PIN storage
      localStorage.setItem('doge_test_pin', testPin); // Store for reference
      
      // Set security settings
      localStorage.setItem('doge_security_settings', JSON.stringify({
        passwordProtection: false,
        pinProtection: true,
        autoLock: true,
        lockTimeout: 15, // minutes
        requireOnStartup: true,
        inactivityTimeout: 15 // minutes
      }));
      
      // Add test mode flag to indicate we're testing PIN authentication
      localStorage.setItem('doge_test_mode', 'true');
      localStorage.setItem('doge_test_auth_type', 'pin');
      
      // Set logged out state
      localStorage.setItem('doge_logged_in', 'false');
      
      // Clear any existing auth flags
      localStorage.removeItem('doge_security_unlocked');
      localStorage.removeItem('doge_password_verified');
      localStorage.removeItem('doge_pin_verified');
      
      toast({
        title: "PIN Protection Enabled",
        description: "App has been configured with PIN protection. Reloading page...",
      });
      
      // Reload the page after a brief delay
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error) {
      console.error("Error setting up PIN protection:", error);
      toast({
        title: "Setup Failed",
        description: "An error occurred while setting up PIN protection.",
        variant: "destructive",
      });
    }
  };
  
  // Function to set up two-factor authentication
  const setupTwoFactorAuth = () => {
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
      
      // Set password and PIN for two-factor auth
      const testPassword = "DOGECOIN";
      const testPin = "4269";
      
      localStorage.setItem('doge_password_hash', btoa(testPassword + "salt123")); // Simple encoding for testing
      localStorage.setItem('doge_test_password', testPassword); // Store for reference
      localStorage.setItem('doge_pin', testPin); // Simple PIN storage
      localStorage.setItem('doge_test_pin', testPin); // Store for reference
      
      // Set security settings with two-factor auth enabled
      const securitySettings = {
        passwordProtection: true,
        pinProtection: true,
        password: "DOGECOIN",
        pin: "4269",
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      
      localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
      localStorage.setItem('doge_test_mode', 'true');
      localStorage.setItem('doge_test_auth_type', 'two_factor');
      
      // Clear any existing verification flags
      localStorage.removeItem('doge_password_verified');
      localStorage.removeItem('doge_pin_verified');
      localStorage.removeItem('doge_security_unlocked');
      
      // Force re-authentication
      localStorage.setItem('doge_logged_in', 'true');
      localStorage.setItem('doge_requires_auth', 'true');
      
      toast({
        title: "Two-Factor Authentication Test",
        description: "Two-factor auth test has been set up. You need both PASSWORD and PIN to unlock.",
      });
      
      // Reload page after short delay to trigger auth flow
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error("Error setting up 2FA:", error);
      toast({
        title: "Test Setup Failed",
        description: "There was an error setting up two-factor authentication test.",
        variant: "destructive"
      });
    }
  };
  
  // Function to test PIN authentication only (to verify fix)
  const testPinAuth = () => {
    try {
      console.log("Setting up PIN-only authentication test");
      
      // Clear existing auth state
      localStorage.removeItem('doge_security_unlocked');
      localStorage.removeItem('doge_password_verified');
      localStorage.removeItem('doge_pin_verified');
      localStorage.removeItem('doge_requires_auth');
      
      // Force logout first to ensure we get a fresh start
      localStorage.setItem('doge_logged_in', 'false');
      
      // Set test mode to PIN-only
      localStorage.setItem('doge_test_mode', 'true');
      localStorage.setItem('doge_test_auth_type', 'pin');
      
      // Set up PIN-only security settings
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
      localStorage.setItem('doge_test_pin', securitySettings.pin);
      
      // Set protection flags explicitly
      localStorage.setItem('doge_password_protection_enabled', 'false');
      localStorage.setItem('doge_pin_protection_enabled', 'true');
      
      // Special flag to force PIN component test
      localStorage.setItem('doge_pin_test', 'true');
      
      // Auto-verify password since we're testing PIN only
      localStorage.setItem('doge_password_verified', 'true');
      
      // Force authentication screen to show - set logged in to true to trigger auth screen
      localStorage.setItem('doge_logged_in', 'true');  
      localStorage.setItem('doge_requires_auth', 'true');
      
      // Add a specific query parameter to force PIN test mode
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('pin_test', 'true');
      
      toast({
        title: "PIN Authentication Test",
        description: "PIN-only test has been set up. Enter PIN '4269' to unlock.",
      });
      
      // Reload page with PIN test parameter
      setTimeout(() => {
        window.location.href = currentUrl.toString();
      }, 1000);
    } catch (error) {
      console.error("Error setting up PIN auth test:", error);
      toast({
        title: "Test Setup Failed",
        description: "There was an error setting up PIN authentication test.",
        variant: "destructive"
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
            variant="outline" 
            onClick={testPinAuth}
            className="flex flex-col items-center justify-center h-28 gap-2 bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800"
          >
            <Fingerprint className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
            <div>Test PIN Component</div>
            <div className="text-xs text-muted-foreground">PIN Tab Fix Test</div>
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