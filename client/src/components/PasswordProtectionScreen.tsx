import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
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
import { Eye, EyeOff, Lock, Key, ShieldAlert } from "lucide-react";

interface SecuritySettings {
  passwordProtection: boolean;
  pinProtection: boolean;
  password?: string;
  pin?: string;
  requireOnStartup: boolean;
  requireForTransactions: boolean;
  inactivityTimeout: number;
  useFingerprint?: boolean;
}

interface PasswordProtectionScreenProps {
  isOpen: boolean;
  onSuccess: () => void;
  onCancel?: () => void;
  purpose?: "startup" | "transaction" | "settings";
  actionDescription?: string;
}

export function PasswordProtectionScreen({
  isOpen,
  onSuccess,
  onCancel,
  purpose = "startup",
  actionDescription
}: PasswordProtectionScreenProps) {
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings | null>(null);
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState("");
  const [activeTab, setActiveTab] = useState<string>("password");
  const { toast } = useToast();

  // Load security settings from localStorage
  useEffect(() => {
    if (isOpen) {
      const savedSettings = localStorage.getItem("doge_security_settings");
      if (savedSettings) {
        try {
          const parsedSettings = JSON.parse(savedSettings);
          setSecuritySettings(parsedSettings);
          
          // Set the active tab based on available auth methods
          if (parsedSettings.pinProtection) {
            setActiveTab("pin");
          } else if (parsedSettings.passwordProtection) {
            setActiveTab("password");
          }
        } catch (e) {
          console.error("Error parsing security settings:", e);
          setSecuritySettings(null);
        }
      }
      
      // Clear previous inputs
      setPassword("");
      setPin("");
      setAuthError("");
    }
  }, [isOpen]);

  // Return null if not open or no security settings
  if (!isOpen || !securitySettings) {
    return null;
  }

  // Check if the specified auth method is enabled
  const isPasswordEnabled = securitySettings.passwordProtection && securitySettings.password;
  const isPinEnabled = securitySettings.pinProtection && securitySettings.pin;

  // If no auth methods are enabled, auto-succeed
  if (!isPasswordEnabled && !isPinEnabled) {
    onSuccess();
    return null;
  }

  // Handle authentication
  const handleAuthenticate = () => {
    if (activeTab === "password" && isPasswordEnabled) {
      if (password === securitySettings.password) {
        setAuthError("");
        toast({
          title: "Authentication successful",
          description: "Welcome back!",
          variant: "default"
        });
        onSuccess();
      } else {
        setAuthError("Incorrect password");
      }
    } else if (activeTab === "pin" && isPinEnabled) {
      if (pin === securitySettings.pin) {
        setAuthError("");
        toast({
          title: "Authentication successful",
          description: "Welcome back!",
          variant: "default"
        });
        onSuccess();
      } else {
        setAuthError("Incorrect PIN");
      }
    }
  };

  // Handle Enter key press
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleAuthenticate();
    }
  };

  // Get title and description based on purpose
  const getTitle = () => {
    switch (purpose) {
      case "transaction":
        return "Authorization Required";
      case "settings":
        return "Confirm Your Identity";
      default:
        return "Welcome Back";
    }
  };

  const getDescription = () => {
    switch (purpose) {
      case "transaction":
        return actionDescription || "Please authenticate to authorize this transaction";
      case "settings":
        return "Please authenticate to access secure settings";
      default:
        return "Enter your password or PIN to unlock your wallet";
    }
  };

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <Card className="max-w-md w-full border-amber-200 dark:border-amber-800 shadow-lg">
        <CardHeader className="pb-3">
          <div className="flex justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-amber-100 dark:bg-amber-900 flex items-center justify-center">
              <ShieldAlert className="h-8 w-8 text-amber-600 dark:text-amber-400" />
            </div>
          </div>
          <CardTitle className="text-center">{getTitle()}</CardTitle>
          <CardDescription className="text-center">{getDescription()}</CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-2 mb-4">
              <TabsTrigger 
                value="password" 
                disabled={!isPasswordEnabled}
                className={!isPasswordEnabled ? "opacity-50 cursor-not-allowed" : ""}
              >
                Password
              </TabsTrigger>
              <TabsTrigger 
                value="pin" 
                disabled={!isPinEnabled}
                className={!isPinEnabled ? "opacity-50 cursor-not-allowed" : ""}
              >
                PIN
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="password" className="space-y-4">
              <div className="space-y-2">
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setAuthError("");
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Enter your password"
                    className="pr-10"
                    autoFocus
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
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1 text-sm">
                    <Lock className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">Secure password</span>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="pin" className="space-y-4">
              <div className="space-y-2">
                <Input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/[^0-9]/g, ''));
                    setAuthError("");
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Enter your 4-digit PIN"
                  className="text-center text-2xl letter-spacing-wider"
                  autoFocus
                />
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1 text-sm">
                    <Key className="h-3 w-3 text-muted-foreground" />
                    <span className="text-muted-foreground">4-digit PIN code</span>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            {authError && (
              <div className="mt-2 text-sm text-red-500 text-center">{authError}</div>
            )}
          </Tabs>
        </CardContent>
        
        <CardFooter className="flex flex-col gap-2">
          <Button 
            onClick={handleAuthenticate}
            className="w-full bg-amber-500 hover:bg-amber-600"
          >
            Unlock
          </Button>
          
          {onCancel && (
            <Button 
              variant="outline" 
              onClick={onCancel}
              className="w-full"
            >
              Cancel
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}