import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { 
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Info, Lock, Key, Shield, Eye, EyeOff } from "lucide-react";
import { Separator } from "@/components/ui/separator";

interface SecuritySettings {
  passwordProtection: boolean;
  pinProtection: boolean;
  password?: string;
  pin?: string;
  requireOnStartup: boolean;
  requireForTransactions: boolean;
  inactivityTimeout: number; // In minutes
  useFingerprint?: boolean;  // For mobile support
}

const DEFAULT_SECURITY_SETTINGS: SecuritySettings = {
  passwordProtection: false,
  pinProtection: false,
  requireOnStartup: true,
  requireForTransactions: true,
  inactivityTimeout: 5, // 5 minutes default
  useFingerprint: false
};

export function PasswordProtectionSettings() {
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>(DEFAULT_SECURITY_SETTINGS);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [pinError, setPinError] = useState("");
  const { toast } = useToast();

  // Load security settings from localStorage
  useEffect(() => {
    const savedSettings = localStorage.getItem("doge_security_settings");
    if (savedSettings) {
      try {
        const parsedSettings = JSON.parse(savedSettings);
        setSecuritySettings({
          ...DEFAULT_SECURITY_SETTINGS,
          ...parsedSettings
        });
      } catch (e) {
        console.error("Error parsing security settings:", e);
        setSecuritySettings(DEFAULT_SECURITY_SETTINGS);
      }
    }
  }, []);

  // Save security settings to localStorage
  const saveSettings = () => {
    localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
    // Dispatch storage event to notify other components
    window.dispatchEvent(new StorageEvent("storage", {
      key: "doge_security_settings",
      newValue: JSON.stringify(securitySettings)
    }));
    
    toast({
      title: "Security settings saved",
      description: "Your security preferences have been updated",
      variant: "default"
    });
  };

  // Handle password save
  const handleSavePassword = () => {
    // Validate password
    if (newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match");
      return;
    }
    
    setPasswordError("");
    
    // Update security settings
    setSecuritySettings({
      ...securitySettings,
      passwordProtection: true,
      password: newPassword
    });
    
    // Clear form
    setNewPassword("");
    setConfirmPassword("");
    
    toast({
      title: "Password set",
      description: "Your wallet is now password protected",
      variant: "default"
    });
    
    // Save settings
    saveSettings();
  };
  
  // Handle PIN save
  const handleSavePin = () => {
    // Validate PIN
    if (newPin.length !== 4 || !/^\d+$/.test(newPin)) {
      setPinError("PIN must be exactly 4 digits");
      return;
    }
    
    if (newPin !== confirmPin) {
      setPinError("PINs do not match");
      return;
    }
    
    setPinError("");
    
    // Update security settings
    setSecuritySettings({
      ...securitySettings,
      pinProtection: true,
      pin: newPin
    });
    
    // Clear form
    setNewPin("");
    setConfirmPin("");
    
    toast({
      title: "PIN set",
      description: "Your wallet is now PIN protected",
      variant: "default"
    });
    
    // Save settings
    saveSettings();
  };
  
  // Handle toggle changes
  const handleToggleChange = (key: keyof SecuritySettings, value: boolean) => {
    setSecuritySettings({
      ...securitySettings,
      [key]: value
    });
    
    // If turning off password protection, clear password
    if (key === "passwordProtection" && !value) {
      setSecuritySettings({
        ...securitySettings,
        passwordProtection: false,
        password: undefined
      });
    }
    
    // If turning off PIN protection, clear PIN
    if (key === "pinProtection" && !value) {
      setSecuritySettings({
        ...securitySettings,
        pinProtection: false,
        pin: undefined
      });
    }
    
    // Save settings
    setTimeout(() => saveSettings(), 100);
  };
  
  // Handle timeout change
  const handleTimeoutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value >= 0) {
      setSecuritySettings({
        ...securitySettings,
        inactivityTimeout: value
      });
    }
  };
  
  return (
    <div className="space-y-6">
      <Tabs defaultValue="password" className="w-full">
        <TabsList className="grid grid-cols-2 mb-4">
          <TabsTrigger value="password">Password</TabsTrigger>
          <TabsTrigger value="pin">PIN</TabsTrigger>
        </TabsList>
        
        <TabsContent value="password" className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              id="password-protection"
              checked={securitySettings.passwordProtection}
              onCheckedChange={(checked) => handleToggleChange("passwordProtection", checked)}
            />
            <Label htmlFor="password-protection" className="font-medium">Enable Password Protection</Label>
          </div>
          <p className="text-sm text-muted-foreground">
            Protect your wallet with a password. You'll need to enter it when performing sensitive operations.
          </p>
          
          {securitySettings.passwordProtection && (
            <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Lock className="h-5 w-5 text-amber-600" />
                  Set Password
                </CardTitle>
                <CardDescription>Create a strong password for your wallet</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                
                {passwordError && (
                  <p className="text-sm text-red-500">{passwordError}</p>
                )}
              </CardContent>
              <CardFooter>
                <Button
                  onClick={handleSavePassword}
                  className="w-full bg-amber-500 hover:bg-amber-600"
                >
                  Save Password
                </Button>
              </CardFooter>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="pin" className="space-y-4">
          <div className="flex items-center space-x-2">
            <Switch
              id="pin-protection"
              checked={securitySettings.pinProtection}
              onCheckedChange={(checked) => handleToggleChange("pinProtection", checked)}
            />
            <Label htmlFor="pin-protection" className="font-medium">Enable PIN Protection</Label>
          </div>
          <p className="text-sm text-muted-foreground">
            Set a 4-digit PIN code for a faster way to access your wallet, ideal for mobile use.
          </p>
          
          {securitySettings.pinProtection && (
            <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Key className="h-5 w-5 text-amber-600" />
                  Set PIN
                </CardTitle>
                <CardDescription>Create a 4-digit PIN for quick access</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-pin">New PIN (4 digits)</Label>
                  <Input
                    id="new-pin"
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/[^0-9]/g, ''))}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="confirm-pin">Confirm PIN</Label>
                  <Input
                    id="confirm-pin"
                    type="password"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={4}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/[^0-9]/g, ''))}
                  />
                </div>
                
                {pinError && (
                  <p className="text-sm text-red-500">{pinError}</p>
                )}
              </CardContent>
              <CardFooter>
                <Button
                  onClick={handleSavePin}
                  className="w-full bg-amber-500 hover:bg-amber-600"
                >
                  Save PIN
                </Button>
              </CardFooter>
            </Card>
          )}
        </TabsContent>
      </Tabs>
      
      <Separator />
      
      <div className="space-y-4">
        <h3 className="text-lg font-medium flex items-center gap-2">
          <Shield className="h-5 w-5 text-amber-500" />
          Security Options
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="require-on-startup" className="text-base">Require on Startup</Label>
              <p className="text-sm text-muted-foreground">Ask for password/PIN when the app is opened</p>
            </div>
            <Switch
              id="require-on-startup"
              checked={securitySettings.requireOnStartup}
              onCheckedChange={(checked) => handleToggleChange("requireOnStartup", checked)}
              disabled={!securitySettings.passwordProtection && !securitySettings.pinProtection}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="require-for-transactions" className="text-base">Secure Transactions</Label>
              <p className="text-sm text-muted-foreground">Require authentication for sending transactions</p>
            </div>
            <Switch
              id="require-for-transactions"
              checked={securitySettings.requireForTransactions}
              onCheckedChange={(checked) => handleToggleChange("requireForTransactions", checked)}
              disabled={!securitySettings.passwordProtection && !securitySettings.pinProtection}
            />
          </div>
          
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="use-fingerprint" className="text-base">Use Biometrics</Label>
              <p className="text-sm text-muted-foreground">Enable fingerprint/face authentication on compatible devices</p>
            </div>
            <Switch
              id="use-fingerprint"
              checked={securitySettings.useFingerprint || false}
              onCheckedChange={(checked) => handleToggleChange("useFingerprint", checked)}
              disabled={!securitySettings.passwordProtection && !securitySettings.pinProtection}
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="inactivity-timeout" className="text-base">Auto-Lock Timeout (minutes)</Label>
            <div className="flex items-center gap-2">
              <Input
                id="inactivity-timeout"
                type="number"
                min={0}
                value={securitySettings.inactivityTimeout}
                onChange={handleTimeoutChange}
                onBlur={saveSettings}
                disabled={!securitySettings.passwordProtection && !securitySettings.pinProtection}
                className="w-20"
              />
              <p className="text-sm text-muted-foreground">minutes of inactivity</p>
            </div>
            <p className="text-sm text-muted-foreground">Lock wallet after period of inactivity (0 to disable)</p>
          </div>
        </div>
      </div>
      
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md p-4 flex gap-3">
        <Info className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700 dark:text-blue-300">
          <p className="font-medium">Security Best Practices</p>
          <ul className="mt-1 space-y-1 list-disc list-inside">
            <li>Use a unique password that you don't use elsewhere</li>
            <li>Enable both password and PIN for maximum security</li>
            <li>Consider using biometrics on mobile devices when available</li>
            <li>Set reasonable timeout periods based on your usage patterns</li>
          </ul>
        </div>
      </div>
      
      <Button
        onClick={saveSettings}
        className="w-full"
      >
        Save Security Settings
      </Button>
    </div>
  );
}