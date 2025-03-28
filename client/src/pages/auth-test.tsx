import React, { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PasswordProtectionScreen } from '@/components/PasswordProtectionScreen';
import { AuthTestPanel } from '@/components/AuthTestPanel';
import { fix2FA, logStorageState, resetTwoFactorTest, setupTwoFactorTest, forceVerify } from '@/fix-2fa-auth';

const AuthTestPage: React.FC = () => {
  const [showAuth, setShowAuth] = useState(false);
  const [authType, setAuthType] = useState<string | null>(null);
  const [authState, setAuthState] = useState<any>(null);
  const [testResult, setTestResult] = useState<'success' | 'failure' | null>(null);
  
  // Initialize auth state for UI display
  useEffect(() => {
    const checkAuthState = () => {
      const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
      const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
      const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
      const testMode = localStorage.getItem("doge_test_mode") === "true";
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      
      setAuthState({
        passwordVerified,
        pinVerified,
        securityUnlocked,
        testMode,
        testAuthType
      });
      
      // Detect current auth type
      setAuthType(testAuthType || null);
      
      // Check if test passed
      if (passwordVerified && pinVerified && securityUnlocked) {
        setTestResult('success');
      } else if ((testAuthType === "two_factor" && (passwordVerified || pinVerified)) || 
                 (testAuthType === "password" && passwordVerified) ||
                 (testAuthType === "pin" && pinVerified)) {
        // If partial auth completed
        setTestResult(null);
      } else {
        setTestResult(null);
      }
    };
    
    // Check immediately and then set up interval
    checkAuthState();
    const interval = setInterval(checkAuthState, 1000);
    
    return () => clearInterval(interval);
  }, []);
  
  // Handle unlock callback
  const handleUnlock = () => {
    setShowAuth(false);
    setTestResult('success');
  };
  
  // Start password-only test
  const startPasswordTest = () => {
    // Clear current auth state
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    
    // Set up test mode
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "password");
    
    // Show auth screen
    setAuthType("password");
    setShowAuth(true);
    setTestResult(null);
  };
  
  // Start PIN-only test
  const startPINTest = () => {
    // Clear current auth state
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    
    // Set up test mode
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "pin");
    
    // Show auth screen
    setAuthType("pin");
    setShowAuth(true);
    setTestResult(null);
  };
  
  // Start two-factor test
  const startTwoFactorTest = () => {
    // First reset the test
    window.resetTwoFactorTest();
    
    // Set up test environment
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_test_auth_type", "two_factor");
    
    // Show auth screen
    setAuthType("two_factor");
    setShowAuth(true);
    setTestResult(null);
  };
  
  // Auto-fix auth issues
  const autoFixAuth = () => {
    window.fix2FA();
  };
  
  // Cancel test
  const cancelTest = () => {
    setShowAuth(false);
  };
  
  return (
    <div className="container p-4 max-w-4xl mx-auto">
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Authentication Testing Panel</CardTitle>
          <CardDescription>
            Test different authentication methods for the DogeWallet application
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="two-factor">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="two-factor">Two-Factor Auth</TabsTrigger>
              <TabsTrigger value="password">Password-Only</TabsTrigger>
              <TabsTrigger value="pin">PIN-Only</TabsTrigger>
            </TabsList>
            
            <TabsContent value="two-factor" className="space-y-4">
              <Alert>
                <AlertTitle>Two-Factor Authentication Test</AlertTitle>
                <AlertDescription>
                  This test requires both password and PIN verification to unlock the wallet.
                  <ul className="mt-2 ml-6 list-disc">
                    <li>Password: <strong>DOGECOIN</strong></li>
                    <li>PIN: <strong>4269</strong></li>
                  </ul>
                </AlertDescription>
              </Alert>
              
              <div className="flex gap-4">
                <Button onClick={startTwoFactorTest}>Test Two-Factor Protection</Button>
                <Button variant="outline" onClick={autoFixAuth}>Auto-Fix Auth Issues</Button>
              </div>
            </TabsContent>
            
            <TabsContent value="password" className="space-y-4">
              <Alert>
                <AlertTitle>Password-Only Authentication Test</AlertTitle>
                <AlertDescription>
                  This test requires only a password to unlock the wallet.
                  <ul className="mt-2 ml-6 list-disc">
                    <li>Password: <strong>DOGECOIN</strong></li>
                  </ul>
                </AlertDescription>
              </Alert>
              
              <Button onClick={startPasswordTest}>Test Password Protection</Button>
            </TabsContent>
            
            <TabsContent value="pin" className="space-y-4">
              <Alert>
                <AlertTitle>PIN-Only Authentication Test</AlertTitle>
                <AlertDescription>
                  This test requires only a PIN to unlock the wallet.
                  <ul className="mt-2 ml-6 list-disc">
                    <li>PIN: <strong>4269</strong></li>
                  </ul>
                </AlertDescription>
              </Alert>
              
              <Button onClick={startPINTest}>Test PIN Protection</Button>
            </TabsContent>
          </Tabs>
        </CardContent>
        
        <CardFooter>
          {testResult === 'success' && (
            <Alert className="bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800 w-full">
              <AlertTitle>Test Passed ✓</AlertTitle>
              <AlertDescription>
                Authentication completed successfully! All verification flags have been set.
              </AlertDescription>
            </Alert>
          )}
        </CardFooter>
      </Card>
      
      {/* Show authentication screen during tests */}
      {showAuth && (
        <PasswordProtectionScreen
          onUnlock={handleUnlock}
          onCancel={cancelTest}
          reason={
            authType === "two_factor" ? "two_factor_test" :
            authType === "password" ? "password_test" :
            authType === "pin" ? "pin_test" : "startup"
          }
          initialTab={authType === "password" ? "password" : authType === "pin" ? "pin" : undefined}
        />
      )}
      
      {/* Authentication state debug panel */}
      <Card>
        <CardHeader>
          <CardTitle>Authentication Debug Tools</CardTitle>
          <CardDescription>
            Troubleshoot authentication problems with these utilities
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <AuthTestPanel />
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthTestPage;