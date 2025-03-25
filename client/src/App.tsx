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
      
      // Check if in demo mode - special handling for demo mode
      const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
      if (isDemoMode) {
        console.log("Demo mode detected, ensuring proper login state");
        // In demo mode, always set logged in to true
        localStorage.setItem("doge_logged_in", "true");
        setIsLoggedIn(true);
        
        // Make sure we have a minimal wallet in demo mode
        if (!localStorage.getItem("doge_wallets")) {
          const demoWallet = {
            id: 1,
            name: "Demo Wallet",
            address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH",
            balance: 14250.75,
            createdAt: new Date().toISOString(),
            isDemo: true
          };
          
          localStorage.setItem("doge_wallets", JSON.stringify([demoWallet]));
          localStorage.setItem("doge_current_wallet", "1");
        }
      } else {
        setIsLoggedIn(loggedInStatus);
      }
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
      // Check if in demo mode - special handling for demo mode authentication
      const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
      if (isDemoMode) {
        console.log("Demo mode detected, bypassing authentication requirements");
        // In demo mode, bypass authentication requirements
        setRequiresAuth(false);
        setIsAuthenticated(true);
        return;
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
        }
      } else {
        // No security settings, no auth required
        setIsAuthenticated(true);
      }
    } catch (error) {
      console.error("Error checking security settings:", error);
      // On error, don't block access
      setIsAuthenticated(true);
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
    
    // Clean up on unmount
    return () => {
      rateService.cleanup();
      if (autoLockCleanup) autoLockCleanup();
      window.removeEventListener("storage", handleLogout);
    };
  }, [isLoggedIn, isAuthenticated, requiresAuth]);
  
  // Handle successful login
  const handleLogin = () => {
    setIsLoggedIn(true);
  };
  
  // Handle successful authentication
  const handleUnlock = () => {
    setIsAuthenticated(true);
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
            {!hasWallets() && !isLoggedIn ? (
              // Initial app state - show landing page
              <LandingPage 
                onLogin={() => {
                  localStorage.setItem('redirect_after_login', '/');
                  navigate("/");
                  handleLogin(); // This will update the state to show the login screen
                }}
                onCreateNew={handleCreateNew}
                onEnableDemo={handleEnableDemo}
              />
            ) : hasWallets() && !isLoggedIn ? (
              // Has wallets but not logged in - show login screen
              <LoginScreen 
                onLogin={handleLogin}
                initialTab="login"
              />
            ) : !isAuthenticated && requiresAuth ? (
              // Logged in but auth required - show password/PIN screen
              <PasswordProtectionScreen 
                onUnlock={handleUnlock}
                reason="startup"
              />
            ) : (
              // Fully authenticated - show main app
              <>
                <Router />
                <TransactionMonitorInitializer />
              </>
            )}
            <Toaster />
          </WalletProvider>
        </NotificationsProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;