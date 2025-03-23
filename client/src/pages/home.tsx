import { useQuery } from "@tanstack/react-query";
import { SiDogecoin } from "react-icons/si";
import { Send, Download, Store, QrCode, Bot, Image, Coins, Contact, RefreshCw, ChevronDown, ChevronUp } from "lucide-react";
import { type Wallet, type Transaction } from "@shared/schema";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { snapService } from "@/lib/snap-service";
import { useExchangeRate } from "@/lib/rate-service";
import { DogeThinking } from "@/components/DogeLoader";
import { useWallet } from "@/contexts/wallet-context";

interface HomeProps {
  setShowGuide: (show: boolean) => void;
}

export default function Home({ setShowGuide }: HomeProps) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [refreshing, setRefreshing] = useState(false);
  
  // Get wallet data from context - moved this up to maintain hook order
  const { isConnected, address, balance, refreshWalletData } = useWallet();
  
  // Use our rate service hook instead of manual state
  const { rate: dogePrice, isLoading: isRateLoading, update: updateExchangeRate } = useExchangeRate();

  // Fetch wallet data
  const { data: wallets = [], isLoading: walletsLoading, refetch: refetchWallets } = useQuery<Wallet[]>({
    queryKey: ["/api/wallets"],
  });

  // Fetch transaction data
  const { data: transactions = [], isLoading: txLoading, refetch: refetchTransactions } = useQuery<Transaction[]>({
    queryKey: ["/api/wallets/1/transactions"],
    enabled: wallets.length > 0,
  });

  // Function to refresh wallet data
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Update exchange rate and wallet data
      await Promise.all([
        updateExchangeRate(),
        refetchWallets(), 
        refetchTransactions()
      ]);

      // Try to get balance from snap if available
      try {
        const balance = await snapService.getBalance();
        // We don't update the state here as the query refetch will handle that
      } catch (err) {
        console.error("Failed to fetch balance from snap:", err);
      }

      toast({
        title: "Updated",
        description: "Your wallet information has been refreshed",
      });
    } catch (err) {
      toast({
        title: "Error",
        description: "Failed to refresh wallet information",
        variant: "destructive",
      });
    } finally {
      setRefreshing(false);
    }
  };

  if (walletsLoading || txLoading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <DogeThinking 
          size="xl" 
          text="Very wallet... Much loading..."
          iconColor="text-amber-500"
        />
      </div>
    );
  }

  const mainWallet = wallets[0];
  
  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 max-w-md w-full mx-auto px-3 sm:px-4 space-y-6 sm:space-y-8 mb-20 pt-4">
        {/* Current Dogecoin Price tag - Floating */}
        <div className="relative text-center">
          <div 
            className="bg-[#FEF5D4] dark:bg-[#2B2312] border border-amber-300/50 dark:border-amber-700/50 text-amber-900 dark:text-amber-200 px-2.5 py-1.5 rounded-full text-sm font-medium shadow-sm flex items-center gap-1.5 cursor-pointer absolute right-0 top-0"
            onClick={updateExchangeRate}
          >
            <SiDogecoin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>${dogePrice.toFixed(4)}</span>
            {isRateLoading && <RefreshCw className="h-3.5 w-3.5 animate-spin ml-1" />}
          </div>
        </div>
        
        {/* MetaMask Wallet Section - Dynamic based on connection state */}
        <div className="bg-card border rounded-lg overflow-hidden shadow-sm">
          <div className="p-4 sm:p-6 space-y-4">
            {/* Wallet Header with balance */}
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-medium">Your Wallet</h3>
                <p className="text-sm text-muted-foreground">{mainWallet?.name || "Main Wallet"}</p>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                {refreshing ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span className="ml-2 hidden sm:inline">Refresh</span>
              </Button>
            </div>
            
            {/* Wallet Balance Display */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Address:</span>
                <span className="text-sm font-mono">
                  {address ? `${address.substring(0, 8)}...${address.substring(address.length - 4)}` : 
                  (mainWallet?.address ? `${mainWallet.address.substring(0, 8)}...${mainWallet.address.substring(mainWallet.address.length - 4)}` : "Not connected")}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Balance:</span>
                <div className="text-right">
                  <div className="font-bold text-lg">
                    {balance || (mainWallet?.balance ? mainWallet.balance : "0")} DOGE
                  </div>
                  <div className="text-xs text-muted-foreground">
                    ${(parseFloat(balance || (mainWallet?.balance?.toString() || "0")) * dogePrice).toFixed(2)} USD
                  </div>
                </div>
              </div>
            </div>
            
            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button 
                className="flex-1"
                onClick={() => navigate("/send")}
              >
                <Send className="mr-2 h-4 w-4" />
                Send
              </Button>
              <Button 
                className="flex-1"
                variant="outline"
                onClick={() => navigate("/receive")}
              >
                <Download className="mr-2 h-4 w-4" />
                Receive
              </Button>
            </div>
          </div>
          
          {/* Recent Transactions */}
          <div className="border-t px-4 py-3 sm:px-6">
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-medium text-sm">Recent Transactions</h4>
              {transactions.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => refetchTransactions()}
                  className="h-8 px-2"
                >
                  <RefreshCw className="h-3 w-3" />
                </Button>
              )}
            </div>
            
            {transactions.length > 0 ? (
              <div className="space-y-2">
                {transactions.slice(0, 3).map((tx) => (
                  <div 
                    key={tx.id}
                    className="flex justify-between items-center py-2 text-sm border-b last:border-0"
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{tx.type === 'send' ? 'Sent' : 'Received'}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(tx.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    <span className={tx.type === 'receive' ? 'text-green-600' : 'text-red-600'}>
                      {tx.type === 'receive' ? '+' : '-'}{tx.amount} DOGE
                    </span>
                  </div>
                ))}
                
                {transactions.length > 3 && (
                  <Button 
                    variant="ghost" 
                    className="w-full text-xs" 
                    onClick={() => navigate("/transactions")}
                  >
                    View all {transactions.length} transactions
                  </Button>
                )}
              </div>
            ) : (
              <div className="text-center py-3 text-muted-foreground text-sm">
                No transactions yet
              </div>
            )}
          </div>
        </div>
        
        {/* Quick Action Buttons */}
        <div className="grid grid-cols-4 gap-2 sm:gap-4">
          {[
            { icon: Send, label: "Send", onClick: () => navigate("/send") },
            { icon: Download, label: "Receive", onClick: () => navigate("/receive") },
            { icon: Store, label: "Shop", onClick: () => navigate("/shop") },
            { icon: QrCode, label: "Scan", onClick: () => navigate("/scan") },
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex flex-col items-center p-2 sm:p-4 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="bg-primary/10 p-2 sm:p-3 rounded-full mb-1 sm:mb-2">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
              </div>
              <span className="text-xs sm:text-sm">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background z-10">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1 p-1 sm:p-2">
          {[
            { icon: Contact, label: "Contacts", onClick: () => navigate("/contacts") },
            { icon: Bot, label: "DogeSeekAI", onClick: () => setShowGuide(true) },
            { icon: Image, label: "NFTs", onClick: () => navigate("/inscriptions") },
            { icon: Coins, label: "Tokens", onClick: () => navigate("/tokens") }
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex flex-col items-center p-1 sm:p-2 hover:bg-muted/50 rounded-lg transition-colors"
            >
              <Icon className="h-4 w-4 sm:h-5 sm:w-5 mb-1" />
              <span className="text-[10px] sm:text-xs">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}