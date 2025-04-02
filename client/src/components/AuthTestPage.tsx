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
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';

export function AuthTestPage() {
  // Set page title programmatically
  React.useEffect(() => {
    document.title = 'Auth Test | Đegentralized';
    return () => {
      document.title = 'Đegentralized'; // Restore original title on unmount
    };
  }, []);
  
  return (
    <>
      <div className="container mx-auto py-6 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Authentication Test Panel</h1>
            <p className="text-muted-foreground">
              Test different authentication options and app states
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/">Back to Home</Link>
          </Button>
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
                Understanding the auth flow in Đegentralized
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
                <li><strong>Test Two-Factor Auth</strong> - Sets up both password and PIN protection for two-factor authentication</li>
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
                <li><strong>window.fixPinAuth()</strong> - Fix PIN authentication state</li>
                <li><strong>window.forceUnlock()</strong> - Force unlock the wallet (bypass security)</li>
                <li><strong>window.logStorageState()</strong> - Show current authentication state</li>
                <li><strong>window.emergencyUnlock()</strong> - Emergency escape hatch for stuck authentication</li>
              </ul>
              <p>
                The application also includes automated authentication monitoring 
                that detects and fixes common authentication issues during testing.
              </p>
              
              <h3>Test Credentials</h3>
              <p>For testing purposes, the following credentials are pre-configured:</p>
              <ul>
                <li><strong>Username:</strong> DeezNuts</li>
                <li><strong>Password:</strong> DOGECOIN</li>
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