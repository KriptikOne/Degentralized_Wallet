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
import { Button } from '@/components/ui/button';

export default function AuthTest() {
  // Set page title programmatically
  React.useEffect(() => {
    document.title = 'Auth Test | DogeWallet';
    return () => {
      document.title = 'DogeWallet'; // Restore original title on unmount
    };
  }, []);
  
  // Function to load the reset_test_state script
  const loadResetTestStateScript = () => {
    // Create script element
    const script = document.createElement('script');
    script.src = '/reset_test_state.js';
    script.async = true;
    script.onload = () => {
      console.log('2FA Test State Reset Script loaded successfully');
    };
    script.onerror = (e) => {
      console.error('Error loading 2FA Test State Reset Script', e);
    };
    document.body.appendChild(script);
  };
  
  // Function to load the 2FA test flow script
  const load2FATestFlowScript = () => {
    // Create script element
    const script = document.createElement('script');
    script.src = '/test-2fa-flow.js';
    script.async = true;
    script.onload = () => {
      console.log('2FA Test Flow Script loaded successfully');
      // Show instructions in alert
      alert('2FA Test Flow Script loaded successfully!\n\nYou can now run the following functions in the console:\n- window.test2FAFlow.setup() - Setup the test environment\n- window.test2FAFlow.logout() - Simulate logout\n- window.test2FAFlow.verify() - Verify the current state\n- window.test2FAFlow.runTest() - Run complete test');
    };
    script.onerror = (e) => {
      console.error('Error loading 2FA Test Flow Script', e);
    };
    document.body.appendChild(script);
  };
  
  return (
    <>
      <div className="container mx-auto py-6 max-w-4xl">
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Authentication Test Panel</h1>
            <p className="text-muted-foreground">
              Test different authentication options and app states
            </p>
          </div>
          <div className="flex flex-col md:flex-row space-y-2 md:space-y-0 md:space-x-2">
            <Button 
              variant="outline" 
              onClick={loadResetTestStateScript}
              className="flex items-center gap-2"
            >
              <span className="i-lucide-refresh-cw h-4 w-4"></span>
              Reset 2FA Test State
            </Button>
            <Button 
              variant="default" 
              onClick={load2FATestFlowScript}
              className="flex items-center gap-2"
            >
              <span className="i-lucide-flask-conical h-4 w-4"></span>
              Load 2FA Test Tool
            </Button>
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