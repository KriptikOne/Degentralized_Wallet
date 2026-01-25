import { useQuery } from "@tanstack/react-query";
import { SiDogecoin } from "react-icons/si";
import { Send, Download, Store, QrCode, Bot, Image, Coins, Contact, RefreshCw, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Package } from "lucide-react";
import TransactionDetails from "@/components/TransactionDetails";
import { type Wallet, type Transaction } from "@shared/schema";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { snapService } from "@/lib/snap-service";
import { useExchangeRate } from "@/lib/rate-service";
import { RateDisplayDemo } from "@/components/RateDisplayDemo";
import { DogeThinking } from "@/components/DogeLoader";
import { useWallet } from "@/contexts/wallet-context";
import { useNotifications } from "@/lib/notifications-context";

interface HomeProps {
  setShowGuide: (show: boolean) => void;
}

export default function Home({ setShowGuide }: HomeProps) {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [expandedTransactions, setExpandedTransactions] = useState<Set<string>>(new Set());
  const TRANSACTIONS_PER_PAGE = 25;

  const toggleTransactionExpansion = (txid: string) => {
    setExpandedTransactions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(txid)) {
        newSet.delete(txid);
      } else {
        newSet.add(txid);
      }
      return newSet;
    });
  };
  
  // Use the wallet context
  const {
    address,
    balance,
    isConnected,
    isLoading: walletLoading,
    transactions,
    isTransactionsLoading,
    refreshWalletData,
    refreshTransactions
  } = useWallet();
  
  // Use our rate service hook instead of manual state
  const { rate: dogePrice, isLoading: isRateLoading, update: updateExchangeRate } = useExchangeRate();
  
  // Get notification count for conditional pulsing
  const { totalCount } = useNotifications();

  // Function to refresh wallet data
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Update exchange rate and wallet data from context
      await Promise.all([
        updateExchangeRate(),
        refreshWalletData(),
        refreshTransactions()
      ]);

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

  if (walletLoading || isTransactionsLoading) {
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

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 max-w-md w-full mx-auto px-3 sm:px-4 space-y-6 sm:space-y-8 mb-20 pt-4">
        <div className="text-center space-y-3 sm:space-y-4">
          <div className="relative">
            <SiDogecoin className={`h-16 w-16 sm:h-24 sm:w-24 mx-auto text-primary ${totalCount > 0 ? 'doge-glow-pulse-slow' : 'doge-glow-strong'}`} />
            
            {/* Current Dogecoin Price */}
            <div 
              className="absolute -top-10 -right-2 sm:-top-10 sm:right-2 bg-[#FEF5D4] dark:bg-[#2B2312] border border-amber-300/50 dark:border-amber-700/50 text-amber-900 dark:text-amber-200 px-2.5 py-1.5 rounded-full text-sm font-medium shadow-sm flex items-center gap-1.5 cursor-pointer"
              onClick={updateExchangeRate}
            >
              <SiDogecoin className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>${dogePrice.toFixed(4)}</span>
              {isRateLoading && <RefreshCw className="h-3.5 w-3.5 animate-spin ml-1 doge-glow-strong" />}
            </div>
            
            <Button 
              variant="ghost" 
              size="sm" 
              className="absolute top-0 right-1 sm:right-4 text-primary h-8 w-8" 
              onClick={handleRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''} doge-glow-strong`} />
            </Button>
          </div>
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-primary doge-glow-text">
              Ð{balance ? parseFloat(balance).toFixed(3) : "0.000"}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground bg-amber-100/20 dark:bg-amber-950/40 text-black dark:text-amber-400 inline-block px-2 py-1 rounded-md">
              ${(parseFloat(balance || "0") * dogePrice).toFixed(2)} USD
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-4">
          {[
            { icon: Send, label: "Send", onClick: () => navigate("/send") },
            { icon: Download, label: "Receive", onClick: () => navigate("/receive") },
            { icon: Store, label: "Stores", onClick: () => navigate("/store-finder") },
            { icon: QrCode, label: "Scan", onClick: () => navigate("/scan") },
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex flex-col items-center p-2 sm:p-4 rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="bg-primary/10 p-2 sm:p-3 rounded-full mb-1 sm:mb-2">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary doge-glow-strong" />
              </div>
              <span className="text-xs sm:text-sm">{label}</span>
            </button>
          ))}
        </div>

        {/* Removed Rate Service Demo Panel */}

        <div className="space-y-2 bg-[#F5DEB3]/50 dark:bg-black p-3 sm:p-4 rounded-lg">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-medium text-black dark:text-amber-400 doge-glow-text">
              Transactions {transactions && transactions.length > 0 && `(${transactions.length})`}
            </h2>
            <div className="flex items-center gap-2">
              {!showAllTransactions && transactions && transactions.length > 3 && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowAllTransactions(true)}
                  className="text-xs text-black/70 dark:text-primary/70 hover:text-black dark:hover:text-primary"
                >
                  Show All
                </Button>
              )}
              {showAllTransactions && (
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => {
                    setShowAllTransactions(false);
                    setCurrentPage(1);
                  }}
                  className="text-xs text-black/70 dark:text-primary/70 hover:text-black dark:hover:text-primary"
                >
                  Show Less
                </Button>
              )}
              {isTransactionsLoading && <RefreshCw className="h-4 w-4 animate-spin doge-glow-strong" />}
            </div>
          </div>
          
          {transactions && transactions.length > 0 ? (
            <>
              <div className="space-y-3 sm:space-y-4 max-h-[600px] overflow-y-auto">
                {(() => {
                  const displayTransactions = showAllTransactions ? transactions : transactions.slice(0, 3);
                  const paginatedTransactions = showAllTransactions 
                    ? displayTransactions.slice((currentPage - 1) * TRANSACTIONS_PER_PAGE, currentPage * TRANSACTIONS_PER_PAGE)
                    : displayTransactions;
                  
                  return paginatedTransactions.map((tx, i) => {
                    // Format the timestamp - tx.time is already an ISO string
                    const txDate = new Date(tx.time);
                    const now = new Date();
                    const diffMs = now.getTime() - txDate.getTime();
                    const diffMinutes = Math.floor(diffMs / (1000 * 60));
                    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                    
                    let timeStr = "";
                    if (diffMinutes < 1) {
                      timeStr = "Just now";
                    } else if (diffMinutes < 60) {
                      timeStr = `${diffMinutes} min${diffMinutes > 1 ? 's' : ''} ago`;
                    } else if (diffHours < 24) {
                      timeStr = `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
                    } else if (diffDays === 1) {
                      timeStr = "Yesterday";
                    } else if (diffDays < 30) {
                      timeStr = `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
                    } else {
                      const diffMonths = Math.floor(diffDays / 30);
                      timeStr = `${diffMonths} month${diffMonths > 1 ? 's' : ''} ago`;
                    }
                    
                    // Shortened address or recipient
                    const userStr = tx.address ? 
                      (tx.address.length > 12 ? `${tx.address.slice(0, 6)}...${tx.address.slice(-4)}` : tx.address) : 
                      "Unknown";
                    
                    return (
                      <div key={`${tx.txid}-${i}`} className="p-2 sm:p-3 rounded-lg bg-[#F5DEB3]/30 dark:bg-black/80 border border-[#E6C388]/30 dark:border-primary/20">
                        <div className="flex items-center justify-between">
                          <div className="flex flex-col">
                            <h3 className="font-medium text-sm sm:text-base text-black dark:text-primary overflow-hidden text-ellipsis max-w-[180px]">{userStr}</h3>
                            <p className="text-xs sm:text-sm text-black/70 dark:text-primary/70">{timeStr}</p>
                            <p className="text-xs text-black/50 dark:text-primary/50 font-mono">{tx.txid.substring(0, 12)}...</p>
                          </div>
                          <div className={`px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm ${
                            tx.type === 'received' 
                              ? 'text-green-500 bg-green-500/10' 
                              : 'text-red-500 bg-red-500/10'
                          }`}>
                            {tx.type === 'received' ? '+' : '-'}{Math.abs(tx.amount).toFixed(4)} DOGE
                          </div>
                        </div>
                        <TransactionDetails
                          txid={tx.txid}
                          isExpanded={expandedTransactions.has(tx.txid)}
                          onToggle={() => toggleTransactionExpansion(tx.txid)}
                        />
                      </div>
                    );
                  });
                })()}
              </div>
              
              {/* Pagination Controls */}
              {showAllTransactions && Math.ceil(transactions.length / TRANSACTIONS_PER_PAGE) > 1 && (
                <div className="flex items-center justify-between mt-4 p-2 bg-[#F5DEB3]/30 dark:bg-black/60 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="text-xs"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(Math.ceil(transactions.length / TRANSACTIONS_PER_PAGE), prev + 1))}
                      disabled={currentPage === Math.ceil(transactions.length / TRANSACTIONS_PER_PAGE)}
                      className="text-xs"
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="text-xs text-black/70 dark:text-primary/70">
                    Page {currentPage} of {Math.ceil(transactions.length / TRANSACTIONS_PER_PAGE)}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center p-4 text-black/60 dark:text-white/60 italic">
              {isTransactionsLoading 
                ? "Loading transactions..." 
                : "No transactions found"}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background z-10">
        <div className="max-w-md mx-auto grid grid-cols-5 gap-1 p-1 sm:p-2">
          {[
            { icon: Contact, label: "Contacts", onClick: () => navigate("/contacts") },
            { icon: Bot, label: "DogeSeekAI", onClick: () => setShowGuide(true) },
            { icon: Image, label: "NFTs", onClick: () => navigate("/inscriptions") },
            { icon: Coins, label: "Tokens", onClick: () => navigate("/tokens") },
            { icon: Package, label: "UTXOs", onClick: () => navigate("/utxo-manager") }
          ].map(({ icon: Icon, label, onClick }) => (
            <button
              key={label}
              onClick={onClick}
              className="flex flex-col items-center p-1 sm:p-2 hover:bg-muted/50 rounded-lg transition-colors"
            >
              <Icon className="h-4 w-4 sm:h-5 sm:w-5 mb-1 doge-glow-strong" />
              <span className="text-[10px] sm:text-xs">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}