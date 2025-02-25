import { useQuery } from "@tanstack/react-query";
import { SiDogecoin } from "react-icons/si";
import { Send, Download, ShoppingCart, QrCode, Bot, Image, Coins, Contact, RefreshCw } from "lucide-react";
import { type Wallet, type Transaction } from "@shared/schema";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { snapService } from "@/lib/snap-service";

export default function Home() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [refreshing, setRefreshing] = useState(false);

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
      await Promise.all([refetchWallets(), refetchTransactions()]);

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
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin mr-2">
          <RefreshCw className="h-6 w-6 text-primary" />
        </div>
        <p>Loading wallet information...</p>
      </div>
    );
  }

  const mainWallet = wallets[0];

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 max-w-md mx-auto space-y-8 mb-20">
        <div className="text-center space-y-4">
          <div className="relative">
            <SiDogecoin className="h-24 w-24 mx-auto text-primary" />
            <Button 
              variant="ghost" 
              size="sm" 
              className="absolute top-0 right-0 text-primary" 
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <div>
            <h1 className="text-4xl font-bold text-primary">
              Ð{mainWallet?.balance.toFixed(3) || "0.000"}
            </h1>
            <p className="text-muted-foreground bg-red-500/10 text-red-500 inline-block px-2 py-1 rounded-md">
              ${((mainWallet?.balance || 0) * 0.252).toFixed(2)} USD
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          {[
            { icon: Send, label: "Send", onClick: () => navigate("/send-doge") },
            { icon: Download, label: "Receive", onClick: () => navigate("/receive") },
            { icon: ShoppingCart, label: "Buy", onClick: () => navigate("/buy") },
            { icon: QrCode, label: "Scan", onClick: () => navigate("/scan") },
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex flex-col items-center p-4 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="bg-primary/10 p-3 rounded-full mb-2">
                <Icon className="h-6 w-6 text-primary" />
              </div>
              <span className="text-sm">{label}</span>
            </button>
          ))}
        </div>

        <div className="space-y-2 bg-[#F5DEB3]/50 dark:bg-black p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-black dark:text-amber-400">Transactions</h2>
            <button className="text-sm text-primary">See All</button>
          </div>
          <div className="space-y-4">
            {[
              { user: "JoanneisinWonderland", time: "23 days ago", amount: "+0.42", bgColor: "bg-green-50 dark:bg-green-950/30" },
              { user: "Heimdall", time: "a month ago", amount: "+0.001", bgColor: "bg-emerald-50 dark:bg-emerald-950/30" },
              { user: "DAedxa...cRVN", time: "a month ago", amount: "-19.847", bgColor: "bg-rose-50 dark:bg-rose-950/30" }
            ].map((tx, i) => (
              <div key={i} className={`flex items-center justify-between p-3 rounded-lg ${tx.bgColor} border border-[#E6C388]/30 dark:border-primary/20`}>
                <div className="flex flex-col">
                  <h3 className="font-medium text-black dark:text-primary">{tx.user}</h3>
                  <p className="text-sm text-black/70 dark:text-primary/70">{tx.time}</p>
                </div>
                <div className={`px-3 py-1 rounded-full ${
                  tx.amount.startsWith('+') 
                    ? 'text-green-500 bg-green-500/10' 
                    : 'text-red-500 bg-red-500/10'
                }`}>
                  {tx.amount}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background">
        <div className="max-w-md mx-auto grid grid-cols-4 gap-1 p-2">
          {[
            { icon: Contact, label: "Contacts", onClick: () => navigate("/contacts") },
            { icon: Bot, label: "DogeSeekAI", onClick: () => navigate("/ai-chat") },
            { icon: Image, label: "Doginal NFTs", onClick: () => navigate("/inscriptions") },
            { icon: Coins, label: "Tokens", onClick: () => navigate("/tokens") }
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex flex-col items-center p-2 hover:bg-muted/50 rounded-lg transition-colors"
            >
              <Icon className="h-5 w-5 mb-1" />
              <span className="text-xs">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}