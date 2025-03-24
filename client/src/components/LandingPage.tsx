import React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';

interface LandingPageProps {
  onLogin: () => void;
  onCreateNew: () => void;
  onEnableDemo: () => void;
}

export function LandingPage({ onLogin, onCreateNew, onEnableDemo }: LandingPageProps) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState<string>("welcome");
  const [_, navigate] = useLocation();
  
  const setupDemoMode = () => {
    try {
      // Setup demo wallet
      const demoWallet = {
        id: 1,
        name: "Demo Wallet",
        address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH", // Creator's permanent address
        balance: 14250.75,
        createdAt: new Date().toISOString(),
        isDemo: true
      };
      
      // Set up demo wallet
      localStorage.setItem('doge_wallets', JSON.stringify([demoWallet]));
      localStorage.setItem('doge_current_wallet', '1');
      localStorage.setItem('doge_demo_mode', 'true');
      
      // Set demo transaction data
      const demoTransactions = [
        {
          id: "demo-tx-1",
          amount: 500,
          from: "Your Previous Wallet",
          to: demoWallet.address,
          timestamp: Date.now() - 86400000 * 7, // 7 days ago
          confirmations: 120,
          fee: 1.2,
          type: "received",
          status: "confirmed"
        },
        {
          id: "demo-tx-2",
          amount: 50,
          from: demoWallet.address,
          to: "DMxVr5cBYmxrAzMjWYwTxehjjxGrrtRBnt",
          timestamp: Date.now() - 86400000 * 3, // 3 days ago
          confirmations: 42,
          fee: 0.8,
          type: "sent",
          status: "confirmed"
        },
        {
          id: "demo-tx-3",
          amount: 1250.25,
          from: "DTnt5B8mTXcDtoUdnhtQvTKYXgM6MHaLfm",
          to: demoWallet.address,
          timestamp: Date.now() - 86400000, // 1 day ago
          confirmations: 15,
          fee: 0.5,
          type: "received",
          status: "confirmed"
        }
      ];
      localStorage.setItem('doge_transactions', JSON.stringify(demoTransactions));
      
      // Set user as logged in for demo mode
      localStorage.setItem('doge_logged_in', 'true');
      
      // Call the onEnableDemo callback
      onEnableDemo();
      
      toast({
        title: "Demo Mode Enabled",
        description: "You are now using DogeWallet in demo mode with sample data.",
      });
    } catch (error) {
      console.error("Error setting up demo mode:", error);
      toast({
        title: "Error",
        description: "Failed to enable demo mode. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-background to-muted p-4">
      <div className="flex flex-col items-center mb-8">
        <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-4 animate-pulse">
          <img 
            src="/DogeWallet_icon.png" 
            alt="DogeWallet Logo" 
            className="w-20 h-20 object-contain" 
            onError={(e) => {
              console.error("Error loading logo");
              e.currentTarget.src = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCI+PGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iNDUiIGZpbGw9IiNGQUMwNDAiLz48dGV4dCB4PSI1MCIgeT0iNjAiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIyMCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iIzAwMCI+RG9nZTwvdGV4dD48L3N2Zz4=";
            }}
          />
        </div>
        <h1 className="text-4xl font-bold text-center bg-gradient-to-r from-orange-500 to-amber-500 bg-clip-text text-transparent">
          DogeWallet
        </h1>
        <p className="text-center text-muted-foreground mt-2 max-w-md">
          A cutting-edge Dogecoin wallet with DRC-20 token support and AI-assistance
        </p>
      </div>
      
      <Card className="w-full max-w-md mx-auto shadow-lg border-primary/20">
        <CardHeader>
          <h2 className="text-xl font-semibold text-center">DogeWallet Access</h2>
        </CardHeader>
        
        <CardContent>
          <Tabs 
            defaultValue="welcome" 
            value={activeTab} 
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="welcome">Welcome</TabsTrigger>
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="create">Create</TabsTrigger>
            </TabsList>
            
            <TabsContent value="welcome" className="mt-0">
              <div className="space-y-4 py-2">
                <p className="text-center font-medium">
                  Welcome to DogeWallet - Your gateway to the Dogecoin ecosystem
                </p>
                
                <div className="grid gap-3">
                  <Button 
                    onClick={() => setActiveTab("login")}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                  >
                    Login to Your Wallet
                  </Button>
                  
                  <Button 
                    onClick={() => setActiveTab("create")}
                    variant="outline"
                  >
                    Create New Wallet
                  </Button>
                  
                  <Button 
                    onClick={setupDemoMode}
                    variant="ghost"
                    className="text-muted-foreground"
                  >
                    Try Demo Mode
                  </Button>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="login" className="mt-0">
              <div className="space-y-4 py-2">
                <p className="text-center">
                  Log in to access your wallet and manage your Dogecoin
                </p>
                
                <div className="grid gap-3">
                  <Button 
                    onClick={onLogin}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                  >
                    Login to Existing Wallet
                  </Button>
                  
                  <Button 
                    onClick={() => setActiveTab("welcome")}
                    variant="outline"
                  >
                    Back to Welcome
                  </Button>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="create" className="mt-0">
              <div className="space-y-4 py-2">
                <p className="text-center">
                  Create a new wallet to start your Dogecoin journey
                </p>
                
                <div className="grid gap-3">
                  <Button 
                    onClick={onCreateNew}
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600"
                  >
                    Create New Wallet
                  </Button>
                  
                  <Button 
                    onClick={() => navigate("/import")}
                    variant="outline"
                  >
                    Import Existing Wallet
                  </Button>
                  
                  <Button 
                    onClick={() => setActiveTab("welcome")}
                    variant="ghost"
                  >
                    Back to Welcome
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        
        <CardFooter className="flex justify-between items-center">
          <p className="text-xs text-muted-foreground">
            Secured with blockchain technology
          </p>
          <Button
            variant="link"
            className="p-0 h-auto text-xs text-muted-foreground"
            onClick={() => navigate("/auth-test")}
          >
            Testing Options
          </Button>
        </CardFooter>
      </Card>
      
      <div className="mt-8 text-center text-xs text-muted-foreground">
        © 2025 DogeWallet | <Button variant="link" className="p-0 h-auto text-xs text-muted-foreground" onClick={() => navigate("/auth-test")}>Test Authentication</Button>
      </div>
    </div>
  );
}

export default LandingPage;