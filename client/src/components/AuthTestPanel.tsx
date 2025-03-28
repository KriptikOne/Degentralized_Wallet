import React, { useEffect, useState } from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { logStorageState } from "../fix-2fa-auth";

export const AuthTestPanel: React.FC = () => {
  const [authState, setAuthState] = useState({
    logged_in: false,
    password_verified: false,
    pin_verified: false,
    security_unlocked: false,
    test_mode: false,
    test_auth_type: null as string | null,
    protection_status: {
      passwordProtection: false,
      pinProtection: false
    }
  });
  
  const refreshState = () => {
    try {
      const logged_in = localStorage.getItem("doge_logged_in") === "true";
      const password_verified = localStorage.getItem("doge_password_verified") === "true";
      const pin_verified = localStorage.getItem("doge_pin_verified") === "true";
      const security_unlocked = localStorage.getItem("doge_security_unlocked") === "true";
      const test_mode = localStorage.getItem("doge_test_mode") === "true";
      const test_auth_type = localStorage.getItem("doge_test_auth_type");
      
      // Read security settings
      let protection_status = {
        passwordProtection: false,
        pinProtection: false
      };
      
      try {
        const settings = localStorage.getItem("doge_security_settings");
        if (settings) {
          const parsedSettings = JSON.parse(settings);
          protection_status = {
            passwordProtection: parsedSettings.passwordProtection === true,
            pinProtection: parsedSettings.pinProtection === true
          };
        }
      } catch (e) {
        console.error("Error parsing security settings:", e);
      }
      
      setAuthState({
        logged_in,
        password_verified,
        pin_verified,
        security_unlocked,
        test_mode,
        test_auth_type,
        protection_status
      });
      
      // Log to console for debugging
      console.log("📊 Refreshed Auth State:", {
        logged_in,
        password_verified,
        pin_verified,
        security_unlocked,
        test_mode,
        test_auth_type,
        protection_status
      });
    } catch (e) {
      console.error("Error refreshing auth state:", e);
    }
  };
  
  // Auto-refresh state
  useEffect(() => {
    refreshState();
    
    const interval = setInterval(refreshState, 1000);
    return () => clearInterval(interval);
  }, []);
  
  const handleLogToConsole = () => {
    logStorageState();
  };
  
  const handleResetTest = () => {
    if (typeof window.resetTwoFactorTest === 'function') {
      window.resetTwoFactorTest();
    } else {
      console.error("resetTwoFactorTest function not available");
    }
  };
  
  const handleFixAuth = () => {
    if (typeof window.fix2FA === 'function') {
      window.fix2FA();
    } else {
      console.error("fix2FA function not available");
    }
  };
  
  const handleForceUnlock = () => {
    if (typeof window.forceUnlock === 'function') {
      window.forceUnlock();
    } else {
      console.error("forceUnlock function not available");
    }
  };
  
  const handleRestoreSettings = () => {
    if (typeof window.restoreSecuritySettings === 'function') {
      window.restoreSecuritySettings();
    } else {
      console.error("restoreSecuritySettings function not available");
    }
  };
  
  const handleForceVerify = (type: 'password' | 'pin' | 'both') => {
    if (typeof window.forceVerify === 'function') {
      window.forceVerify(type);
    } else {
      console.error("forceVerify function not available");
    }
  };
  
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Authentication Status</h3>
        <div className="grid grid-cols-2 gap-y-2">
          <div className="flex items-center gap-2">
            <Badge variant={authState.logged_in ? "default" : "destructive"}>
              Logged In
            </Badge>
            <span>{authState.logged_in ? "Yes" : "No"}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant={authState.security_unlocked ? "default" : "destructive"}>
              Security Locked
            </Badge>
            <span>{authState.security_unlocked ? "Unlocked" : "Locked"}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant={authState.password_verified ? "default" : "destructive"}>
              Password Not Verified
            </Badge>
            <span>{authState.password_verified ? "Verified" : "Not Verified"}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant={authState.pin_verified ? "default" : "destructive"}>
              PIN Not Verified
            </Badge>
            <span>{authState.pin_verified ? "Verified" : "Not Verified"}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant="secondary">
              In Test Mode
            </Badge>
            <span>{authState.test_mode ? "Yes" : "No"}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant="secondary">
              {authState.test_auth_type || "None"}
            </Badge>
          </div>
        </div>
      </div>
      
      <Separator />
      
      <div>
        <h3 className="text-lg font-semibold mb-4">Protection Status:</h3>
        <div className="grid grid-cols-2 gap-y-2">
          <div className="flex items-center gap-2">
            <Badge variant={authState.protection_status.passwordProtection ? "default" : "outline"} className="bg-amber-100 text-amber-800 hover:bg-amber-200">
              Password Protection:
            </Badge>
            <span>{authState.protection_status.passwordProtection ? "Active" : "Inactive"}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant={authState.protection_status.pinProtection ? "default" : "outline"} className="bg-green-100 text-green-800 hover:bg-green-200">
              PIN Protection:
            </Badge>
            <span>{authState.protection_status.pinProtection ? "Active" : "Inactive"}</span>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="bg-gray-100 text-gray-800 hover:bg-gray-200">
              Security Status:
            </Badge>
            <span>Normal Operation</span>
          </div>
        </div>
      </div>
      
      <Separator />
      
      <div>
        <h3 className="text-lg font-semibold mb-4">Debug Actions</h3>
        <div className="grid grid-cols-2 gap-3">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" onClick={handleRefresh} className="w-full">
                  Refresh
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Refresh authentication status display</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" onClick={handleLogToConsole} className="w-full">
                  Log State to Console
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>View detailed authentication state in console</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" onClick={handleResetTest} className="w-full">
                  Reset Test
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Clear all verification flags and restart test</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" onClick={handleFixAuth} className="w-full">
                  Fix Authentication
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Fix two-factor authentication issues</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" onClick={handleForceUnlock} className="w-full">
                  Force Unlock
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Bypass all security checks</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" onClick={handleRestoreSettings} className="w-full">
                  Restore Settings
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Restore original security settings</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
      
      <Separator />
      
      <div>
        <h3 className="text-lg font-semibold mb-4">Force Verify Factors</h3>
        <div className="grid grid-cols-3 gap-3">
          <Button 
            variant="outline" 
            onClick={() => handleForceVerify('password')}
            className={authState.password_verified ? "bg-green-100" : ""}
          >
            Verify Password
          </Button>
          
          <Button 
            variant="outline" 
            onClick={() => handleForceVerify('pin')}
            className={authState.pin_verified ? "bg-green-100" : ""}
          >
            Verify PIN
          </Button>
          
          <Button 
            variant="outline" 
            onClick={() => handleForceVerify('both')}
            className={authState.security_unlocked ? "bg-green-100" : ""}
          >
            Verify Both
          </Button>
        </div>
      </div>
    </div>
  );
};

// Helper function to refresh the state
const handleRefresh = () => {
  // Force a refresh by dispatching an event
  window.dispatchEvent(new Event('storage'));
};