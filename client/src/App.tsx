import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/providers/theme-provider";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import CreateWallet from "@/pages/create-wallet";
import ImportWallet from "@/pages/import-wallet";
import Inscriptions from "@/pages/inscriptions";
import ConnectWallet from "@/pages/connect-wallet";
import AIChat from "@/pages/ai-chat";
import NavHeader from "@/components/nav-header";
import Tokens from "./pages/tokens"; // Added import for Tokens component

function Router() {
  return (
    <div className="min-h-screen bg-background">
      <NavHeader />
      <main className="container mx-auto px-4 py-8 dark:bg-black">
      </main>
      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t">
        <div className="grid grid-cols-5 p-2">
          <button className="flex flex-col items-center p-2">
            <img src="/wallet.png" className="w-6 h-6 mb-1" alt="Wallet" />
            <span className="text-xs">Wallet</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <img src="/collect.png" className="w-6 h-6 mb-1" alt="Collect" />
            <span className="text-xs">Collect</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <img src="/home.png" className="w-6 h-6 mb-1" alt="Home" />
            <span className="text-xs">Home</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <img src="/trade.png" className="w-6 h-6 mb-1" alt="Trade" />
            <span className="text-xs">Trade</span>
          </button>
          <button className="flex flex-col items-center p-2">
            <img src="/discover.png" className="w-6 h-6 mb-1" alt="Discover" />
            <span className="text-xs">Discover</span>
          </button>
        </div>
      </div>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/create" component={CreateWallet} />
          <Route path="/import" component={ImportWallet} />
          <Route path="/inscriptions" component={Inscriptions} />
          <Route path="/connect" component={ConnectWallet} />
          <Route path="/ai-chat" component={AIChat} />
          <Route path="/tokens" component={Tokens} /> {/* Added route for Tokens */}
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="system">
      <QueryClientProvider client={queryClient}>
        <Router />
        <Toaster />
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;