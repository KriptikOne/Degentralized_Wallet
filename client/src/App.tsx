import { Switch, Route } from "wouter";
import { useState, useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/providers/theme-provider";
import { NotificationsProvider } from "@/lib/notifications-context";
import { WalletProvider } from "@/contexts/wallet-context";
import { TransactionMonitorInitializer } from "@/components/TransactionMonitorInitializer";
import { rateService } from "@/lib/rate-service";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import CreateWallet from "@/pages/create-wallet";
import ImportWallet from "@/pages/import-wallet";
import Inscriptions from "@/pages/inscriptions";
import ConnectWallet from "@/pages/connect-wallet";
import AIChat from "@/pages/ai-chat";
import Settings from "@/pages/settings";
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
import { DogeGuide } from "@/components/DogeGuide";

function Router() {
  const [showGuide, setShowGuide] = useState(false);
  
  return (
    <div className="min-h-screen bg-background">
      <NavHeader />
      <main className="container mx-auto px-4 py-8 dark:bg-black">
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
          <Route path="/contacts" component={Contacts} />
          <Route path="/shop" component={Shop} />
          <Route path="/scan" component={Scan} />
          <Route path="/send" component={Send} />
          <Route path="/receive" component={Receive} />
          <Route path="/loading-demo" component={LoadingDemo} />
          <Route path="/rate-test" component={RateTest} />
          <Route component={NotFound} />
        </Switch>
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
  // Initialize rate service and apply custom cursor when the app loads
  useEffect(() => {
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
    
    // Clean up rate service on unmount
    return () => {
      rateService.cleanup();
    };
  }, []);
  
  return (
    <ThemeProvider defaultTheme="system">
      <QueryClientProvider client={queryClient}>
        <NotificationsProvider>
          <WalletProvider>
            <Router />
            <TransactionMonitorInitializer />
            <Toaster />
          </WalletProvider>
        </NotificationsProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;