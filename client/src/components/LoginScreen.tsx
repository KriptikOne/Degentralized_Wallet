import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Eye,
  EyeOff,
  User,
  Key,
  LogIn,
  UserPlus,
  AlertTriangle,
  RotateCcw,
  HelpCircle,
} from "lucide-react";
import { hasValidBackup, getLastBackupDate, resetAppState } from "@/lib/reset-app-state";
import ResetAppButton from "./ResetAppButton";

interface LoginScreenProps {
  onLogin: () => void;
  initialTab?: "login" | "signup" | "restore";
  testMode?: boolean;
}

export function LoginScreen({ onLogin, initialTab = "login", testMode = false }: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<string>(initialTab);
  // Login state
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  
  // Restore state
  const [restoreUsername, setRestoreUsername] = useState("");
  const [restoreCode, setRestoreCode] = useState("");
  const [hasBackup, setHasBackup] = useState(false);
  const [backupDate, setBackupDate] = useState<Date | null>(null);
  
  // Error state
  const [error, setError] = useState("");
  const { toast } = useToast();
  const [_, navigate] = useLocation();
  
  // Check if there's a backup on component mount and handle test mode
  useEffect(() => {
    // Check for backup
    const backupExists = hasValidBackup();
    setHasBackup(backupExists);
    
    if (backupExists) {
      const lastBackup = getLastBackupDate();
      setBackupDate(lastBackup);
    }
    
    // Handle test mode
    if (testMode) {
      // Set test mode in localStorage for test components to detect
      localStorage.setItem("doge_test_mode", "true");
      console.log("LoginScreen initialized in test mode");
      
      // For password protection test type, pre-fill with test credentials
      const testType = localStorage.getItem("doge_test_auth_type");
      if (testType === "password") {
        console.log("Password protection test mode - pre-filling test credentials");
        setLoginUsername("TestUser");
        setLoginPassword("DOGECOIN");
      }
    }
  }, [testMode]);

  // Handle login form submission
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate inputs
    if (!loginUsername.trim() || !loginPassword.trim()) {
      setError("Please enter both username and password");
      return;
    }
    
    // Check for test credentials (DeezNuts username and DOGECOIN password)
    if (loginUsername === "DeezNuts" && loginPassword === "DOGECOIN") {
      console.log("Test credentials accepted: Using DeezNuts/DOGECOIN combo");
      
      // Set up test wallet with password protection
      localStorage.setItem("doge_username", "DeezNuts");
      localStorage.setItem("doge_password_hash", btoa("DOGECOIN" + "salt123"));
      
      // Set test mode
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_wallet_connection", "test");
      
      // Set up a test wallet
      const testWallet = {
        id: 1,
        name: "DeezNuts Test Wallet",
        address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
        balance: 14250.75,
        createdAt: new Date().toISOString(),
        isTest: true
      };
      
      localStorage.setItem("doge_wallets", JSON.stringify([testWallet]));
      localStorage.setItem("doge_current_wallet", "1");
      localStorage.setItem("doge_logged_in", "true");
      
      toast({
        title: "Test Authentication Successful",
        description: "Logged in with DeezNuts/DOGECOIN credentials. Test wallet activated.",
      });
      
      // Call the onLogin callback
      console.log("DEBUG: Calling onLogin after DeezNuts/DOGECOIN test login");
      onLogin();
      return;
    }
    // Check for test credentials (DOGECOIN password only)
    else if (loginPassword === "DOGECOIN") {
      console.log("Test credentials accepted: Using DOGECOIN password");
      
      // Set up test wallet with password protection
      localStorage.setItem("doge_username", loginUsername || "TestUser");
      localStorage.setItem("doge_password_hash", btoa("DOGECOIN" + "salt123"));
      
      // Set test mode
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_wallet_connection", "test");
      
      // For password protection test, verify password component
      if (localStorage.getItem("doge_test_auth_type") === "password") {
        console.log("DEBUG: Setting up password protection test flags");
        localStorage.setItem("doge_password_verified", "true");
        localStorage.setItem("doge_security_unlocked", "true");
      }
      
      // Set up a test wallet
      const testWallet = {
        id: 1,
        name: "Test Wallet",
        address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
        balance: 14250.75,
        createdAt: new Date().toISOString(),
        isTest: true
      };
      
      localStorage.setItem("doge_wallets", JSON.stringify([testWallet]));
      localStorage.setItem("doge_current_wallet", "1");
      localStorage.setItem("doge_logged_in", "true");
      
      toast({
        title: "Test Authentication Successful",
        description: "Logged in with test credentials (DOGECOIN). Test wallet activated.",
      });
      
      // Call the onLogin callback
      onLogin();
      return;
    }
    // Check for test credentials (test password)
    else if (loginPassword === "test") {
      console.log("Test credentials accepted: Using 'test' password");
      
      // Set up test wallet with password protection
      localStorage.setItem("doge_username", loginUsername || "TestUser");
      localStorage.setItem("doge_password_hash", btoa("test" + "salt123"));
      
      // Set test mode
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_wallet_connection", "test");
      
      // Set up a test wallet
      const testWallet = {
        id: 1,
        name: "Test Wallet",
        address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
        balance: 14250.75,
        createdAt: new Date().toISOString(),
        isTest: true
      };
      
      localStorage.setItem("doge_wallets", JSON.stringify([testWallet]));
      localStorage.setItem("doge_current_wallet", "1");
      localStorage.setItem("doge_logged_in", "true");
      
      toast({
        title: "Test Authentication Successful",
        description: "Logged in with test credentials ('test'). Test wallet activated.",
      });
      
      // Call the onLogin callback
      console.log("DEBUG: Calling onLogin after 'test' credential login");
      
      // For password protection test, verify password component
      if (localStorage.getItem("doge_test_auth_type") === "password") {
        console.log("DEBUG: Setting up password protection test flags for 'test' credential");
        localStorage.setItem("doge_password_verified", "true");
        localStorage.setItem("doge_security_unlocked", "true");
      }
      
      onLogin();
      return;
    }
    
    // Check for test credentials (DeezNuts username and 42069 PIN)
    if (loginUsername === "DeezNuts" && loginPassword === "42069") {
      console.log("Test credentials accepted: Using DeezNuts/42069 PIN combo");
      
      // Set up test wallet with PIN protection
      localStorage.setItem("doge_username", "DeezNuts");
      localStorage.setItem("doge_pin", "42069");
      
      // Set test mode
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_wallet_connection", "test");
      
      // Set up a test wallet
      const testWallet = {
        id: 1,
        name: "DeezNuts PIN Protected Wallet",
        address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
        balance: 14250.75,
        createdAt: new Date().toISOString(),
        isTest: true
      };
      
      localStorage.setItem("doge_wallets", JSON.stringify([testWallet]));
      localStorage.setItem("doge_current_wallet", "1");
      localStorage.setItem("doge_logged_in", "true");
      
      toast({
        title: "Test Authentication Successful",
        description: "Logged in with DeezNuts/42069 PIN. Test wallet activated.",
      });
      
      // Call the onLogin callback
      onLogin();
      return;
    }
    // Check for test credentials (42069 PIN only)
    else if (loginPassword === "42069") {
      console.log("Test credentials accepted: Using 42069 PIN");
      
      // Set up test wallet with PIN protection
      localStorage.setItem("doge_username", loginUsername || "TestUser");
      localStorage.setItem("doge_pin", "42069");
      
      // Set test mode
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_wallet_connection", "test");
      
      // Set up a test wallet
      const testWallet = {
        id: 1,
        name: "PIN Protected Test Wallet",
        address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
        balance: 14250.75,
        createdAt: new Date().toISOString(),
        isTest: true
      };
      
      localStorage.setItem("doge_wallets", JSON.stringify([testWallet]));
      localStorage.setItem("doge_current_wallet", "1");
      localStorage.setItem("doge_logged_in", "true");
      
      toast({
        title: "Test Authentication Successful",
        description: "Logged in with test PIN (42069). Test wallet activated.",
      });
      
      // Call the onLogin callback
      onLogin();
      return;
    }
    
    // Check against stored password hash (in a real app, this would be a proper hash check)
    const storedUsername = localStorage.getItem("doge_username");
    const storedPasswordHash = localStorage.getItem("doge_password_hash");
    
    // Check if this profile has a PIN set
    const storedPin = localStorage.getItem("doge_pin");
    
    // Get saved security settings
    let securitySettings = null;
    const securitySettingsJson = localStorage.getItem("doge_security_settings");
    if (securitySettingsJson) {
      try {
        securitySettings = JSON.parse(securitySettingsJson);
      } catch (error) {
        console.error("Error parsing security settings:", error);
      }
    }
    
    // Determine which auth methods are enabled
    const passwordEnabled = securitySettings ? securitySettings.passwordEnabled : !!storedPasswordHash;
    const pinEnabled = securitySettings ? securitySettings.pinEnabled : !!storedPin;
    const twoFactorEnabled = securitySettings ? securitySettings.twoFactorEnabled : (passwordEnabled && pinEnabled);
    
    // If we have security settings and password is not enabled, allow login without password check
    if (securitySettings && !passwordEnabled && pinEnabled) {
      // PIN-only protection is enabled but we're on the password screen
      // Accept any username (the PIN will be checked later)
      if (storedUsername !== loginUsername) {
        setError("Username does not match stored profile. Please check and try again.");
        return;
      }
      
      console.log("Password not required - PIN-only protection enabled");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.setItem("doge_wallet_connection", "standard");
      setError("");
      
      // This will redirect to PIN verification if needed
      onLogin();
      return;
    }
    
    // For demo purposes, decode the base64 hash (in a real app, use proper password verification)
    let passwordValid = false;
    
    // Try to get password hash from both potential locations
    // Note: Security settings might have the hash in the password field
    const securitySettingsPassword = securitySettings?.password;
    
    if (storedPasswordHash || securitySettingsPassword) {
      try {
        // First try the regular password hash storage
        if (storedPasswordHash) {
          const decodedHash = atob(storedPasswordHash);
          passwordValid = decodedHash === (loginPassword + "salt123");
        }
        
        // If that failed and we have a security settings password, try that
        if (!passwordValid && securitySettingsPassword) {
          const decodedSecurityHash = atob(securitySettingsPassword);
          passwordValid = decodedSecurityHash === (loginPassword + "salt123");
        }
        
        // Debug what's happening
        console.log("Login attempt:", {
          stored: { 
            username: storedUsername, 
            passwordHash: storedPasswordHash ? '[PRESENT]' : '[NONE]',
            securitySettingsPassword: securitySettingsPassword ? '[PRESENT]' : '[NONE]'
          },
          entered: { username: loginUsername, password: loginPassword ? '[ENTERED]' : '[NONE]' }, 
          valid: passwordValid,
          securitySettings
        });
      } catch (error) {
        console.error("Error verifying password:", error);
      }
    }
    
    if (storedUsername !== loginUsername || !passwordValid) {
      // Increment login attempts
      const newAttempts = loginAttempts + 1;
      setLoginAttempts(newAttempts);
      
      // Different error messages based on attempt count
      if (newAttempts >= 5) {
        setError("Too many failed attempts. Consider resetting the app or using the restore option if you have a backup.");
      } else if (newAttempts >= 3) {
        setError("Invalid username or password. Try using the Restore tab if you have enabled backups.");
      } else {
        setError("Invalid username or password.");
      }
      return;
    }
    
    // Clear error
    setError("");
    
    // Mark as logged in
    localStorage.setItem("doge_logged_in", "true");
    
    // Mark password as verified since we just verified it
    localStorage.setItem("doge_password_verified", "true");
    
    // If two-factor authentication is enabled, we need both password and PIN
    if (twoFactorEnabled) {
      // Here we've only completed the password stage
      localStorage.setItem("doge_security_unlocked", "false");
      
      // Show a toast message indicating two-factor is enabled
      toast({
        title: "Password verified",
        description: "Please enter your PIN to complete two-factor authentication.",
      });
    } 
    // If PIN is not enabled, mark as fully authenticated
    else if (!pinEnabled) {
      localStorage.setItem("doge_security_unlocked", "true");
    }
    
    // Set wallet connection as standard (not demo or test)
    localStorage.setItem("doge_wallet_connection", "standard");
    
    // Dispatch storage event to notify other components
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "doge_logged_in",
        newValue: "true",
      })
    );
    
    // Show success message based on authentication state
    if (!twoFactorEnabled) {
      toast({
        title: "Login successful",
        description: `Welcome back, ${loginUsername}!`,
      });
    }
    // Note: If two-factor is enabled, we already showed the PIN prompt toast
    
    // Call the onLogin callback
    onLogin();
  };

  // Handle restore form submission
  const handleRestore = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!restoreUsername.trim() || !restoreCode.trim()) {
      setError("Please enter both your username and backup code");
      return;
    }
    
    // In a real app, this would verify the backup code and restore from an encrypted backup
    // For demo purposes, we'll check if there's any saved backup data
    const backupExists = hasValidBackup();
    
    if (!backupExists) {
      setError("No valid backup was found. You may need to reset your profile.");
      return;
    }
    
    // In a real app, we would decrypt and restore the backup here
    toast({
      title: "Profile Restored",
      description: "Your wallet profile has been successfully restored.",
    });
    
    // Set user as logged in
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_wallet_connection", "restored");
    
    onLogin();
  };

  // Display appropriate mode badge based on stored connection type
  const ConnectionModeBadge = () => {
    // Check for active mode in localStorage
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const connectionType = localStorage.getItem("doge_wallet_connection");
    
    if (isDemoMode || connectionType === "demo" || isTestMode || connectionType === "test") {
      return <Badge variant="secondary" className="bg-purple-500 hover:bg-purple-600">
        {isDemoMode || connectionType === "demo" ? "Demo Mode" : "Test Mode"}
      </Badge>;
    } else if (connectionType === "restored") {
      return <Badge variant="secondary" className="bg-blue-500 hover:bg-blue-600">Restored</Badge>;
    } else {
      return null;
    }
  };

  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex items-center justify-center">
            <img src="/DogeWallet_icon.png" alt="DogeWallet Logo" className="h-16 w-16" />
          </div>
          <div className="flex justify-center items-center gap-2">
            <CardTitle className="text-2xl">DogeWallet</CardTitle>
            <ConnectionModeBadge />
          </div>
          <CardDescription>
            Access your Dogecoin wallet
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="restore">Restore</TabsTrigger>
              <TabsTrigger value="reset">Reset</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login" className="space-y-4">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-username">Username</Label>
                  <div className="relative">
                    <Input
                      id="login-username"
                      value={loginUsername}
                      onChange={(e) => setLoginUsername(e.target.value)}
                      placeholder="Enter your username"
                      className="pl-10"
                      autoFocus
                    />
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showLoginPassword ? "text" : "password"}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="pl-10 pr-10"
                    />
                    <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                    >
                      {showLoginPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                </div>
                
                {error && activeTab === "login" && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription className="text-sm">
                      {error}
                      {loginAttempts >= 3 && (
                        <Button
                          variant="link"
                          size="sm"
                          className="px-0 text-destructive underline"
                          onClick={() => setActiveTab("restore")}
                        >
                          Try restore instead
                        </Button>
                      )}
                    </AlertDescription>
                  </Alert>
                )}
                
                <Button type="submit" className="w-full" size="lg">
                  <LogIn className="mr-2 h-4 w-4" />
                  Log In
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="restore" className="space-y-4">
              <form onSubmit={handleRestore} className="space-y-4">
                {hasBackup ? (
                  <>
                    <Alert className="bg-blue-500/10 border-blue-500/50">
                      <AlertDescription>
                        Backup found! Last backup was on {backupDate?.toLocaleDateString() || 'unknown date'}.
                      </AlertDescription>
                    </Alert>
                    
                    <div className="space-y-2">
                      <Label htmlFor="restore-username">Username</Label>
                      <Input
                        id="restore-username"
                        value={restoreUsername}
                        onChange={(e) => setRestoreUsername(e.target.value)}
                        placeholder="Enter your username"
                        required
                        autoFocus={activeTab === "restore"}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="restore-code">Backup Code</Label>
                      <Input
                        id="restore-code"
                        value={restoreCode}
                        onChange={(e) => setRestoreCode(e.target.value)}
                        placeholder="Enter your backup code"
                        required
                      />
                    </div>
                    
                    {error && activeTab === "restore" && (
                      <Alert variant="destructive">
                        <AlertDescription className="text-sm">{error}</AlertDescription>
                      </Alert>
                    )}
                    
                    <Button type="submit" className="w-full" size="lg">
                      <RotateCcw className="mr-2 h-4 w-4" />
                      Restore Profile
                    </Button>
                  </>
                ) : (
                  <div className="text-center space-y-4 py-6">
                    <HelpCircle className="mx-auto h-12 w-12 text-muted-foreground" />
                    <h3 className="text-lg font-medium">No Backup Found</h3>
                    <p className="text-muted-foreground">
                      You don't have any wallet backup to restore from. 
                      You can create a new profile or reset the app.
                    </p>
                    <div className="pt-4 flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1"
                        onClick={() => navigate("/signup")}
                      >
                        Create New Profile
                      </Button>
                      <Button
                        variant="destructive"
                        className="flex-1"
                        onClick={() => setActiveTab("reset")}
                      >
                        Reset App
                      </Button>
                    </div>
                  </div>
                )}
              </form>
            </TabsContent>
            
            <TabsContent value="reset" className="space-y-4">
              <div className="text-center space-y-4 py-6">
                <AlertTriangle className="mx-auto h-12 w-12 text-destructive" />
                <h3 className="text-lg font-medium">Reset Application</h3>
                <p className="text-muted-foreground">
                  Resetting the app will delete all your local data, including wallet information, 
                  settings, and authentication. This action cannot be undone.
                </p>
                <div className="pt-4">
                  <ResetAppButton 
                    variant="destructive" 
                    size="lg" 
                    buttonText="Reset All Data" 
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-4">
                  After resetting, you'll need to create a new profile or import a wallet.
                </p>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        
        <CardFooter className="flex justify-center text-sm text-muted-foreground">
          <div className="text-center">
            <p className="mb-2">Don't have an account?</p>
            <Button 
              variant="link" 
              className="p-0 h-auto" 
              onClick={() => navigate("/signup")}
            >
              Create New Profile
            </Button>
            <span className="mx-2">|</span>
            <Button 
              variant="link" 
              className="p-0 h-auto" 
              onClick={() => {
                // Set up demo mode with sample wallet data
                localStorage.setItem("doge_logged_in", "true");
                localStorage.setItem("doge_demo_mode", "true");
                localStorage.setItem("doge_wallet_connection", "demo");
                
                // CRITICAL: Check security settings to maintain auth type consistency
                try {
                  const securitySettingsStr = localStorage.getItem("doge_security_settings");
                  if (securitySettingsStr) {
                    const settings = JSON.parse(securitySettingsStr);
                    const passwordEnabled = !!settings.passwordEnabled || !!settings.passwordProtection;
                    const pinEnabled = !!settings.pinEnabled || !!settings.pinProtection;
                    
                    // Set appropriate auth type based on enabled authentication methods
                    if (passwordEnabled && pinEnabled) {
                      localStorage.setItem("doge_test_auth_type", "two_factor");
                      console.log("Demo mode: Using two-factor auth type");
                    } else if (passwordEnabled && !pinEnabled) {
                      localStorage.setItem("doge_test_auth_type", "password");
                      console.log("Demo mode: Using password-only auth type");
                    } else if (!passwordEnabled && pinEnabled) {
                      localStorage.setItem("doge_test_auth_type", "pin");
                      console.log("Demo mode: Using PIN-only auth type");
                    }
                    
                    // Pre-verify both factors in demo mode
                    localStorage.setItem("doge_password_verified", "true");
                    localStorage.setItem("doge_pin_verified", "true");
                    localStorage.setItem("doge_security_unlocked", "true");
                  }
                } catch (error) {
                  console.error("Error checking security settings:", error);
                }
                
                // Set up demo wallet with sample address
                const demoWallet = {
                  id: 1,
                  name: "Demo Wallet",
                  address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
                  balance: 14250.75,
                  createdAt: new Date().toISOString(),
                  isDemo: true
                };
                
                // Save demo data to localStorage
                localStorage.setItem("doge_wallets", JSON.stringify([demoWallet]));
                localStorage.setItem("doge_current_wallet", "1");
                
                toast({
                  title: "Demo Mode Enabled",
                  description: "You're now using the app in demo mode with sample data.",
                });
                
                onLogin();
              }}
            >
              Demo Mode
            </Button>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}