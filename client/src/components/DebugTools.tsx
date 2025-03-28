import React, { useState, useEffect } from 'react';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardDescription, 
  CardContent, 
  CardFooter 
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { 
  AlertCircle, 
  CheckCircle, 
  Key, 
  Lock, 
  Unlock, 
  RefreshCw, 
  Shield, 
  ShieldOff 
} from 'lucide-react';

/**
 * Authentication Debug Panel
 * Provides UI controls for debugging the two-factor authentication flow
 */
export function AuthDebugPanel() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [passwordVerified, setPasswordVerified] = useState(false);
  const [pinVerified, setPinVerified] = useState(false);
  const [securityUnlocked, setSecurityUnlocked] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const [testAuthType, setTestAuthType] = useState<string | null>(null);
  const [passwordProtection, setPasswordProtection] = useState(false);
  const [pinProtection, setPinProtection] = useState(false);
  const [securityBypass, setSecurityBypass] = useState(false);
  const [originalSettingsAvailable, setOriginalSettingsAvailable] = useState(false);

  // Load initial state on component mount
  useEffect(() => {
    updateStateFromLocalStorage();
  }, []);

  // Function to update component state from localStorage
  const updateStateFromLocalStorage = () => {
    try {
      // Get security settings
      const securitySettings = JSON.parse(localStorage.getItem('doge_security_settings') || '{}');
      
      // Update state values
      setLoggedIn(localStorage.getItem('doge_logged_in') === 'true');
      setPasswordVerified(localStorage.getItem('doge_password_verified') === 'true');
      setPinVerified(localStorage.getItem('doge_pin_verified') === 'true');
      setSecurityUnlocked(localStorage.getItem('doge_security_unlocked') === 'true');
      setTestMode(localStorage.getItem('doge_test_mode') === 'true');
      setTestAuthType(localStorage.getItem('doge_test_auth_type'));
      setPasswordProtection(securitySettings.passwordProtection === true);
      setPinProtection(securitySettings.pinProtection === true);
      setSecurityBypass(!securitySettings.passwordProtection && !securitySettings.pinProtection);
      setOriginalSettingsAvailable(!!localStorage.getItem('doge_original_security_settings'));
    } catch (e) {
      console.error('Error updating debug panel state:', e);
    }
  };

  // Function to call fix2FA with visual feedback
  const handleFix2FA = () => {
    if (typeof window.fix2FA === 'function') {
      try {
        window.fix2FA();
        toast({
          title: "Authentication Fixed",
          description: "All authentication flags have been set and security has been temporarily disabled.",
        });
      } catch (e) {
        console.error('Error in fix2FA:', e);
        toast({
          title: "Error Fixing Authentication",
          description: "Check console for details.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "Function Not Available",
        description: "fix2FA function not found in window object.",
        variant: "destructive"
      });
    }
  };

  // Function to call forceUnlock with visual feedback
  const handleForceUnlock = () => {
    if (typeof window.forceUnlock === 'function') {
      try {
        window.forceUnlock();
        toast({
          title: "Force Unlock Applied",
          description: "Security bypass has been activated. Security protections temporarily disabled.",
        });
      } catch (e) {
        console.error('Error in forceUnlock:', e);
        toast({
          title: "Error Applying Force Unlock",
          description: "Check console for details.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "Function Not Available",
        description: "forceUnlock function not found in window object.",
        variant: "destructive"
      });
    }
  };

  // Function to call resetTwoFactorTest with visual feedback
  const handleResetTwoFactorTest = () => {
    if (typeof window.resetTwoFactorTest === 'function') {
      try {
        window.resetTwoFactorTest();
        toast({
          title: "Two-Factor Test Reset",
          description: "Test state has been reset. You must now verify both password and PIN.",
        });
      } catch (e) {
        console.error('Error in resetTwoFactorTest:', e);
        toast({
          title: "Error Resetting Two-Factor Test",
          description: "Check console for details.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "Function Not Available",
        description: "resetTwoFactorTest function not found in window object.",
        variant: "destructive"
      });
    }
  };

  // Function to call restoreSecuritySettings with visual feedback  
  const handleRestoreSecurity = () => {
    if (typeof window.restoreSecuritySettings === 'function') {
      try {
        window.restoreSecuritySettings();
        toast({
          title: "Security Settings Restored",
          description: "Original security settings have been restored.",
        });
      } catch (e) {
        console.error('Error in restoreSecuritySettings:', e);
        toast({
          title: "Error Restoring Security Settings",
          description: "Check console for details.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "Function Not Available",
        description: "restoreSecuritySettings function not found in window object.",
        variant: "destructive"
      });
    }
  };

  // Function to show current state
  const handleLogState = () => {
    if (typeof window.logStorageState === 'function') {
      try {
        const state = window.logStorageState();
        updateStateFromLocalStorage();
        toast({
          title: "Auth State Logged",
          description: "Current authentication state has been logged to console.",
        });
      } catch (e) {
        console.error('Error in logStorageState:', e);
        toast({
          title: "Error Logging State",
          description: "Check console for details.",
          variant: "destructive"
        });
      }
    } else {
      toast({
        title: "Function Not Available",
        description: "logStorageState function not found in window object.",
        variant: "destructive"
      });
    }
  };

  return (
    <Card className="w-full max-w-lg mx-auto my-4 border-2 border-amber-500">
      <CardHeader className="bg-amber-100">
        <CardTitle className="flex items-center">
          <Key className="mr-2 h-5 w-5" />
          Authentication Debug Tools
        </CardTitle>
        <CardDescription>
          Troubleshoot two-factor authentication problems with these utilities
        </CardDescription>
      </CardHeader>
      
      <CardContent className="pt-4">
        <Tabs defaultValue="status">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="status">Authentication Status</TabsTrigger>
            <TabsTrigger value="actions">Debug Actions</TabsTrigger>
          </TabsList>
          
          <TabsContent value="status" className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2">
                <Badge variant={loggedIn ? "default" : "destructive"}>
                  {loggedIn ? "Logged In" : "Not Logged In"}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge variant={securityUnlocked ? "default" : "destructive"}>
                  {securityUnlocked ? "Security Unlocked" : "Security Locked"}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge variant={passwordVerified ? "default" : "outline"}>
                  {passwordVerified ? "Password Verified" : "Password Not Verified"}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge variant={pinVerified ? "default" : "outline"}>
                  {pinVerified ? "PIN Verified" : "PIN Not Verified"}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge variant={testMode ? "default" : "outline"}>
                  {testMode ? "In Test Mode" : "Not In Test Mode"}
                </Badge>
              </div>
              
              <div className="flex items-center gap-2">
                <Badge variant={testAuthType ? "default" : "outline"}>
                  {testAuthType || "No Test Auth Type"}
                </Badge>
              </div>
            </div>
            
            <div className="border-t pt-4">
              <h3 className="font-semibold mb-2">Protection Status:</h3>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center gap-2">
                  {passwordProtection ? 
                    <CheckCircle className="h-4 w-4 text-green-500" /> : 
                    <AlertCircle className="h-4 w-4 text-orange-500" />}
                  <span>Password Protection: {passwordProtection ? "Active" : "Inactive"}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  {pinProtection ? 
                    <CheckCircle className="h-4 w-4 text-green-500" /> : 
                    <AlertCircle className="h-4 w-4 text-orange-500" />}
                  <span>PIN Protection: {pinProtection ? "Active" : "Inactive"}</span>
                </div>
                
                <div className="flex items-center gap-2 col-span-2">
                  {securityBypass ? 
                    <ShieldOff className="h-4 w-4 text-red-500" /> : 
                    <Shield className="h-4 w-4 text-green-500" />}
                  <span>Security Status: {securityBypass ? "In Bypass Mode" : "Normal Operation"}</span>
                </div>
                
                {securityBypass && (
                  <div className="flex items-center gap-2 col-span-2">
                    {originalSettingsAvailable ? 
                      <CheckCircle className="h-4 w-4 text-green-500" /> : 
                      <AlertCircle className="h-4 w-4 text-red-500" />}
                    <span>Backup: {originalSettingsAvailable ? "Original settings available to restore" : "No original settings found"}</span>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="actions" className="pt-4">
            <div className="grid grid-cols-2 gap-4">
              <Button onClick={handleFix2FA} className="flex items-center">
                <Key className="mr-2 h-4 w-4" />
                Fix 2FA
              </Button>
              
              <Button onClick={handleForceUnlock} variant="outline" className="flex items-center">
                <Unlock className="mr-2 h-4 w-4" />
                Force Unlock
              </Button>
              
              <Button onClick={handleResetTwoFactorTest} variant="outline" className="flex items-center">
                <RefreshCw className="mr-2 h-4 w-4" />
                Reset Test
              </Button>
              
              <Button 
                onClick={handleRestoreSecurity} 
                disabled={!originalSettingsAvailable}
                variant={originalSettingsAvailable ? "outline" : "ghost"} 
                className="flex items-center"
              >
                <Shield className="mr-2 h-4 w-4" />
                Restore Security
              </Button>
              
              {/* Special PIN verification button for PIN test mode */}
              {testAuthType === 'pin' && !securityUnlocked && (
                <Button 
                  onClick={() => {
                    // Simple PIN verification for PIN test mode
                    localStorage.setItem('doge_pin_verified', 'true');
                    localStorage.setItem('doge_password_verified', 'true');
                    localStorage.setItem('doge_security_unlocked', 'true');
                    localStorage.setItem('doge_logged_in', 'true');
                    
                    // Force synchronous updates
                    localStorage.getItem('doge_security_unlocked');
                    
                    // Import & run fix2FA
                    import('../fix-2fa-auth').then(module => {
                      module.fix2FA();
                      
                      // Refresh state
                      updateStateFromLocalStorage();
                      
                      // Show toast
                      toast({
                        title: "PIN Verified",
                        description: "PIN verification and unlock successful!",
                      });
                      
                      // Reload page after a short delay
                      setTimeout(() => {
                        window.location.reload();
                      }, 500);
                    }).catch(error => {
                      console.error("Error importing fix-2fa-auth module:", error);
                    });
                  }} 
                  variant="default" 
                  className="flex items-center col-span-2 bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Quick PIN Verify (4269)
                </Button>
              )}
            </div>
            
            <div className="mt-4 text-sm text-muted-foreground">
              <p>Use the functions above to fix common authentication issues:</p>
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li><strong>Fix 2FA</strong>: Sets all authentication flags and temporarily disables security</li>
                <li><strong>Force Unlock</strong>: Emergency bypass that disables security completely</li>
                <li><strong>Reset Test</strong>: Resets test state for fresh testing of two-factor auth</li>
                <li><strong>Restore Security</strong>: Restores original security settings after using bypass</li>
                {testAuthType === 'pin' && !securityUnlocked && (
                  <li><strong>Quick PIN Verify</strong>: Automatically enters the test PIN code (4269) and unlocks the wallet</li>
                )}
              </ul>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
      
      <CardFooter className="flex justify-between">
        <Button variant="outline" size="sm" onClick={updateStateFromLocalStorage}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
        
        <Button variant="outline" size="sm" onClick={handleLogState}>
          Log State to Console
        </Button>
      </CardFooter>
    </Card>
  );
}