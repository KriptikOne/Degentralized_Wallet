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
                <li><strong>Test Password Protection</strong> - Sets up test account with password security</li>
                <li><strong>Test PIN Protection</strong> - Sets up test account with PIN security</li>
              </ul>
              
              <h3>Testing Authentication Features</h3>
              <p>
                When testing authentication flows, use the options provided to create different
                scenarios and verify that the application correctly handles login, logout,
                and session management according to the configured security settings.
              </p>
              
              <h3>Connection States</h3>
              <p>The app maintains three wallet connection states:</p>
              <ol>
                <li><strong>Disconnected</strong> - No indicator, zero balance</li>
                <li><strong>Connected</strong> - Green indicator, live data</li>
                <li><strong>Previously Connected</strong> - Blue indicator, cached data</li>
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}