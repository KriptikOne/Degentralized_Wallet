import React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import ResetAppButton from './ResetAppButton';

interface LandingPageProps {
  onLogin: () => void;
  onCreateNew: () => void;
  onEnableDemo: () => void;
}

export function LandingPage({ onLogin, onCreateNew, onEnableDemo }: LandingPageProps) {
  const { toast } = useToast();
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
      localStorage.setItem('doge_wallet_connection', 'demo');
      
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
      
      // Create test user profile with standard test credentials
      const testUser = {
        username: "DeezNuts",
        password: "DOGECOIN", // Standard test password
        pin: "4269",         // Standard test PIN
        email: "deez@dogewallet.com",
        profilePicture: null,
        bio: "This is a test account for demonstration purposes. Password: DOGECOIN, PIN: 4269",
        walletAddress: demoWallet.address,
        socialLinks: {
          twitter: "dogecoin",
          github: "dogecoin",
          instagram: "dogecoinfoundation",
          website: "dogecoin.com"
        },
        createdAt: new Date().toISOString()
      };
      
      // Save user to localStorage
      localStorage.setItem("doge_current_user", JSON.stringify(testUser));
      
      // Add to users list if not already present
      const users = JSON.parse(localStorage.getItem("doge_users") || "[]");
      if (!users.some((u: any) => u.username === testUser.username)) {
        users.push(testUser);
        localStorage.setItem("doge_users", JSON.stringify(users));
      }
      
      // Set user as logged in for demo mode
      localStorage.setItem('doge_logged_in', 'true');
      
      // Call the onEnableDemo callback
      onEnableDemo();
      
      // Navigate to home page
      navigate("/home");
      
      toast({
        title: "Demo Mode Enabled",
        description: "You are now using DogeWallet in demo mode with test user DeezNuts.",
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

  // Function to enter test mode
  const setupTestMode = () => {
    try {
      // Set the test mode flag
      localStorage.setItem('doge_test_mode', 'true');
      localStorage.setItem('doge_wallet_connection', 'test');
      
      // Create test user profile with standard test credentials
      const testUser = {
        username: "DeezNuts",
        password: "DOGECOIN", // Standard test password
        pin: "4269",         // Standard test PIN
        email: "deez@dogewallet.com",
        profilePicture: null,
        bio: "This is a test account for authentication testing. Password: DOGECOIN, PIN: 4269",
        walletAddress: "DG2YpkgqXXXXXXXXXXXXXXXXXXXXXXX",
        socialLinks: {
          twitter: "dogecoin",
          github: "dogecoin",
          instagram: "dogecoinfoundation",
          website: "dogecoin.com"
        },
        createdAt: new Date().toISOString()
      };
      
      // Save to localStorage for testing
      localStorage.setItem("doge_test_user", JSON.stringify(testUser));
      
      // Also add to users list if not already present
      const users = JSON.parse(localStorage.getItem("doge_users") || "[]");
      if (!users.some((u: any) => u.username === testUser.username)) {
        users.push(testUser);
        localStorage.setItem("doge_users", JSON.stringify(users));
      }
      
      // Set standard test credentials in localStorage for auth testing
      localStorage.setItem('doge_test_username', 'DeezNuts');
      localStorage.setItem('doge_test_password', 'DOGECOIN');
      localStorage.setItem('doge_test_pin', '4269');
      
      // Navigate to the test panel
      navigate("/auth-test");
      
      toast({
        title: "Test Mode Activated",
        description: "You are now in testing mode with standardized test credentials: DeezNuts/DOGECOIN/4269",
      });
    } catch (error) {
      console.error("Error entering test mode:", error);
      toast({
        title: "Error",
        description: "Failed to enter test mode. Please try again.",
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
          <h2 className="text-xl font-semibold text-center">Welcome to DogeWallet</h2>
          <p className="text-center text-muted-foreground">
            Your gateway to the Dogecoin ecosystem
          </p>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-5 py-2">
            <div className="grid gap-3">
              <Button 
                onClick={() => {
                  // Check if we're in test or demo mode
                  const isTestMode = localStorage.getItem("doge_test_mode") === "true";
                  const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
                  
                  if (isTestMode || isDemoMode) {
                    // Create test user profile with standard test credentials
                    const testUser = {
                      username: "DeezNuts",
                      password: "DOGECOIN", // Standard test password
                      pin: "4269",         // Standard test PIN
                      email: "deez@dogewallet.com",
                      profilePicture: null,
                      bio: "This is a test account for demonstration purposes. Password: DOGECOIN, PIN: 4269",
                      walletAddress: "DG2YpkgqXXXXXXXXXXXXXXXXXXXXXXX",
                      socialLinks: {
                        twitter: "dogecoin",
                        github: "dogecoin",
                        instagram: "dogecoinfoundation",
                        website: "dogecoin.com"
                      },
                      createdAt: new Date().toISOString()
                    };
                    
                    // Save to localStorage
                    localStorage.setItem("doge_current_user", JSON.stringify(testUser));
                    
                    // Also add to users list if not already present
                    const users = JSON.parse(localStorage.getItem("doge_users") || "[]");
                    if (!users.some((u: any) => u.username === testUser.username)) {
                      users.push(testUser);
                      localStorage.setItem("doge_users", JSON.stringify(users));
                    }
                    
                    // Set user as logged in
                    localStorage.setItem("doge_logged_in", "true");
                    
                    // Navigate to home
                    navigate("/home");
                    
                    toast({
                      title: "Test User Created",
                      description: "Using test credentials: Username: DeezNuts, Password: DOGECOIN, PIN: 4269",
                    });
                  } else {
                    // Regular flow - call the onCreateNew function
                    onCreateNew();
                  }
                }}
                className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 py-6"
              >
                Continue to App
              </Button>
              
              <Button 
                onClick={setupDemoMode}
                variant="outline"
                className="py-6"
              >
                Try Demo Mode
              </Button>
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="flex justify-end items-center">
          <Button
            variant="link"
            className="p-0 h-auto text-xs text-muted-foreground"
            onClick={setupTestMode}
          >
            Testing Options
          </Button>
        </CardFooter>
      </Card>
      
      <div className="mt-8 text-center text-xs text-muted-foreground">
        © 2025 DogeWallet
      </div>
    </div>
  );
}

export default LandingPage;