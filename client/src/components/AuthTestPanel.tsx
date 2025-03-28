import React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from '@/hooks/use-toast';
import { ResetAppButton } from './ResetAppButton';
import { Key, Fingerprint, Info, User } from 'lucide-react';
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
      
      // Set PIN protection with consistent test PIN "4269"
      const testPin = "4269";
      localStorage.setItem('doge_pin', testPin); // In a real app, this would be properly hashed
      localStorage.setItem('doge_test_pin', testPin); // Store for reference
      
      // Set auth type flag for single-factor PIN
      localStorage.setItem('doge_test_auth_type', 'pin');
      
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
      
      // Set logged in state to ensure we go directly to the PIN screen
      localStorage.setItem('doge_logged_in', 'true');
      
      // Clear any existing auth flags
      localStorage.removeItem('doge_security_unlocked');
      localStorage.removeItem('doge_password_verified');
      localStorage.removeItem('doge_pin_verified');
      
      // Make sure PIN protection is explicitly enabled
      localStorage.setItem('doge_pin_protection_enabled', 'true');
      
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
  
  // Function to log out the user (simulate session expiration)
  const logOutUser = () => {
    if (localStorage.getItem('doge_logged_in') === 'true') {
      localStorage.setItem('doge_logged_in', 'false');
      toast({
        title: "Logged Out",
        description: "You have been logged out. Reloading page...",
      });
      
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } else {
      toast({
        title: "Not Logged In",
        description: "No active session to log out from.",
      });
    }
  };
  
  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Authentication Test Panel</CardTitle>
        <CardDescription>
          Use these options to test different authentication methods and app states
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {/* Test Credentials Alert Box */}
        <Alert className="bg-purple-50 dark:bg-purple-900/30 border-purple-200 dark:border-purple-800">
          <Info className="h-5 w-5 text-purple-500" />
          <AlertTitle className="text-purple-700 dark:text-purple-300">Test Credentials</AlertTitle>
          <AlertDescription className="text-purple-600 dark:text-purple-400">
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span className="font-semibold">Username:</span>
              </div>
              <code className="bg-purple-100 dark:bg-purple-800/50 px-2 py-1 rounded">DeezNuts</code>
              
              <div className="flex items-center gap-2">
                <Key className="h-4 w-4" />
                <span className="font-semibold">Password:</span>
              </div>
              <code className="bg-purple-100 dark:bg-purple-800/50 px-2 py-1 rounded">DOGECOIN or test</code>
              
              <div className="flex items-center gap-2">
                <Fingerprint className="h-4 w-4" />
                <span className="font-semibold">PIN:</span>
              </div>
              <code className="bg-purple-100 dark:bg-purple-800/50 px-2 py-1 rounded">4269</code>
            </div>
            <p className="mt-2 text-xs">
              Use these credentials to log back in after setting up the test authentication methods.
              The system will automatically log you out to test the authentication flow.
              <span className="font-semibold block mt-1">
                Note: Test credentials only work in test or demo mode and will be rejected in production.
              </span>
            </p>
          </AlertDescription>
        </Alert>
        
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Reset Options</h3>
          <div className="flex flex-wrap gap-2">
            <ResetAppButton buttonText="Reset All Auth (Start Fresh)" />
            <Button 
              onClick={() => {
                localStorage.setItem('doge_demo_mode', 'true');
                localStorage.setItem('doge_wallet_connection', 'demo');
                toast({
                  title: "Demo Mode Activated",
                  description: "You are now in demo mode."
                });
                setTimeout(() => window.location.reload(), 1000);
              }}
            >
              Setup Demo Mode
            </Button>
          </div>
        </div>
        
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Authentication Options</h3>
          <div className="flex flex-wrap gap-2">
            <Button onClick={setupPasswordProtection}>
              Test Password Protection
            </Button>
            <Button onClick={setupPinProtection}>
              Test PIN Protection
            </Button>
            <Button 
              onClick={() => {
                try {
                  // First, reset all security flags to ensure clean test state
                  const authFlags = [
                    // Authentication state flags
                    'doge_security_unlocked',
                    'doge_password_verified',
                    'doge_pin_verified',
                    'doge_test_mode',
                    'doge_test_auth_type',
                    'doge_logged_in',
                    // Security settings
                    'doge_password_protection_enabled',
                    'doge_pin_protection_enabled',
                    'doge_security_settings'
                  ];
                  
                  console.log("🧹 Resetting security flags for two-factor test");
                  
                  // Remove all authentication flags first
                  authFlags.forEach(key => {
                    if (localStorage.getItem(key) !== null) {
                      localStorage.removeItem(key);
                    }
                  });
                  
                  // Setup demo wallet
                  const demoWallet = {
                    id: 1,
                    name: "Two-Factor Protected Wallet",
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
                  
                  // Set both password and PIN protection
                  const testPassword = "DOGECOIN";
                  const testPin = "4269";
                  localStorage.setItem('doge_password_hash', btoa(testPassword + "salt123"));
                  localStorage.setItem('doge_test_password', testPassword);
                  localStorage.setItem('doge_pin', testPin);
                  localStorage.setItem('doge_test_pin', testPin);
                  
                  // IMPORTANT: Set test mode flag to true
                  localStorage.setItem('doge_test_mode', 'true');
                  
                  // Set special flag for two-factor test mode
                  localStorage.setItem('doge_test_auth_type', 'two_factor');
                  
                  // Set security settings with both enabled
                  localStorage.setItem('doge_security_settings', JSON.stringify({
                    passwordProtection: true,
                    pinProtection: true,
                    password: "DOGECOIN", // Store test password in settings
                    pin: "4269", // Store test PIN in settings
                    autoLock: true,
                    lockTimeout: 15, // minutes
                    requireOnStartup: true,
                    inactivityTimeout: 15 // minutes
                  }));
                  
                  // Enable both password and PIN protection for the test
                  localStorage.setItem('doge_password_protection_enabled', 'true');
                  localStorage.setItem('doge_pin_protection_enabled', 'true');
                  
                  // CRITICAL: Set logged in state but not authenticated
                  // This ensures we go directly to the protection screen instead of login first
                  localStorage.setItem('doge_logged_in', 'true');
                  
                  toast({
                    title: "Two-Factor Protection Enabled",
                    description: "App has been configured with both password and PIN protection. Reloading page...",
                  });
                  
                  // Reload the page after a brief delay
                  setTimeout(() => {
                    window.location.reload();
                  }, 1500);
                } catch (error) {
                  console.error("Error setting up two-factor protection:", error);
                  toast({
                    title: "Setup Failed",
                    description: "An error occurred while setting up two-factor protection.",
                    variant: "destructive",
                  });
                }
              }}
            >
              Test Two-Factor Protection
            </Button>
          </div>
        </div>
        
        <div className="flex flex-col gap-2">
          <h3 className="font-semibold">Session Management</h3>
          <Button variant="outline" onClick={logOutUser}>
            Log Out User
          </Button>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <p className="text-xs text-muted-foreground">
          These options are for testing purposes only
        </p>
      </CardFooter>
    </Card>
  );
}

export default AuthTestPanel;