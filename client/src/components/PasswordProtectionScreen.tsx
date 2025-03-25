import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Shield, Eye, EyeOff, Clock, Lock } from "lucide-react";

interface PasswordProtectionScreenProps {
  onUnlock: () => void;
  onCancel?: () => void;
  reason?: "startup" | "timeout" | "transaction" | "sensitive" | "two_factor_test" | "pin_test" | "password_test";
  initialTab?: "password" | "pin"; // New prop to control which tab is initially active
}

interface SecuritySettings {
  passwordProtection: boolean;
  pinProtection: boolean;
  password?: string;
  pin?: string;
  requireOnStartup: boolean;
  requireForTransactions: boolean;
  inactivityTimeout: number;
}

export function PasswordProtectionScreen({ 
  onUnlock, 
  onCancel,
  reason = "startup",
  initialTab = "password"
}: PasswordProtectionScreenProps): JSX.Element {
  const [settings, setSettings] = useState<SecuritySettings | null>(null);
  const [password, setPassword] = useState("");
  const [pin, setPin] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<string>("password");
  const { toast } = useToast();

  // State to track if both password and PIN have been verified
  const [verificationState, setVerificationState] = useState({
    passwordVerified: false,
    pinVerified: false
  });
  
  // Critical helper function for two-factor authentication state tracking
  // This function is specifically for the two-factor test scenario
  const check2FAState = () => {
    // IMPORTANT: Get verification state directly from localStorage (not component state)
    const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
    const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
    
    console.log(`DEBUG: [2FA STATE CHECK] Password verified: ${passwordVerified}, PIN verified: ${pinVerified}`);
    
    // If both factors are verified, complete the authentication
    if (passwordVerified && pinVerified) {
      console.log("DEBUG: [2FA STATE CHECK] Both factors are now verified - unlocking wallet");
      
      // Set the security unlocked flag for complete authentication
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_two_factor_verified", "true");
      
      // Update our component state
      setVerificationState({
        passwordVerified: true,
        pinVerified: true
      });
      
      // Broadcast the authentication completion
      window.dispatchEvent(new StorageEvent('storage', { 
        key: 'doge_security_unlocked',
        newValue: 'true'
      }));
      
      // Show success toast
      toast({
        title: "Wallet unlocked",
        description: "Your wallet has been unlocked successfully.",
      });
      
      // Call onUnlock with a delay to let events propagate
      setTimeout(() => {
        try {
          console.log("DEBUG: Calling onUnlock after both factors verified");
          onUnlock();
          console.log("DEBUG: onUnlock completed successfully");
        } catch (error) {
          console.error("ERROR in onUnlock (2FA check):", error);
        }
      }, 100);
      
      return true;
    }
    return false;
  };
  
  // Original helper function to check if both factors are verified and unlock if they are
  const checkBothFactorsVerified = () => {
    // We need to make sure we're getting the latest values from localStorage
    // and not relying on potentially stale state in our component
    const isPwVerified = localStorage.getItem("doge_password_verified") === "true";
    const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
    
    console.log(`DEBUG: checkBothFactorsVerified - Password verified: ${isPwVerified}, PIN verified: ${isPinVerified}`);
    
    // If this is a two-factor test, we need to check both factors
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    const isTwoFactorTest = testAuthType === "two_factor";
    
    // CRITICAL FIX: Only proceed if both factors are verified
    if (isPwVerified && isPinVerified) {
      console.log("DEBUG: BOTH FACTORS ARE NOW VERIFIED - Completing authentication!");
      
      // Update verification state immediately
      setVerificationState({
        passwordVerified: true,
        pinVerified: true
      });
      
      // Get our flags in order
      const flags = {
        security_unlocked: true,
        logged_in: true,
        password_verified: true,
        pin_verified: true,
        two_factor_verified: true,
        auth_timestamp: Date.now().toString()
      };
      
      // Set all the necessary flags in localStorage
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.setItem("doge_password_verified", "true");
      localStorage.setItem("doge_pin_verified", "true");
      localStorage.setItem("doge_two_factor_verified", "true");
      localStorage.setItem("doge_auth_timestamp", flags.auth_timestamp);
      
      // Log for debugging
      console.log("DEBUG: Verification complete - sending storage events with all flags set");
      console.log(`DEBUG: Security flags - security_unlocked: true, logged_in: true, password_verified: true, pin_verified: true`);
      
      // Dispatch detailed events for each flag to ensure all listeners get notified
      window.dispatchEvent(new StorageEvent('storage', { 
        key: 'doge_auth_timestamp',
        newValue: flags.auth_timestamp
      }));
      
      window.dispatchEvent(new StorageEvent('storage', { 
        key: 'doge_security_unlocked',
        newValue: 'true'
      }));
      
      window.dispatchEvent(new StorageEvent('storage', { 
        key: 'doge_two_factor_verified',
        newValue: 'true'
      }));
      
      // Also dispatch a generic event for any other listeners
      window.dispatchEvent(new Event('storage'));
      
      // Complete the login with UI feedback
      toast({
        title: "Wallet unlocked",
        description: "Both password and PIN verified successfully.",
      });
      
      // Give App.tsx a chance to process the events
      setTimeout(() => {
        try {
          console.log("DEBUG: Calling onUnlock after both factors verified");
          onUnlock();
          console.log("DEBUG: onUnlock completed successfully");
        } catch (error) {
          console.error("ERROR in onUnlock:", error);
        }
      }, 100);
      
      return true;
    }
    return false;
  };
  
  // Create special method to check and update two-factor authentication state
  const checkTwoFactorAuthState = () => {
    // CRITICAL FIX: Always read directly from localStorage to get latest state
    const isPwVerified = localStorage.getItem("doge_password_verified") === "true";
    const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
    
    console.log(`DEBUG: [2FA STATE CHECK] Password verified: ${isPwVerified}, PIN verified: ${isPinVerified}`);
    
    // If both are verified, complete authentication
    if (isPwVerified && isPinVerified) {
      console.log("DEBUG: [2FA STATE CHECK] BOTH FACTORS ARE NOW VERIFIED!");
      
      // Set all security flags
      localStorage.setItem("doge_security_unlocked", "true");
      localStorage.setItem("doge_logged_in", "true");
      localStorage.setItem("doge_two_factor_verified", "true");
      
      // Dispatch notification events
      window.dispatchEvent(new StorageEvent('storage', { 
        key: 'doge_security_unlocked',
        newValue: 'true'
      }));
      
      // Update component state
      setVerificationState({
        passwordVerified: true,
        pinVerified: true
      });
      
      // Call onUnlock with slight delay to ensure events are processed
      setTimeout(() => {
        onUnlock();
      }, 150);
      
      return true;
    }
    
    // Update component verification state
    setVerificationState({
      passwordVerified: isPwVerified,
      pinVerified: isPinVerified
    });
    
    // Update tabs based on verification state
    if (isPwVerified && !isPinVerified) {
      console.log("DEBUG: [2FA STATE CHECK] Password verified but PIN not yet verified - switching to PIN tab");
      setActiveTab("pin");
    } else if (!isPwVerified && isPinVerified) {
      console.log("DEBUG: [2FA STATE CHECK] PIN verified but password not yet verified - switching to password tab");
      setActiveTab("password");
    }
    
    return false;
  };

  // Add listener for storage events to track changes in authentication state
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent | Event) => {
      console.log("DEBUG: Storage event detected - calling checkTwoFactorAuthState");
      checkTwoFactorAuthState();
    };
    
    // Listen for storage events from other tabs/components
    window.addEventListener('storage', handleStorageChange);
    
    // Initial check on mount
    const initialPwVerified = localStorage.getItem("doge_password_verified") === "true";
    const initialPinVerified = localStorage.getItem("doge_pin_verified") === "true";
    
    console.log(`DEBUG: Initial verification state - Password: ${initialPwVerified}, PIN: ${initialPinVerified}`);
    
    // Update verification state on mount
    setVerificationState({
      passwordVerified: initialPwVerified,
      pinVerified: initialPinVerified
    });
    
    // Check both factors on mount
    if (initialPwVerified && initialPinVerified) {
      checkBothFactorsVerified();
    }
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);
  
  // Load security settings
  useEffect(() => {
    // Check if we're in test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    // Log for debugging
    if (isTestMode) {
      console.log(`DEBUG: PasswordProtectionScreen loaded in test mode: ${testAuthType}`);
    }
    
    // Special handling for test reasons
    if (reason === "two_factor_test") {
      console.log("DEBUG: Two-factor test reason detected, enabling special handling");
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_test_auth_type", "two_factor");
      
      // Clear any previous auth states to ensure a fresh test
      localStorage.removeItem("doge_security_unlocked");
      localStorage.removeItem("doge_password_verified");
      localStorage.removeItem("doge_pin_verified");
      
      // Make sure we have both password and PIN protection enabled
      const securitySettings = {
        passwordProtection: true,
        pinProtection: true,
        password: "DOGECOIN",
        pin: "4269",
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      console.log("DEBUG: Updated security settings for two-factor test");
    }
    // Special handling for PIN-only test
    else if (reason === "pin_test") {
      console.log("DEBUG: PIN-only test reason detected, enabling special handling");
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_test_auth_type", "pin");
      
      // Clear any previous auth states to ensure a fresh test
      localStorage.removeItem("doge_security_unlocked");
      localStorage.removeItem("doge_password_verified");
      localStorage.removeItem("doge_pin_verified");
      
      // Make sure we have only PIN protection enabled
      const securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        password: "",
        pin: "4269",
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      // Set active tab to PIN for this test
      setActiveTab("pin");
      
      console.log("DEBUG: Updated security settings for PIN-only test");
    }
    // Special handling for password-only test
    else if (reason === "password_test") {
      console.log("DEBUG: Password-only test reason detected, enabling special handling");
      localStorage.setItem("doge_test_mode", "true");
      localStorage.setItem("doge_test_auth_type", "password");
      
      // Clear any previous auth states to ensure a fresh test
      localStorage.removeItem("doge_security_unlocked");
      localStorage.removeItem("doge_password_verified");
      localStorage.removeItem("doge_pin_verified");
      
      // Make sure we have only password protection enabled
      const securitySettings = {
        passwordProtection: true,
        pinProtection: false,
        password: "DOGECOIN",
        pin: "",
        requireOnStartup: true,
        autoLock: true,
        inactivityTimeout: 15
      };
      localStorage.setItem("doge_security_settings", JSON.stringify(securitySettings));
      
      // Set active tab to password for this test
      setActiveTab("password");
      
      console.log("DEBUG: Updated security settings for password-only test");
    }
    
    // Get updated test mode values (may have been set above)
    const updatedIsTestMode = localStorage.getItem("doge_test_mode") === "true";
    const updatedTestAuthType = localStorage.getItem("doge_test_auth_type");
    
    // If we're in test mode but the auth type is null, set it to two_factor
    if (updatedIsTestMode && (!updatedTestAuthType || updatedTestAuthType === "null")) {
      console.log("DEBUG: Test mode detected but auth type is null, setting to two_factor");
      localStorage.setItem("doge_test_auth_type", "two_factor");
    }
    
    // Special handling for test mode to ensure proper screen is shown
    if (updatedIsTestMode) {
      let securitySettings: SecuritySettings = {
        passwordProtection: false,
        pinProtection: false,
        requireOnStartup: true,
        requireForTransactions: true,
        inactivityTimeout: 15
      };
      
      // Set the appropriate protection method based on test type
      if (testAuthType === "password") {
        console.log("DEBUG: Setting up password-only protection for test");
        securitySettings.passwordProtection = true;
        securitySettings.pinProtection = false;
        setActiveTab("password");
      } 
      else if (testAuthType === "pin") {
        console.log("DEBUG: Setting up PIN-only protection for test");
        securitySettings.passwordProtection = false;
        securitySettings.pinProtection = true;
        setActiveTab("pin");
      } 
      else if (testAuthType === "two_factor") {
        console.log("DEBUG: Setting up two-factor protection for test");
        securitySettings.passwordProtection = true;
        securitySettings.pinProtection = true;
        
        // Check if we've already verified one factor (password or PIN)
        const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
        const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
        
        // First check if both factors are already verified
        if (passwordVerified && pinVerified) {
          console.log("DEBUG: Both factors already verified during initialization");
          if (!localStorage.getItem("doge_security_unlocked")) {
            console.log("DEBUG: Setting security_unlocked flag since both factors are verified");
            
            // Set all flags for complete verification
            localStorage.setItem("doge_security_unlocked", "true");
            localStorage.setItem("doge_logged_in", "true");
            localStorage.setItem("doge_two_factor_verified", "true");
            
            // Dispatch a proper storage event with a specific key changed
            window.dispatchEvent(new StorageEvent('storage', {
              key: 'doge_security_unlocked',
              newValue: 'true'
            }));
          }
          // Complete verification will be handled by checkBothFactorsVerified() on next user action
          setActiveTab("password"); // Doesn't matter which tab, both are verified
        } else if (passwordVerified && !pinVerified) {
          // Password already verified, show PIN screen
          setActiveTab("pin");
        } else if (pinVerified && !passwordVerified) {
          // PIN already verified, show password screen
          setActiveTab("password");
        } else {
          // No verification yet, start with password
          setActiveTab("password");
        }
      }
      
      // Set the component state
      setSettings(securitySettings);
      
      // Initialize verification state based on test type
      setVerificationState({
        passwordVerified: testAuthType === "pin" || localStorage.getItem("doge_password_verified") === "true",
        pinVerified: testAuthType === "password" || localStorage.getItem("doge_pin_verified") === "true"
      });
      
      // Only auto-bypass if specifically testing single-factor auth and this is the second screen
      // For all test types, don't auto-bypass authentication
      // This ensures two-factor auth requires both factors
      // and single-factor auth requires their specific factor
      if (testAuthType === "two_factor") {
        console.log("Two-factor test requires both password and PIN to unlock");
      } else if (testAuthType === "password") {
        console.log("Password-only test requires password to unlock");
      } else if (testAuthType === "pin") {
        console.log("PIN-only test requires PIN to unlock");
      }
    } else {
      // Normal (non-test) mode
      const savedSettings = localStorage.getItem("doge_security_settings") || "{}";
      if (savedSettings) {
        try {
          const parsedSettings = JSON.parse(savedSettings);
          setSettings(parsedSettings);
          
          // Set initial active tab based on available protection methods
          if (parsedSettings.passwordProtection) {
            setActiveTab("password");
          } else if (parsedSettings.pinProtection) {
            setActiveTab("pin");
          }
          
          // Initialize verification state
          // If only one protection method is enabled, pre-set the other as verified
          setVerificationState({
            passwordVerified: !parsedSettings.passwordProtection,
            pinVerified: !parsedSettings.pinProtection
          });
        } catch (e) {
          console.error("Error parsing security settings:", e);
          // If we can't load settings, let the user in
          onUnlock();
        }
      } else {
        // No security settings, allow access
        onUnlock();
      }
    }
    
    // Cleanup function to remove verification flags when component unmounts
    return () => {
      if (!isTestMode) {
        localStorage.removeItem("doge_password_verified");
        localStorage.removeItem("doge_pin_verified");
      }
    };
  }, [onUnlock, toast]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Get the stored username
    const storedUsername = localStorage.getItem("doge_username");
    
    // Check if we're in test or demo mode - Only accept test credentials in these modes
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    
    // SECURITY CHECK: Only allow test credentials to work in test or demo modes
    if ((isTestMode || isDemoMode) && (
        (storedUsername === "DeezNuts" && password === "DOGECOIN") || 
        password === "DOGECOIN" || 
        password === "test"
    )) {
      // Which test credential was used
      let credentialDesc = password === "DOGECOIN" ? "DOGECOIN" : 
                          (password === "test" ? "test" : "DeezNuts/DOGECOIN combo");
      
      console.log(`Test credentials detected and accepted (${credentialDesc}) - in ${isTestMode ? 'test' : 'demo'} mode`);
      setError("");
      
      toast({
        title: "Test Authentication Successful",
        description: `Unlocked with test credentials (${credentialDesc}) in ${isTestMode ? 'test' : 'demo'} mode.`,
      });
      
      // Check if this is a two-factor test
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      
      if (testAuthType === "two_factor") {
        // For two-factor test, only verify password but don't bypass PIN
        localStorage.setItem("doge_password_verified", "true");
        
        // CRITICAL FIX: First make sure the localStorage value is set correctly
        localStorage.setItem("doge_password_verified", "true");
        console.log("DEBUG: Password verification successful in two-factor test - localStorage flag set");
        
        // Add small delay to ensure the flag is properly set
        setTimeout(() => {
          // Call the dedicated two-factor authentication function
          if (checkTwoFactorAuthState()) {
            console.log("DEBUG: Both factors are now verified via checkTwoFactorAuthState - wallet unlocked");
            return;
          } else {
            console.log("DEBUG: Password verified, PIN still needed");
            
            // Password verified but PIN not yet verified, explicitly switch to PIN tab
            setVerificationState({
              passwordVerified: true,
              pinVerified: false
            });
            
            // Switch to PIN tab
            setActiveTab("pin");
            console.log("DEBUG: Explicitly switching to PIN tab after password verification");
            
            // Dispatch appropriate storage events for App.tsx to detect
            window.dispatchEvent(new StorageEvent('storage', { 
              key: 'doge_password_verified',
              newValue: 'true'
            }));
            
            toast({
              title: "Password verified",
              description: "Please also enter your PIN to unlock the wallet.",
            });
          }
        }, 50);
      }
      } else {
        // For other tests, set all auth flags
        localStorage.setItem("doge_security_unlocked", "true");
        localStorage.setItem("doge_password_verified", "true");
        localStorage.setItem("doge_pin_verified", "true"); // Also verify PIN to bypass dual-auth
        localStorage.setItem("doge_logged_in", "true");
        
        // Update verification state
        setVerificationState({
          passwordVerified: true,
          pinVerified: true
        });
        
        console.log(`DEBUG: Set all authentication flags for test credentials in ${isTestMode ? 'test' : 'demo'} mode`);
        
        try {
          onUnlock();
          console.log(`DEBUG: onUnlock completed successfully for test credentials`);
        } catch (error) {
          console.error("ERROR in onUnlock:", error);
        }
      }
      return;
    } 
    // If test credentials were attempted but we're NOT in test/demo mode, show security warning
    else if (!isTestMode && !isDemoMode && (
        (storedUsername === "DeezNuts" && password === "DOGECOIN") || 
        password === "DOGECOIN" || 
        password === "test"
    )) {
      console.log("SECURITY: Test credentials rejected in production mode");
      setError("Test credentials can only be used in test or demo modes");
      
      toast({
        title: "Security Notice",
        description: "Test credentials are only valid in test or demo mode for security reasons.",
        variant: "destructive"
      });
      return;
    }
    
    if (!settings?.passwordProtection) {
      setError("Password protection is not enabled");
      return;
    }
    
    if (password === settings.password) {
      // Password matches
      setError("");
      
      // Mark password as verified
      const newVerificationState = { ...verificationState, passwordVerified: true };
      setVerificationState(newVerificationState);
      
      // Store verification state in localStorage for test mode
      localStorage.setItem("doge_password_verified", "true");
      
      // Check if both factors are verified and unlock if they are
      if (checkBothFactorsVerified()) {
        // Already handled by the helper function
        return;
      }
      
      // If we're here, PIN is either not verified or not required
      if (!settings.pinProtection) {
        // Reset inactivity timer if it's an unlock after inactivity timeout
        if (reason === "timeout") {
          localStorage.setItem("doge_last_activity", Date.now().toString());
        }
        
        toast({
          title: "Wallet unlocked",
          description: "Your wallet has been unlocked successfully.",
        });
        
        // Set the security_unlocked flag for complete authentication
        localStorage.setItem("doge_security_unlocked", "true");
        window.dispatchEvent(new Event('storage'));
        
        // Call onUnlock with debug logging
        console.log("DEBUG: About to call onUnlock in handlePasswordSubmit for valid password");
        try {
          onUnlock();
          console.log("DEBUG: onUnlock completed in handlePasswordSubmit");
        } catch (error) {
          console.error("ERROR in onUnlock (handlePasswordSubmit):", error);
        }
      } else {
        // If PIN is also required, switch to PIN tab
        setActiveTab("pin");
        toast({
          title: "Password verified",
          description: "Please also enter your PIN to unlock the wallet.",
        });
      }
    } else {
      setError("Incorrect password");
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Get the stored username
    const storedUsername = localStorage.getItem("doge_username");
    
    // Check if we're in test or demo mode - Only accept test credentials in these modes
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    
    // SECURITY CHECK: Only allow test credentials to work in test or demo modes
    if ((isTestMode || isDemoMode) && (
        (storedUsername === "DeezNuts" && pin === "4269") || 
        pin === "4269"
    )) {
      // Which test credential was used
      let credentialDesc = (storedUsername === "DeezNuts" && pin === "4269") ? 
                          "DeezNuts/4269 combo" : "4269";
      
      console.log(`Test PIN credentials detected and accepted (${credentialDesc}) - in ${isTestMode ? 'test' : 'demo'} mode`);
      setError("");
      
      toast({
        title: "Test Authentication Successful",
        description: `Unlocked with test PIN (${credentialDesc}) in ${isTestMode ? 'test' : 'demo'} mode.`,
      });
      
      // Check if this is a two-factor test
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      
      if (testAuthType === "two_factor") {
        // For two-factor test, only verify PIN but don't bypass password
        localStorage.setItem("doge_pin_verified", "true");
        
        // Now use our special function to check and handle two-factor authentication
        console.log("DEBUG: PIN verification successful in two-factor test");
        
        // Call the dedicated two-factor authentication function
        if (checkTwoFactorAuthState()) {
          console.log("DEBUG: Both factors are now verified via checkTwoFactorAuthState - wallet unlocked");
          return;
        } else {
          // PIN verified but password not yet verified, switch to password tab
          setVerificationState({
            passwordVerified: false,
            pinVerified: true
          });
          
          // Give the state a chance to update before changing tab
          setTimeout(() => {
            setActiveTab("password");
            console.log("DEBUG: Explicitly switching to password tab after PIN verification");
            
            // Dispatch appropriate storage events for App.tsx to detect
            window.dispatchEvent(new StorageEvent('storage', { 
              key: 'doge_pin_verified',
              newValue: 'true'
            }));
          }, 50);
          
          toast({
            title: "PIN verified",
            description: "Please also enter your password to unlock the wallet.",
          });
        }
      } else {
        // For other tests, set all auth flags
        localStorage.setItem("doge_security_unlocked", "true");
        localStorage.setItem("doge_pin_verified", "true");
        localStorage.setItem("doge_password_verified", "true"); // Also verify password to bypass dual-auth
        localStorage.setItem("doge_logged_in", "true");
        
        // Update verification state
        setVerificationState({
          passwordVerified: true,
          pinVerified: true
        });
        
        console.log(`DEBUG: Set all authentication flags for test PIN in ${isTestMode ? 'test' : 'demo'} mode`);
        
        try {
          onUnlock();
          console.log(`DEBUG: onUnlock completed successfully for test PIN credentials`);
        } catch (error) {
          console.error("ERROR in onUnlock:", error);
        }
      }
      return;
    } 
    // If test credentials were attempted but we're NOT in test/demo mode, show security warning
    else if (!isTestMode && !isDemoMode && (
        (storedUsername === "DeezNuts" && pin === "4269") || 
        pin === "4269"
    )) {
      console.log("SECURITY: Test PIN credentials rejected in production mode");
      setError("Test credentials can only be used in test or demo modes");
      
      toast({
        title: "Security Notice",
        description: "Test PIN credentials are only valid in test or demo mode for security reasons.",
        variant: "destructive"
      });
      return;
    }

    
    if (!settings?.pinProtection) {
      setError("PIN protection is not enabled");
      return;
    }
    
    if (pin === settings.pin) {
      // PIN matches
      setError("");
      
      // Mark PIN as verified
      const newVerificationState = { ...verificationState, pinVerified: true };
      setVerificationState(newVerificationState);
      
      // Store verification state in localStorage for test mode
      localStorage.setItem("doge_pin_verified", "true");
      
      // Check if both factors are verified and unlock if they are
      if (checkBothFactorsVerified()) {
        // Already handled by the helper function
        return;
      }
      
      // If we're here, password is either not verified or not required
      if (!settings.passwordProtection) {
        // Reset inactivity timer if it's an unlock after inactivity timeout
        if (reason === "timeout") {
          localStorage.setItem("doge_last_activity", Date.now().toString());
        }
        
        toast({
          title: "Wallet unlocked",
          description: "Your wallet has been unlocked successfully.",
        });
        
        // Set the security_unlocked flag for complete authentication
        localStorage.setItem("doge_security_unlocked", "true");
        window.dispatchEvent(new Event('storage'));
        
        // Call onUnlock with debug logging
        console.log("DEBUG: About to call onUnlock in handlePinSubmit for valid PIN");
        try {
          onUnlock();
          console.log("DEBUG: onUnlock completed in handlePinSubmit");
        } catch (error) {
          console.error("ERROR in onUnlock (handlePinSubmit):", error);
        }
      } else {
        // If password is also required, switch to password tab
        setActiveTab("password");
        toast({
          title: "PIN verified",
          description: "Please also enter your password to unlock the wallet.",
        });
      }
    } else {
      setError("Incorrect PIN");
    }
  };

  // Get reason text based on the reason prop
  const getReasonText = () => {
    switch (reason) {
      case "startup":
        return "Please authenticate to access your wallet";
      case "timeout":
        return "Your session timed out due to inactivity";
      case "transaction":
        return "Authentication required to confirm transaction";
      case "sensitive":
        return "Authentication required to access sensitive information";
      case "two_factor_test":
        return "Two-Factor Authentication Test: Please authenticate with both password and PIN";
      default:
        return "Authentication required";
    }
  };

  // If no security settings or neither method is enabled, return null
  if (!settings || (!settings.passwordProtection && !settings.pinProtection)) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-primary" />
            Unlock Wallet
          </CardTitle>
          <CardDescription>
            {getReasonText()}
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            {settings.passwordProtection && settings.pinProtection && (
              <TabsList className="grid grid-cols-2 mb-4">
                <TabsTrigger value="password" className={verificationState.passwordVerified ? "bg-green-100 dark:bg-green-900/30" : ""}>
                  Password {verificationState.passwordVerified && "✓"}
                </TabsTrigger>
                <TabsTrigger value="pin" className={verificationState.pinVerified ? "bg-green-100 dark:bg-green-900/30" : ""}>
                  PIN {verificationState.pinVerified && "✓"}
                </TabsTrigger>
              </TabsList>
            )}
            
            {settings.passwordProtection && (
              <TabsContent value="password" className="space-y-4">
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <div className="relative">
                      <Input
                        id="unlock-password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pr-10"
                        placeholder="Enter your password"
                        autoFocus={activeTab === "password"}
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
                  
                  {error && activeTab === "password" && (
                    <p className="text-sm text-red-500">{error}</p>
                  )}
                  
                  <div className="flex gap-2 justify-end">
                    {onCancel && (
                      <Button type="button" variant="outline" onClick={onCancel}>
                        Cancel
                      </Button>
                    )}
                    <Button type="submit">
                      Unlock
                    </Button>
                  </div>
                </form>
              </TabsContent>
            )}
            
            {settings.pinProtection && (
              <TabsContent value="pin" className="space-y-4">
                <form onSubmit={handlePinSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Input
                      id="unlock-pin"
                      type="password"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                      className="text-center text-2xl letter-spacing-wider"
                      placeholder="••••"
                      autoFocus={activeTab === "pin"}
                    />
                  </div>
                  
                  {error && activeTab === "pin" && (
                    <p className="text-sm text-red-500">{error}</p>
                  )}
                  
                  <div className="flex gap-2 justify-end">
                    {onCancel && (
                      <Button type="button" variant="outline" onClick={onCancel}>
                        Cancel
                      </Button>
                    )}
                    <Button type="submit">
                      Unlock
                    </Button>
                  </div>
                </form>
              </TabsContent>
            )}
          </Tabs>
          
          <div className="mt-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
            <Clock className="h-3 w-3" />
            <span>Wallet will lock automatically after {settings.inactivityTimeout} minutes of inactivity</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}