import React from 'react';
import { AuthTestPanel } from '@/components/AuthTestPanel';
import { AuthDebugPanel } from '@/components/DebugTools';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Clock, Key, RefreshCw, ShieldCheck } from 'lucide-react';

export default function AuthTest() {
  // Set page title programmatically
  React.useEffect(() => {
    document.title = 'Auth Test | DogeWallet';
    return () => {
      document.title = 'DogeWallet'; // Restore original title on unmount
    };
  }, []);
  
  return (
    <>
      <div className="container mx-auto py-6 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Authentication Test Panel</h1>
          <p className="text-muted-foreground">
            Test different authentication options and app states
          </p>
        </div>
        
        <Alert className="mb-6 border-amber-500 bg-amber-50 dark:bg-amber-950/30">
          <Clock className="h-4 w-4 text-amber-500" />
          <AlertTitle className="text-amber-700 dark:text-amber-400">
            Wallet will lock automatically after 15 minutes of inactivity
          </AlertTitle>
        </Alert>
        
        {/* Debug Panel - Showing real-time auth status */}
        <AuthDebugPanel />
        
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
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}