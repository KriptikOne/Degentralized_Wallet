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
import ResetAuthState from "./components/ResetAuthState";
import LandingPage from "@/components/LandingPage";
import { setupAuthFixesOnLogout, checkAndApplyAuthFixes } from "./fix-auth-integration";
// Import PIN authentication fix
import "./fix-pin-auth";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import CreateWallet from "@/pages/create-wallet";
import ImportWallet from "@/pages/import-wallet";
import Inscriptions from "@/pages/inscriptions";
import ConnectWallet from "@/pages/connect-wallet";
import ConnectNode from "@/pages/connect-node";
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
import ViewProfile from "./pages/view-profile";
import UTXOManager from "./pages/utxo-manager";
import StoreFinder from "./pages/store-finder";
import TimelockChecks from "./pages/timelock-checks";
import RadioDoge from "./pages/radiodoge";
import CheckpointSync from "./pages/checkpoint-sync";
import SPVNode from "./pages/spv-node";
import { DogeGuide } from "@/components/DogeGuide";
import Favicon from "@/components/Favicon";

// Add autoLockTimerId and updateWalletIndicator to Window interface
declare global {
  interface Window {
    autoLockTimerId?: number | NodeJS.Timeout;
    updateWalletIndicator?: (state: 'connected' | 'cached' | 'disconnected' | 'connecting' | 'failed') => void;
  }
}

// Import signup page
import SignupPage from "./pages/SignupPage";

// Auth test components are imported above

function Router() {
  const [showGuide, setShowGuide] = useState(false);
  const [_, navigate] = useLocation();
  
  return (
    <div className="min-h-screen bg-background">
      <NavHeader />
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
            <Route path="/connect-node" component={ConnectNode} />
            <Route path="/ai-chat" component={AIChat} />
            <Route path="/tokens" component={Tokens} />
            <Route path="/dunes" component={Dunes} />
            <Route path="/utxo-manager" component={UTXOManager} />
            <Route path="/store-finder" component={StoreFinder} />
            <Route path="/timelock-checks" component={TimelockChecks} />
            <Route path="/radiodoge" component={RadioDoge} />
            <Route path="/checkpoint-sync" component={CheckpointSync} />
            <Route path="/spv-node" component={SPVNode} />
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
            {/* Auth test routes */}
            <Route path="/auth-test" component={AuthTest} />
            <Route path="/profile" component={ViewProfile} />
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
  
  // Register the updateWalletIndicator function globally
  useEffect(() => {
    // Import the function from wallet-indicator and expose it globally
    import('@/utils/wallet-indicator').then(walletIndicatorModule => {
      if (walletIndicatorModule.updateWalletIndicator) {
        // Assign it to the window object for global access
        (window as any).updateWalletIndicator = walletIndicatorModule.updateWalletIndicator;
        console.log('Registered global updateWalletIndicator function');
      }
    });
  }, []);
  
  // First check if user is logged in
  useEffect(() => {
    try {
      // Check if user is logged in
      const loggedInStatus = localStorage.getItem("doge_logged_in") === "true";
      
      // Check if we have cached wallet data
      const hasCachedWalletData = !!localStorage.getItem("doge_cached_address");
      
      // Check if we have any saved wallets
      const hasWallets = secureStorage.getWallets().length > 0;
      
      // If we're not logged in but have cached wallet data or saved wallets,
      // we should auto-login when security settings are disabled
      if (!loggedInStatus && (hasCachedWalletData || hasWallets)) {
        // Check security settings to see if we can auto-login
        const securitySettings = localStorage.getItem("doge_security_settings");
        
        // Default to not requiring auth on startup if no settings exist
        let requiresAuthOnStartup = false;
        
        if (securitySettings) {
          const parsedSettings = JSON.parse(securitySettings);
          requiresAuthOnStartup = 
            (parsedSettings.passwordProtection || 
             parsedSettings.pinProtection || 
             parsedSettings.requireOnStartup === true);
        }
        
        // If no auth is required on startup, auto-login the user
        if (!requiresAuthOnStartup) {
          console.log("Auto-login: Security disabled and wallet data exists, automatically logging in");
          localStorage.setItem("doge_logged_in", "true");
          localStorage.setItem("doge_security_unlocked", "true");
          setIsLoggedIn(true);
          return;
        }
      }
      
      // Normal case - use the stored login status
      setIsLoggedIn(loggedInStatus);
    } catch (error) {
      console.error("Error checking login status:", error);
      setIsLoggedIn(false);
    }
  }, []);
  
  // Check for emergency navigation or PIN authentication redirect flags
  useEffect(() => {
    try {
      // Check for any emergency navigation flags
      const emergencyNavRequired = localStorage.getItem("doge_emergency_nav_required") === "true";
      const forceRedirectToWallet = localStorage.getItem("doge_force_redirect_to_wallet") === "true";
      
      if (emergencyNavRequired || forceRedirectToWallet) {
        console.log("🚨 Emergency navigation or forced redirect to wallet triggered");
        
        // Clear all flags
        localStorage.removeItem("doge_emergency_nav_required");
        localStorage.removeItem("doge_force_redirect_to_wallet");
        
        // Set core auth flags to ensure we're properly authenticated
        localStorage.setItem("doge_security_unlocked", "true");
        localStorage.setItem("doge_logged_in", "true");
        localStorage.removeItem("doge_requires_auth");
        setIsLoggedIn(true);
        setIsAuthenticated(true);
        setRequiresAuth(false);
        
        // Force navigation to wallet
        setTimeout(() => {
          navigate("/wallet");
          console.log("🚨 Redirected to wallet page");
          
          // Dispatch storage event to notify all components
          window.dispatchEvent(
            new StorageEvent("storage", {
              key: "doge_logged_in",
              newValue: "true",
            })
          );
        }, 100);
      }
    } catch (error) {
      console.error("Error checking emergency navigation flags:", error);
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
      
      if (securityUnlocked) {
        console.log("DEBUG: Found doge_security_unlocked flag, setting authenticated to true");
        setIsAuthenticated(true);
        return; // Already authenticated, no need to check further
      }
      
      // Check if test mode is explicitly disabled
      const testModeDisabled = localStorage.getItem("doge_test_mode_disabled") === "true";
      if (testModeDisabled) {
        // Remove all test mode flags
        localStorage.removeItem("doge_test_mode");
        localStorage.removeItem("doge_test_auth_type");
        console.log("DEBUG: Test mode explicitly disabled, skipping test mode checks");
        
        // Continue with normal auth flow
        const securitySettings = localStorage.getItem("doge_security_settings");
        if (securitySettings) {
          const parsedSettings = JSON.parse(securitySettings);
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
        return;
      }
      
      // Check if we're in test mode
      const isTestMode = localStorage.getItem("doge_test_mode") === "true";
      const testAuthType = localStorage.getItem("doge_test_auth_type");
      
      // Clear verification state for fresh tests
      if (isTestMode) {
        // When starting a fresh test, clear any previous verification flags
        // except when explicitly testing two-factor authentication
        if (testAuthType !== "two_factor") {
          localStorage.removeItem("doge_password_verified");
          localStorage.removeItem("doge_pin_verified");
        }
        
        console.log(`DEBUG: In test mode with auth type: ${testAuthType}`);
        
        // Set explicit flag for two-factor tests if needed
        if (testAuthType === "two_factor" || testAuthType === "2fa") {
          localStorage.setItem("doge_test_auth_type", "two_factor");
        }
        
        // For test mode, we always require authentication but respect the test type
        setRequiresAuth(true);
        return; // Further authentication logic will be handled in the PasswordProtectionScreen component
      }
      
      const securitySettings = localStorage.getItem("doge_security_settings");
      if (securitySettings) {
        const parsedSettings = JSON.parse(securitySettings);
        
        // Get explicit flags if available, or fall back to legacy properties
        const passwordEnabled = parsedSettings.passwordEnabled !== undefined 
          ? parsedSettings.passwordEnabled 
          : parsedSettings.passwordProtection;
          
        const pinEnabled = parsedSettings.pinEnabled !== undefined 
          ? parsedSettings.pinEnabled 
          : parsedSettings.pinProtection;
        
        const twoFactorEnabled = parsedSettings.twoFactorEnabled !== undefined
          ? parsedSettings.twoFactorEnabled
          : (passwordEnabled && pinEnabled);
        
        // Set the appropriate auth type in live mode
        if (passwordEnabled && pinEnabled && twoFactorEnabled) {
          console.log("Live mode: Setting auth type to two_factor");
          localStorage.setItem("doge_test_auth_type", "two_factor");
        } else if (passwordEnabled && !pinEnabled) {
          console.log("Live mode: Setting auth type to password");
          localStorage.setItem("doge_test_auth_type", "password");
        } else if (!passwordEnabled && pinEnabled) {
          console.log("Live mode: Setting auth type to pin");
          localStorage.setItem("doge_test_auth_type", "pin");
        }
        
        // Only require auth if password or PIN protection is enabled and requireOnStartup is true
        const needsAuth = 
          (passwordEnabled || pinEnabled) && 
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
    
    // Listen for logout events
    const handleLogout = (e: StorageEvent) => {
      if (e.key === "doge_logged_in" && e.newValue === "false") {
        setIsLoggedIn(false);
        setIsAuthenticated(false);
      }
    };
    
    window.addEventListener("storage", handleLogout);
    
    // Apply authentication fixes for PIN and two-factor authentication
    // This will handle cases where authentication state needs to be corrected after logout
    const authFixesCleanup = setupAuthFixesOnLogout();
    
    // Initial check for any needed fixes
    checkAndApplyAuthFixes();
    
    // Clean up on unmount
    return () => {
      rateService.cleanup();
      if (autoLockCleanup) autoLockCleanup();
      if (authFixesCleanup) authFixesCleanup();
      window.removeEventListener("storage", handleLogout);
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
    
    // Check if we're in test mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const testAuthType = localStorage.getItem("doge_test_auth_type");
    
    // For all auth tests, redirect to auth-test page
    if (isTestMode && (testAuthType === "password" || testAuthType === "pin" || testAuthType === "two_factor")) {
      console.log(`DEBUG: Test auth completed for ${testAuthType}, redirecting to auth-test page`);
      navigate("/auth-test");
      return;
    }
    
    // For normal usage, check if we need to navigate to a specific page after login
    const redirectPath = localStorage.getItem('redirect_after_login') || '/';
    
    // Navigate to the home page (or stored redirect) after authentication
    console.log(`DEBUG: Navigation to ${redirectPath} after successful unlock`);
    navigate(redirectPath);
    
    // Clear the redirect path after use
    if (redirectPath !== '/') {
      localStorage.removeItem('redirect_after_login');
    }
    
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
  
  // Handle "Continue to App" - go to disconnected live home page with appropriate mode setup
  const handleCreateNew = () => {
    // Check if we're in test or demo mode
    const isTestMode = localStorage.getItem("doge_test_mode") === "true";
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    
    // Set basic states to show app in disconnected state
    localStorage.setItem('doge_logged_in', 'true');
    localStorage.setItem('doge_security_unlocked', 'true');
    localStorage.setItem('doge_password_verified', 'true');
    localStorage.setItem('doge_pin_verified', 'true');
    
    // Update React state
    setIsLoggedIn(true);
    setIsAuthenticated(true);
    
    // Create a demo wallet if one doesn't exist already
    if (!hasWallets()) {
      try {
        // Create a basic wallet for demo/disconnected mode
        const dummyWallet = {
          id: "demo-wallet-1",
          name: "Name Your Wallet",
          address: "DG2YpkgqTzvXcLbvkRNb6GfAoXrdqJCE5w",
          privateKey: null,  // No real private key for demo mode
          balance: 420.69,
          createdAt: new Date().toISOString()
        };
        
        // Save to storage
        localStorage.setItem("doge_wallets", JSON.stringify([dummyWallet]));
        localStorage.setItem("doge_current_wallet", dummyWallet.id);
      } catch (error) {
        console.error("Error creating demo wallet:", error);
      }
    }
    
    // Special setup for test or demo mode
    if (isTestMode || isDemoMode) {
      console.log("Setting up test/demo profile with auth test credentials");
      
      // Set up auth test credentials
      const authTestSettings = {
        passwordProtection: true,
        password: "DOGECOIN", // Auth test password
        pinProtection: true,
        pin: "4269", // Auth test PIN
        requireOnStartup: true,
        inactivityTimeout: 15
      };
      
      // Save test settings to localStorage
      localStorage.setItem('doge_security_settings', JSON.stringify(authTestSettings));
      localStorage.setItem('doge_password_protection_enabled', 'true');
      localStorage.setItem('doge_pin_protection_enabled', 'true');
      
      // Mark as verified since we're bypassing the login screens
      localStorage.setItem('doge_password_verified', 'true');
      localStorage.setItem('doge_pin_verified', 'true');
      localStorage.setItem('doge_security_unlocked', 'true');
      
      // Set dummy user profile for demo/test mode with requested test credentials
      const demoProfile = {
        username: "DeezNuts",
        email: "test@dogewallet.com",
        displayName: "DeezNuts",
        avatarUrl: "/doge-avatar.png"
      };
      localStorage.setItem('doge_user_profile', JSON.stringify(demoProfile));
      
      console.log("Demo/test mode profile and authentication set up successfully");
    }
    
    // Navigate to home page
    navigate("/");
    
    // Log for debugging purposes
    if (isTestMode || isDemoMode) {
      console.log("Continuing to app in test/demo mode with auth test credentials");
    } else {
      console.log("Continuing to disconnected live app version");
    }
  };
  
  // Handle enabling demo mode with test credentials
  const handleEnableDemo = () => {
    // Set demo mode flag
    localStorage.setItem('doge_demo_mode', 'true');
    
    // Set auth states
    setIsLoggedIn(true);
    setIsAuthenticated(true);
    localStorage.setItem('doge_logged_in', 'true');
    localStorage.setItem('doge_security_unlocked', 'true');
    
    // Create a demo wallet if one doesn't exist already
    if (!hasWallets()) {
      try {
        // Create a basic wallet for demo mode
        const dummyWallet = {
          id: "demo-wallet-1",
          name: "Name Your Wallet",
          address: "DG2YpkgqTzvXcLbvkRNb6GfAoXrdqJCE5w",
          privateKey: null,  // No real private key for demo mode
          balance: 420.69,
          createdAt: new Date().toISOString()
        };
        
        // Save to storage
        localStorage.setItem("doge_wallets", JSON.stringify([dummyWallet]));
        localStorage.setItem("doge_current_wallet", dummyWallet.id);
      } catch (error) {
        console.error("Error creating demo wallet:", error);
      }
    }
    
    // Set up auth test credentials for demo mode
    const demoAuthSettings = {
      passwordProtection: true,
      password: "DOGECOIN", // Auth test password
      pinProtection: true,
      pin: "4269", // Auth test PIN
      requireOnStartup: true,
      inactivityTimeout: 15
    };
    
    // Save demo settings to localStorage
    localStorage.setItem('doge_security_settings', JSON.stringify(demoAuthSettings));
    localStorage.setItem('doge_password_protection_enabled', 'true');
    localStorage.setItem('doge_pin_protection_enabled', 'true');
    
    // Mark as verified since we're bypassing the login screens
    localStorage.setItem('doge_password_verified', 'true');
    localStorage.setItem('doge_pin_verified', 'true');
    
    // Set dummy user profile for demo mode with consistent test credentials
    const demoProfile = {
      username: "DeezNuts", 
      email: "demo@dogewallet.com",
      displayName: "DeezNuts",
      avatarUrl: "/doge-avatar.png"
    };
    localStorage.setItem('doge_user_profile', JSON.stringify(demoProfile));
    
    // Navigate to home page
    navigate("/");
    
    console.log("Demo mode enabled with auth test credentials");
  };
  
  return (
    <ThemeProvider defaultTheme="system">
      <QueryClientProvider client={queryClient}>
        <NotificationsProvider>
          <WalletProvider>
            <Favicon />
            <ResetAuthState />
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
                // Check if test mode is explicitly disabled
                const testModeDisabled = localStorage.getItem("doge_test_mode_disabled") === "true";
                if (testModeDisabled) {
                  console.log("DEBUG: Test mode disabled, showing regular login screen");
                  return (
                    <LoginScreen 
                      onLogin={handleLogin}
                      initialTab="login"
                    />
                  );
                }
                
                // Check if we're in PIN test mode specifically
                const isTestMode = localStorage.getItem("doge_test_mode") === "true";
                const testAuthType = localStorage.getItem("doge_test_auth_type");
                
                // Check for URL parameter for pin test
                const urlParams = new URLSearchParams(window.location.search);
                const isPinTestParam = urlParams.get('pin_test') === 'true';
                
                if ((isTestMode && testAuthType === "pin") || isPinTestParam || localStorage.getItem('doge_pin_test') === 'true') {
                  console.log("Auth Debug - Rendering: PIN Protection Screen (Direct PIN Test)");
                  console.log("PIN TEST TRIGGERED VIA:", 
                    isPinTestParam ? "URL parameter" : 
                    (localStorage.getItem('doge_pin_test') === 'true' ? "Storage flag" : "Test mode"));
                  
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
                  
                  // Enable test mode 
                  localStorage.setItem('doge_test_mode', 'true');
                  localStorage.setItem('doge_test_auth_type', 'pin');
                  localStorage.setItem('doge_pin_test', 'true');
                  
                  // Set user as logged in so we don't get caught in auth loops
                  localStorage.setItem('doge_logged_in', 'true');
                  
                  // Mark password as verified since we're only testing PIN
                  localStorage.setItem('doge_password_verified', 'true');
                  
                  // Directly render the password protection screen in PIN mode
                  console.log("⚠️ IMPORTANT: Forcing PIN test component with initialTab='pin'");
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
                // Check if test mode is explicitly disabled
                const testModeDisabled = localStorage.getItem("doge_test_mode_disabled") === "true";
                if (testModeDisabled) {
                  console.log("DEBUG: Test mode disabled, showing regular password protection screen");
                  
                  // Check the security settings to determine the authentication type for live mode
                  const securitySettings = localStorage.getItem("doge_security_settings");
                  if (securitySettings) {
                    try {
                      const parsedSettings = JSON.parse(securitySettings);
                      
                      // Get explicit flags if available, or fall back to legacy properties
                      const passwordEnabled = parsedSettings.passwordEnabled !== undefined 
                        ? parsedSettings.passwordEnabled 
                        : parsedSettings.passwordProtection;
                        
                      const pinEnabled = parsedSettings.pinEnabled !== undefined 
                        ? parsedSettings.pinEnabled 
                        : parsedSettings.pinProtection;
                      
                      console.log(`Live mode auth - Password: ${passwordEnabled ? 'ENABLED' : 'disabled'}, PIN: ${pinEnabled ? 'ENABLED' : 'disabled'}`);
                      
                      // For PIN-only authentication, force the PIN tab
                      if (!passwordEnabled && pinEnabled) {
                        console.log("DEBUG: PIN-only authentication detected, showing PIN tab");
                        return (
                          <PasswordProtectionScreen 
                            onUnlock={handleUnlock}
                            reason="startup"
                            initialTab="pin"
                          />
                        );
                      }
                    } catch (error) {
                      console.error("Error parsing security settings:", error);
                    }
                  }
                  
                  // Default behavior - show regular password protection screen
                  return (
                    <PasswordProtectionScreen 
                      onUnlock={handleUnlock}
                      reason="startup"
                    />
                  );
                }
                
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
                
                // Check the security settings to determine authentication type for non-test mode
                const securitySettings = localStorage.getItem("doge_security_settings");
                if (securitySettings) {
                  try {
                    const parsedSettings = JSON.parse(securitySettings);
                    
                    // Get explicit flags if available, or fall back to legacy properties
                    const passwordEnabled = parsedSettings.passwordEnabled !== undefined 
                      ? parsedSettings.passwordEnabled 
                      : parsedSettings.passwordProtection;
                      
                    const pinEnabled = parsedSettings.pinEnabled !== undefined 
                      ? parsedSettings.pinEnabled 
                      : parsedSettings.pinProtection;
                    
                    const twoFactorEnabled = parsedSettings.twoFactorEnabled !== undefined
                      ? parsedSettings.twoFactorEnabled
                      : (passwordEnabled && pinEnabled);
                    
                    console.log(`Standard auth - Password: ${passwordEnabled ? 'ENABLED' : 'disabled'}, PIN: ${pinEnabled ? 'ENABLED' : 'disabled'}, 2FA: ${twoFactorEnabled ? 'ENABLED' : 'disabled'}`);
                    
                    // For PIN-only authentication, force the PIN tab
                    if (!passwordEnabled && pinEnabled) {
                      console.log("DEBUG: PIN-only authentication detected, showing PIN tab");
                      return (
                        <PasswordProtectionScreen 
                          onUnlock={handleUnlock}
                          reason="startup"
                          initialTab="pin"
                        />
                      );
                    }
                    
                    // For two-factor authentication, explicitly set auth type to ensure both factors are checked
                    if (passwordEnabled && pinEnabled && twoFactorEnabled) {
                      console.log("DEBUG: Two-factor authentication detected, setting auth type accordingly");
                      localStorage.setItem("doge_test_auth_type", "two_factor");
                    }
                  } catch (error) {
                    console.error("Error parsing security settings:", error);
                  }
                }
                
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