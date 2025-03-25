import { Switch, Route, useLocation } from "wouter";
import React, { useState, useEffect, lazy, Suspense } from "react";
import { queryClient, apiRequest } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { useToast } from "@/hooks/use-toast";
import { ThemeProvider } from "@/providers/theme-provider";
import { NotificationsProvider } from "@/lib/notifications-context";
import { WalletProvider } from "@/contexts/wallet-context";
import { TransactionMonitorInitializer } from "@/components/TransactionMonitorInitializer";
import { rateService } from "@/lib/rate-service";
import { secureStorage } from "@/lib/secure-storage";
import { PasswordProtectionScreen } from "@/components/PasswordProtectionScreen";
import { LoginScreen } from "@/components/LoginScreen";
import LandingPage from "@/components/LandingPage";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import CreateWallet from "@/pages/create-wallet";
import ImportWallet from "@/pages/import-wallet";
import Inscriptions from "@/pages/inscriptions";
import ConnectWallet from "@/pages/connect-wallet";
import AIChat from "@/pages/ai-chat";
import Settings from "@/pages/settings";
import SettingsProfile from "@/pages/settings-profile";
import NavHeader from "@/components/nav-header";
import Tokens from "./pages/tokens";
import Dunes from "./pages/dunes";
import Contacts from "./pages/contacts";
import Shop from "./pages/shop";
import Scan from "./pages/scan";
import Send from "./pages/send";
import Receive from "./pages/receive";
import LoadingDemo from "./pages/loading-demo";
import RateTest from "./pages/rate-test";
import AuthTest from "./pages/auth-test";
import { DogeGuide } from "@/components/DogeGuide";
import Favicon from "@/components/Favicon";

// Add autoLockTimerId to Window interface
declare global {
  interface Window {
    autoLockTimerId?: number | NodeJS.Timeout;
  }
}

// Import signup page
import SignupPage from "./pages/SignupPage";

function Router() {
  const [showGuide, setShowGuide] = useState(false);
  const [_, navigate] = useLocation();
  
  return (
    <div className="min-h-screen bg-background">
      <NavHeader setShowGuide={setShowGuide} />
      <main className="container mx-auto px-4 py-8 dark:bg-black">
        <Suspense fallback={<div className="flex justify-center items-center h-[60vh]"><p>Loading...</p></div>}>
          <Switch>
            <Route path="/">
              {() => <Home setShowGuide={setShowGuide} />}
            </Route>
            <Route path="/create" component={CreateWallet} />
            <Route path="/import" component={ImportWallet} />
            <Route path="/inscriptions" component={Inscriptions} />
            <Route path="/connect" component={ConnectWallet} />
            <Route path="/ai-chat" component={AIChat} />
            <Route path="/tokens" component={Tokens} />
            <Route path="/dunes" component={Dunes} />
            <Route path="/settings" component={Settings} />
            <Route path="/settings/profile" component={SettingsProfile} />
            <Route path="/signup" component={SignupPage} />
            <Route path="/contacts" component={Contacts} />
            <Route path="/shop" component={Shop} />
            <Route path="/scan" component={Scan} />
            <Route path="/send" component={Send} />
            <Route path="/receive" component={Receive} />
            <Route path="/loading-demo" component={LoadingDemo} />
            <Route path="/rate-test" component={RateTest} />
            <Route path="/auth-test" component={AuthTest} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </main>
      
      {/* DogeSeekAI Assistant */}
      <DogeGuide 
        open={showGuide} 
        onOpenChange={setShowGuide} 
        setShowGuide={setShowGuide} 
        initialGreeting="Much welcome to Degentralized Wallet! I'm DogeSeekAI. Very happy to help with wallet, Dunes, DRC-20 tokens, and inscriptions. What can I help with today? Wow!"
      />
    </div>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [_, navigate] = useLocation();
  const { toast } = useToast();
  
  // First check if user is logged in
  useEffect(() => {
    try {
      const loggedInStatus = localStorage.getItem("doge_logged_in") === "true";
      setIsLoggedIn(loggedInStatus);
    } catch (error) {
      console.error("Error checking login status:", error);
      setIsLoggedIn(false);
    }
  }, []);
  
  // Then check if authentication is required based on security settings
  useEffect(() => {
    if (!isLoggedIn) {
      return; // Don't check auth requirements if not logged in
    }
    
    try {
      // First check if user has already been authenticated this session
      const securityUnlocked = localStorage.getItem("doge_security_unlocked") === "true";
      
      // Also check if both factors are verified for two-factor auth
      const passwordVerified = localStorage.getItem("doge_password_verified") === "true";
      const pinVerified = localStorage.getItem("doge_pin_verified") === "true";
      const isTwoFactorAuth = localStorage.getItem("doge_test_auth_type") === "two_factor";
      
      // Special handling for two-factor auth - both factors must be verified
      if (isTwoFactorAuth && passwordVerified && pinVerified) {
        // Ensure security_unlocked is also set when both factors are verified
        if (!securityUnlocked) {
          console.log("DEBUG: App detected both factors verified but security_unlocked not set - fixing");
          localStorage.setItem("doge_security_unlocked", "true");
          // Force a refresh with the new security_unlocked state
          setIsAuthenticated(true);
        }
        console.log("DEBUG: Both factors verified for two-factor test, setting authenticated to true");
        localStorage.setItem("doge_security_unlocked", "true");
        setIsAuthenticated(true);
        return;
      }
      
      if (securityUnlocked) {
        console.log("DEBUG: Found doge_security_unlocked flag, setting authenticated to true");
        setIsAuthenticated(true);
        return; // Already authenticated, no need to check further
      }
      
      // Check if we're in test mode
      const isTestMode = localStorage.getItem("doge_test_mode") === "true";
      
      // Clear verification state for fresh tests
      if (isTestMode) {
        // When starting a fresh test, clear any previous verification flags
        // except when explicitly testing two-factor authentication
        const currentAuthType = localStorage.getItem("doge_test_auth_type");
        if (currentAuthType !== "two_factor") {
          localStorage.removeItem("doge_password_verified");
          localStorage.removeItem("doge_pin_verified");
        }
        
        console.log(`DEBUG: In test mode with auth type: ${currentAuthType}`);
        
        // Set explicit flag for two-factor tests if needed
        if (currentAuthType === "two_factor" || currentAuthType === "2fa") {
          localStorage.setItem("doge_test_auth_type", "two_factor");
        }
        
        // For test mode, we always require authentication but respect the test type
        setRequiresAuth(true);
        return; // Further authentication logic will be handled in the PasswordProtectionScreen component
      }
      
      const securitySettings = localStorage.getItem("doge_security_settings");
      if (securitySettings) {
        const parsedSettings = JSON.parse(securitySettings);
        // Only require auth if password or PIN protection is enabled and requireOnStartup is true
        const needsAuth = 
          (parsedSettings.passwordProtection || parsedSettings.pinProtection) && 
          parsedSettings.requireOnStartup === true;
        
        setRequiresAuth(needsAuth);
        
        // If no auth required, mark as authenticated
        if (!needsAuth) {
          setIsAuthenticated(true);
          localStorage.setItem("doge_security_unlocked", "true");
        }
      } else {
        // No security settings, no auth required
        setIsAuthenticated(true);
        localStorage.setItem("doge_security_unlocked", "true");
      }
    } catch (error) {
      console.error("Error checking security settings:", error);
      // On error, don't block access
      setIsAuthenticated(true);
      localStorage.setItem("doge_security_unlocked", "true");
    }
  }, [isLoggedIn]);

  // Initialize rate service and apply custom cursor when the app loads
  useEffect(() => {
    // Only initialize if logged in and authenticated (or if auth not required)
    if (!isLoggedIn || (!isAuthenticated && requiresAuth)) {
      return;
    }
    
    // Fetch exchange and fee rates
    const initRates = async () => {
      try {
        // Update exchange rate
        const exchangeRate = await rateService.updateExchangeRate();
        console.log(`Initial exchange rate loaded: $${exchangeRate}`);
        
        // Update fee rate
        const feeRate = await rateService.updateFeeRate();
        console.log(`Initial fee rate loaded: ${feeRate} DOGE/kB`);
      } catch (error) {
        console.error("Error initializing rates:", error);
      }
    };
    
    initRates();
    
    // Apply custom cursor from saved settings
    const loadAndApplyCursorStyle = () => {
      try {
        const savedSettings = localStorage.getItem("doge_settings");
        if (savedSettings) {
          const settings = JSON.parse(savedSettings);
          const cursorStyle = settings?.customization?.cursorStyle || "default";
          const enableCustomCursor = settings?.customization?.enableCustomCursor === true;
          
          // Remove all cursor classes and inline styles
          document.body.classList.remove(
            'cursor-default',
            'cursor-doge-meme',
            'cursor-doge-coin',
            'cursor-doge-glasses',
            'cursor-ghost-sheet',
            'cursor-boo-ghost',
            'cursor-middle-finger',
            'cursor-doge-simple'
          );
          document.body.style.removeProperty('cursor');
          
          // Apply the saved cursor style if enabled
          if (enableCustomCursor && cursorStyle !== "default") {
            document.body.classList.add(`cursor-${cursorStyle}`);
            console.log(`Applied cursor style from settings: ${cursorStyle}`);
          } else {
            // Default to standard cursor if custom cursors disabled
            document.body.classList.add('cursor-default');
            console.log(`Applied cursor style from settings: default`);
          }
        } else {
          // Default to standard cursor if no settings
          document.body.classList.add('cursor-default');
          console.log(`No cursor settings found, using default`);
        }
      } catch (error) {
        console.error("Error applying cursor style:", error);
        // Fallback to default cursor
        document.body.classList.add('cursor-default');
      }
    };
    
    loadAndApplyCursorStyle();
    
    // Start auto-lock timer if enabled
    const startAutoLockTimer = () => {
      try {
        const securitySettings = localStorage.getItem("doge_security_settings");
        if (securitySettings) {
          const parsedSettings = JSON.parse(securitySettings);
          const timeoutMinutes = parsedSettings.inactivityTimeout;
          
          // Only set timer if timeout is greater than 0 and security is enabled
          if (timeoutMinutes > 0 && 
              (parsedSettings.passwordProtection || parsedSettings.pinProtection)) {
            
            // Convert minutes to milliseconds
            const timeoutMs = timeoutMinutes * 60 * 1000;
            
            // Define user interaction events that should reset the timer
            const userInteractionEvents = ['mousedown', 'keydown', 'touchstart', 'scroll'];
            
            // Define a list of API/internal events that should NOT reset the timer
            // This prevents auto-refresh API calls from keeping the session alive
            const isUserInitiatedEvent = (event: Event) => {
              // Only count events that have a target and are not triggered by rate service
              if (!event.target) return false;
              
              // Check if target is an API request
              const target = event.target as HTMLElement;
              if (target.tagName === 'A' && target.getAttribute('href')?.includes('/api/')) {
                return false;
              }
              
              return true;
            };
            
            // Create activity handler to reset timer
            const resetTimer = (event: Event) => {
              // Only reset for user interactions, not API calls
              if (!isUserInitiatedEvent(event)) return;
              
              if (window.autoLockTimerId) {
                clearTimeout(window.autoLockTimerId);
              }
              
              window.autoLockTimerId = setTimeout(() => {
                console.log(`Auto-lock triggered after ${timeoutMinutes} minutes of inactivity`);
                setIsAuthenticated(false);
              }, timeoutMs);
            };
            
            // Set initial timer
            window.autoLockTimerId = setTimeout(() => {
              console.log(`Auto-lock triggered after ${timeoutMinutes} minutes of inactivity`);
              setIsAuthenticated(false);
            }, timeoutMs);
            
            // Add activity listeners
            userInteractionEvents.forEach(eventType => {
              document.addEventListener(eventType, resetTimer, { passive: true });
            });
            
            // Return cleanup function
            return () => {
              if (window.autoLockTimerId) {
                clearTimeout(window.autoLockTimerId);
              }
              
              userInteractionEvents.forEach(eventType => {
                document.removeEventListener(eventType, resetTimer);
              });
            };
          }
        }
      } catch (error) {
        console.error("Error setting up auto-lock:", error);
      }
    };
    
    const autoLockCleanup = startAutoLockTimer();
    
    // Listen for logout and authentication events
    const handleStorageEvents = (e: StorageEvent | Event) => {
      // For custom events (manually dispatched), we need to check local storage directly
      if (!(e instanceof StorageEvent)) {
        console.log("DEBUG: Non-StorageEvent received in App component");
        
        // Check for complete logout
        if (localStorage.getItem("doge_logged_in") !== "true") {
          console.log("DEBUG: Manual event - User logged out");
          setIsLoggedIn(false);
          setIsAuthenticated(false);
          return;
        }
        
        // Check if we're in two-factor auth test mode
        const isTestMode = localStorage.getItem("doge_test_mode") === "true";
        const testAuthType = localStorage.getItem("doge_test_auth_type");
        const isTwoFactorAuth = isTestMode && testAuthType === "two_factor";
        
        // Always check if security is unlocked directly
        if (localStorage.getItem("doge_security_unlocked") === "true") {
          console.log("DEBUG: Manual event - Security unlocked flag is true");
          setIsAuthenticated(true);
          return;
        }
        
        // Special two-factor handling - check both factors
        if (isTwoFactorAuth) {
          const isPwVerified = localStorage.getItem("doge_password_verified") === "true";
          const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
          
          console.log(`DEBUG: Manual event - Two-factor check - Password: ${isPwVerified}, PIN: ${isPinVerified}`);
          
          if (isPwVerified && isPinVerified) {
            console.log("DEBUG: Manual event - Both factors verified in two-factor test mode");
            localStorage.setItem("doge_security_unlocked", "true");
            setIsAuthenticated(true);
          }
        }
        
        return;
      }
      
      // For actual storage events, handle based on key
      console.log(`DEBUG: Storage event in App.tsx, key: ${e.key}`);
      
      // Handle logout
      if (e.key === "doge_logged_in" && e.newValue === "false") {
        console.log("DEBUG: StorageEvent - Logout detected");
        setIsLoggedIn(false);
        setIsAuthenticated(false);
      }
      
      // Handle auth timestamp event for two-factor authentication
      if (e.key === "doge_auth_timestamp") {
        console.log("DEBUG: StorageEvent - Received auth_timestamp event");
        
        // Check if we have both factors verified
        const isPwVerified = localStorage.getItem("doge_password_verified") === "true";
        const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
        const isTwoFactorAuth = localStorage.getItem("doge_test_auth_type") === "two_factor";
        
        if (isTwoFactorAuth && isPwVerified && isPinVerified) {
          console.log("DEBUG: StorageEvent - Both factors verified in two-factor test mode");
          
          // Set security unlocked flag
          localStorage.setItem("doge_security_unlocked", "true");
          setIsAuthenticated(true);
        }
      }
      
      // Handle direct security unlocked updates
      if (e.key === "doge_security_unlocked" && e.newValue === "true") {
        console.log("DEBUG: StorageEvent - Security unlocked event received");
        setIsAuthenticated(true);
      }
      
      // Special handling for two-factor verification
      if (e.key === "doge_two_factor_verified" && e.newValue === "true") {
        console.log("DEBUG: StorageEvent - Two-factor verification complete flag received");
        setIsAuthenticated(true);
      }
      
      // Special handling for password verified in two-factor mode
      if (e.key === "doge_password_verified" && e.newValue === "true") {
        const isPinVerified = localStorage.getItem("doge_pin_verified") === "true";
        const isTwoFactorAuth = localStorage.getItem("doge_test_auth_type") === "two_factor";
        
        if (isTwoFactorAuth && isPinVerified) {
          console.log("DEBUG: StorageEvent - Password verification completed two-factor auth");
          localStorage.setItem("doge_security_unlocked", "true");
          setIsAuthenticated(true);
        }
      }
      
      // Special handling for PIN verified in two-factor mode
      if (e.key === "doge_pin_verified" && e.newValue === "true") {
        const isPwVerified = localStorage.getItem("doge_password_verified") === "true";
        const isTwoFactorAuth = localStorage.getItem("doge_test_auth_type") === "two_factor";
        
        if (isTwoFactorAuth && isPwVerified) {
          console.log("DEBUG: StorageEvent - PIN verification completed two-factor auth");
          localStorage.setItem("doge_security_unlocked", "true");
          setIsAuthenticated(true);
        }
      }
    };
    
    window.addEventListener("storage", handleStorageEvents);
    
    // Clean up on unmount
    return () => {
      rateService.cleanup();
      if (autoLockCleanup) autoLockCleanup();
      window.removeEventListener("storage", handleStorageEvents);
    };
  }, [isLoggedIn, isAuthenticated, requiresAuth]);
  
  // Handle successful login
  const handleLogin = () => {
    setIsLoggedIn(true);
  };
  
  // Handle successful authentication
  const handleUnlock = () => {
    console.log("DEBUG: handleUnlock called in App.tsx");
    
    // Make sure logged in flag is set
    localStorage.setItem('doge_logged_in', 'true');
    
    // Set authentication flags
    localStorage.setItem('doge_security_unlocked', 'true');
    
    // Update state
    setIsAuthenticated(true);
    
    // Reset activity timer
    localStorage.setItem("doge_last_activity", Date.now().toString());
    
    console.log("DEBUG: handleUnlock completed - isAuthenticated should be true now");
  };
  
  // Check if any wallets exist in local storage
  const hasWallets = () => {
    try {
      const wallets = localStorage.getItem("doge_wallets");
      return wallets && JSON.parse(wallets).length > 0;
    } catch (error) {
      console.error("Error checking wallets:", error);
      return false;
    }
  };
  
  // Handle creating a new profile
  const handleCreateNew = () => {
    // Generate a random wallet for the new profile
    const newWallet = {
      name: "My Wallet",
      address: `D${Math.random().toString(36).slice(2, 10)}`,
      privateKey: Math.random().toString(36).slice(2),
      balance: 0,
      seedPhrase: "" // Add empty seedPhrase to satisfy TypeScript
    };
    
    // Create wallet directly in storage
    const localWallet = {
      ...newWallet,
      id: Date.now(), // Use timestamp as a temporary ID
      encryptedKey: newWallet.privateKey, // In a real app, this would be encrypted
      encryptedSeedPhrase: "", // Empty string for now
    };
    
    try {
      // Save to secure storage
      secureStorage.saveWallet(localWallet);
      
      // Set logged in state to true to bypass landing page
      localStorage.setItem('doge_logged_in', 'true');
      setIsLoggedIn(true);
      setIsAuthenticated(true);
      
      // Navigate to home page immediately for better UX
      navigate("/");
      toast({
        title: "New profile created",
        description: "Welcome to DogeWallet!",
      });
    } catch (error) {
      console.error("Error creating profile:", error);
      toast({
        title: "Error",
        description: "Failed to create your profile. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  // Handle enabling demo mode
  const handleEnableDemo = () => {
    setIsLoggedIn(true);
    setIsAuthenticated(true);
  };
  
  return (
    <ThemeProvider defaultTheme="system">
      <QueryClientProvider client={queryClient}>
        <NotificationsProvider>
          <WalletProvider>
            <Favicon />
            {/* Authentication flow conditional rendering */}
            {(() => {
              // Add logging to help debug authentication flow
              console.log("Auth Debug - isLoggedIn:", isLoggedIn);
              console.log("Auth Debug - isAuthenticated:", isAuthenticated);
              console.log("Auth Debug - requiresAuth:", requiresAuth);
              console.log("Auth Debug - hasWallets:", hasWallets());
              
              if (!hasWallets() && !isLoggedIn) {
                console.log("Auth Debug - Rendering: Landing Page");
                // Initial app state - show landing page
                return (
                  <LandingPage 
                    onLogin={() => {
                      localStorage.setItem('redirect_after_login', '/');
                      navigate("/");
                      handleLogin(); // This will update the state to show the login screen
                    }}
                    onCreateNew={handleCreateNew}
                    onEnableDemo={handleEnableDemo}
                  />
                );
              } else if (hasWallets() && !isLoggedIn) {
                // Check if we're in PIN test mode specifically
                const isTestMode = localStorage.getItem("doge_test_mode") === "true";
                const testAuthType = localStorage.getItem("doge_test_auth_type");
                
                if (isTestMode && testAuthType === "pin") {
                  console.log("Auth Debug - Rendering: PIN Protection Screen (Direct PIN Test)");
                  
                  // Update security settings in localStorage for PIN test
                  const pinTestSettings = {
                    passwordProtection: false,
                    pinProtection: true,
                    pin: "4269", // Test PIN
                    requireOnStartup: true,
                    inactivityTimeout: 15
                  };
                  localStorage.setItem('doge_security_settings', JSON.stringify(pinTestSettings));
                  
                  // Makes sure only PIN protection is enabled for the test
                  localStorage.setItem('doge_password_protection_enabled', 'false');
                  localStorage.setItem('doge_pin_protection_enabled', 'true');
                  
                  // Set user as logged in so we don't get caught in auth loops
                  localStorage.setItem('doge_logged_in', 'true');
                  
                  // Directly render the password protection screen in PIN mode
                  return (
                    <PasswordProtectionScreen 
                      onUnlock={handleUnlock}
                      reason="pin_test"
                      initialTab="pin"
                    />
                  );
                }
                
                console.log("Auth Debug - Rendering: Login Screen");
                // Has wallets but not logged in - show login screen
                return (
                  <LoginScreen 
                    onLogin={handleLogin}
                    initialTab="login"
                  />
                );
              } else if (!isAuthenticated && requiresAuth) {
                // Check if we're specifically in two-factor test mode
                const isTestMode = localStorage.getItem("doge_test_mode") === "true";
                const testAuthType = localStorage.getItem("doge_test_auth_type");
                
                // Simplified handling for test authentication modes
                if (isTestMode) {
                  // Clear any existing verification state for a fresh test for all test types
                  localStorage.removeItem('doge_password_verified');
                  localStorage.removeItem('doge_pin_verified');
                  localStorage.removeItem('doge_security_unlocked');
                  
                  // Set the logged in flag for all test types to ensure we don't show login screen
                  localStorage.setItem('doge_logged_in', 'true');
                  
                  // Handle different test auth types
                  if (testAuthType === "two_factor") {
                    console.log("Auth Debug - Rendering: Password Protection Screen (Two-Factor Test)");
                    
                    // Update security settings in localStorage for two-factor test
                    const twoFactorTestSettings = {
                      passwordProtection: true,
                      password: "DOGECOIN", // Test password
                      pinProtection: true,
                      pin: "4269", // Test PIN
                      requireOnStartup: true,
                      inactivityTimeout: 15
                    };
                    localStorage.setItem('doge_security_settings', JSON.stringify(twoFactorTestSettings));
                    
                    // Makes sure both password and PIN protection are enabled for the test
                    localStorage.setItem('doge_password_protection_enabled', 'true');
                    localStorage.setItem('doge_pin_protection_enabled', 'true');
                    
                    // Clear verification flags for fresh two-factor test
                    localStorage.removeItem('doge_password_verified');
                    localStorage.removeItem('doge_pin_verified');
                    
                    // Directly render the password protection screen for two-factor test
                    return (
                      <PasswordProtectionScreen 
                        onUnlock={handleUnlock}
                        reason="two_factor_test"
                      />
                    );
                  } 
                  else if (testAuthType === "pin") {
                    console.log("Auth Debug - Rendering: PIN Protection Screen (PIN Test)");
                    
                    // Update security settings in localStorage for PIN test
                    const pinTestSettings = {
                      passwordProtection: false,
                      pinProtection: true,
                      pin: "4269", // Test PIN
                      requireOnStartup: true,
                      inactivityTimeout: 15
                    };
                    localStorage.setItem('doge_security_settings', JSON.stringify(pinTestSettings));
                    
                    // Makes sure only PIN protection is enabled for the test
                    localStorage.setItem('doge_password_protection_enabled', 'false');
                    localStorage.setItem('doge_pin_protection_enabled', 'true');
                    
                    // Set password as verified since we're testing PIN only
                    localStorage.setItem('doge_password_verified', 'true');
                    
                    // Directly render the password protection screen in PIN mode
                    return (
                      <PasswordProtectionScreen 
                        onUnlock={handleUnlock}
                        reason="pin_test"
                        initialTab="pin"
                      />
                    );
                  }
                  else if (testAuthType === "password") {
                    console.log("Auth Debug - Rendering: LoginScreen (Password Test)");
                    
                    // Update security settings in localStorage for password test
                    const passwordTestSettings = {
                      passwordProtection: true,
                      password: "DOGECOIN", // Test password
                      pinProtection: false,
                      requireOnStartup: true,
                      inactivityTimeout: 15
                    };
                    localStorage.setItem('doge_security_settings', JSON.stringify(passwordTestSettings));
                    
                    // Makes sure only password protection is enabled for the test
                    localStorage.setItem('doge_password_protection_enabled', 'true');
                    localStorage.setItem('doge_pin_protection_enabled', 'false');
                    
                    // Set PIN as verified since we're testing password only
                    localStorage.setItem('doge_pin_verified', 'true');
                    
                    // Use LoginScreen component instead of PasswordProtectionScreen for password test
                    return (
                      <LoginScreen 
                        onLogin={handleUnlock}
                        testMode={true}
                      />
                    );
                  }
                }
                
                console.log("Auth Debug - Rendering: Password Protection Screen");
                // Standard case: Logged in but auth required - show password/PIN screen
                return (
                  <PasswordProtectionScreen 
                    onUnlock={handleUnlock}
                    reason="startup"
                  />
                );
              } else {
                console.log("Auth Debug - Rendering: Main App");
                // Fully authenticated - show main app
                return (
                  <>
                    <Router />
                    <TransactionMonitorInitializer />
                  </>
                );
              }
            })()}
            <Toaster />
          </WalletProvider>
        </NotificationsProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;