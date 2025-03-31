import React from 'react';
import { AuthTestPanel } from '@/components/AuthTestPanel';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';

// Types imported from client/src/types/window.d.ts

export default function AuthTest() {
  const { toast } = useToast();
  
  // Set page title and load authentication fix scripts
  React.useEffect(() => {
    document.title = 'Auth Test | DogeWallet';
    
    // Load the main authentication fix script
    const loadAuthFix = () => {
      const script = document.createElement('script');
      script.src = '/fix-auth-flow.js';
      script.async = true;
      
      script.onload = () => {
        console.log('✅ Authentication fix script loaded successfully');
        toast({
          title: "Authentication Fix Loaded",
          description: "Enhanced authentication fix has been applied to this page.",
          duration: 3000,
        });
      };
      
      script.onerror = () => {
        console.error('❌ Failed to load authentication fix script');
        toast({
          title: "Fix Script Error",
          description: "Failed to load authentication fix script. Some test functions may not work correctly.",
          variant: "destructive",
          duration: 5000,
        });
      };
      
      document.head.appendChild(script);
    };
    
    // Load the auth test fix loader script
    const loadAuthTestFix = () => {
      const script = document.createElement('script');
      script.src = '/auth-test-fix-loader.js';
      script.async = true;
      
      script.onload = () => {
        console.log('✅ Auth test fix loader script loaded successfully');
      };
      
      document.head.appendChild(script);
    };
    
    // Load the special PIN auth fix script
    const loadPINAuthFix = () => {
      const script = document.createElement('script');
      script.src = '/fix-pin-auth.js';
      script.async = true;
      
      script.onload = () => {
        console.log('✅ Emergency PIN auth fix script loaded successfully');
      };
      
      document.head.appendChild(script);
    };
    
    // Load all scripts
    loadAuthFix();
    loadAuthTestFix();
    loadPINAuthFix();
    
    return () => {
      document.title = 'DogeWallet'; // Restore original title on unmount
    };
  }, [toast]);
  
  return (
    <>
      <div className="container mx-auto py-6 max-w-4xl">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Authentication Test Panel</h1>
            <p className="text-muted-foreground">
              Test different authentication options and app states
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => {
                if (window.forceCleanPINAuthState) {
                  window.forceCleanPINAuthState();
                  toast({
                    title: "PIN Auth Reset",
                    description: "PIN authentication state has been fully reset.",
                    duration: 3000,
                  });
                } else {
                  toast({
                    title: "Fix Not Available",
                    description: "PIN authentication fix script is not loaded yet.",
                    variant: "destructive",
                    duration: 3000,
                  });
                }
              }}
              className="bg-amber-500 hover:bg-amber-600 text-white px-3 py-1 text-sm font-medium rounded-md"
            >
              Reset PIN Auth
            </button>
            <div className="flex items-center gap-2 bg-green-100 dark:bg-green-900 px-3 py-1 rounded-md text-green-700 dark:text-green-300 text-sm font-medium">
              <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></span>
              Authentication Fix Active
            </div>
          </div>
        </div>
        
        <Separator className="my-6" />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Auth Flow Testing</CardTitle>
              <CardDescription>
                Tools to test different authentication flows and app reset options
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AuthTestPanel />
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>Authentication Flow Guide</CardTitle>
              <CardDescription>
                Understanding the auth flow in DogeWallet
              </CardDescription>
            </CardHeader>
            <CardContent className="prose dark:prose-invert">
              <h3>Expected Authentication Flow</h3>
              <ol>
                <li>First load directs to LoginScreen when no authentication exists</li>
                <li>Authentication with password/PIN when enabled</li>
                <li>Home page with wallet data after successful login</li>
              </ol>
              
              <h3>Authentication Testing Options</h3>
              <ul>
                <li><strong>Reset All Auth (Start Fresh)</strong> - Clears all authentication state</li>
                <li><strong>Setup Demo Mode</strong> - Creates a demo wallet with sample data</li>
                <li><strong>Test Password Protection</strong> - Sets up test account with password security using the password "DOGECOIN"</li>
                <li><strong>Test PIN Protection</strong> - Sets up test account with PIN security using the PIN "4269"</li>
              </ul>
              
              <h3>Testing Authentication Features</h3>
              <p>
                When testing authentication flows, use the options provided to create different
                scenarios and verify that the application correctly handles login, logout,
                and session management according to the configured security settings.
              </p>
              
              <h3>Authentication Troubleshooting</h3>
              <p>
                If you encounter any issues with the authentication flow during testing,
                several helper functions are available in the browser console:
              </p>
              <ul>
                <li><strong>window.fix2FA()</strong> - Fix two-factor authentication state</li>
                <li><strong>window.forceUnlock()</strong> - Force unlock the wallet (bypass security)</li>
                <li><strong>window.logStorageState()</strong> - Show current authentication state</li>
                <li><strong>window.emergencyUnlock()</strong> - Emergency escape hatch for stuck authentication</li>
                <li><strong>window.superOverride()</strong> - Super override to forcibly reset all auth state</li>
              </ul>
              <p>
                The application also includes automated authentication monitoring 
                that detects and fixes common authentication issues during testing.
              </p>
              
              <h3>Test Credentials</h3>
              <p>For testing purposes, the following credentials are pre-configured:</p>
              <ul>
                <li><strong>Username:</strong> DeezNuts</li>
                <li><strong>Password:</strong> DOGECOIN or "test"</li>
                <li><strong>PIN:</strong> 4269</li>
              </ul>
              <p>
                Use these credentials to log back in after setting up the test authentication methods.
                The system will automatically log you out to test the authentication flow.
              </p>
              <p>
                <strong>Note:</strong> The special passwords "test" and "DOGECOIN" and the PIN value 
                "4269" will only authenticate successfully in test or demo environments,
                and will be rejected in production mode for security reasons.
              </p>
              
              <h3>Connection States</h3>
              <p>The app maintains several wallet connection states, indicated by colored dots:</p>
              <ul>
                <li><strong>Disconnected</strong> - No indicator, zero balance</li>
                <li><strong>Connected</strong> - Green indicator, live data</li>
                <li><strong>Previously Connected</strong> - Blue indicator, cached data</li>
                <li><strong>Demo/Test Mode</strong> - Purple indicator for both demo and testing modes</li>
                <li><strong>Pending Transactions</strong> - Yellow indicator, transactions awaiting confirmation</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}