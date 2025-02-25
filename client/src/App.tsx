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
import Settings from "@/pages/settings";
import NavHeader from "@/components/nav-header";
import Tokens from "./pages/tokens";
import Dunes from "./pages/dunes";
import Contacts from "./pages/contacts";
import DRC20 from "./pages/drc20"; // Import the DRC20 component

function Router() {
  return (
    <div className="min-h-screen bg-background">
      <NavHeader />
      <main className="container mx-auto px-4 py-8 dark:bg-black">
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/create" component={CreateWallet} />
          <Route path="/import" component={ImportWallet} />
          <Route path="/inscriptions" component={Inscriptions} />
          <Route path="/connect" component={ConnectWallet} />
          <Route path="/ai-chat" component={AIChat} />
          <Route path="/tokens" component={Tokens} />
          <Route path="/dunes" component={Dunes} />
          <Route path="/settings" component={Settings} />
          <Route path="/contacts" component={Contacts} />
          <Route path="/drc20" component={DRC20} /> {/* Add the DRC20 route */}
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