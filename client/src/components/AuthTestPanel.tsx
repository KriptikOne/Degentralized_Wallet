import React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from '@/hooks/use-toast';
import { ResetAppButton } from './ResetAppButton';

export function AuthTestPanel() {
  const { toast } = useToast();
  
  // Function to set up password protection
  const setupPasswordProtection = () => {
    try {
      // Reset application state first
      const appKeys = [
        'doge_wallets', 'doge_current_wallet', 'doge_logged_in', 
        'doge_password', 'doge_password_hash', 'doge_pin', 
        'doge_security_settings', 'doge_demo_mode'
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
      
      // Set password protection
      localStorage.setItem('doge_password_hash', 'demo-password-hash'); // In a real app, this would be properly hashed
      localStorage.setItem('doge_security_settings', JSON.stringify({
        passwordProtection: true,
        pinProtection: false,
        autoLock: true,
        lockTimeout: 15 // minutes
      }));
      
      // Set logged out state
      localStorage.setItem('doge_logged_in', 'false');
      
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
        'doge_security_settings', 'doge_demo_mode'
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
      
      // Set PIN protection
      localStorage.setItem('doge_pin', '1234'); // In a real app, this would be properly hashed
      localStorage.setItem('doge_security_settings', JSON.stringify({
        passwordProtection: false,
        pinProtection: true,
        autoLock: true,
        lockTimeout: 15 // minutes
      }));
      
      // Set logged out state
      localStorage.setItem('doge_logged_in', 'false');
      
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