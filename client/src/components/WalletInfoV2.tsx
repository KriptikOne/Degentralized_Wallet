import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { snapService } from "@/lib/snap-service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Send, ArrowLeft, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useWallet } from "@/contexts/wallet-context";
import { formatDistanceToNow } from "date-fns";

export function WalletInfoV2() {
  const [, navigate] = useLocation();
  const [sendAmount, setSendAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [showSendPanel, setShowSendPanel] = useState(false);
  const { toast } = useToast();
  
  // Get wallet data from our global context
  const {
    address,
    balance,
    isConnected,
    isLoading,
    lastSynced,
    hasWalletData,
    transactions,
    isTransactionsLoading,
    refreshWalletData,
    refreshTransactions
  } = useWallet();

  // Format the balance for display
  const formattedBalance = balance ? `${balance} DOGE` : "Loading...";
  
  // Calculate USD value
  const [dogeToUsdRate, setDogeToUsdRate] = useState<number | null>(null);
  const [isRateLoading, setIsRateLoading] = useState(false);
  
  // Helper function to add delay between API calls
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  // Function to fetch current DOGE to USD exchange rate from our backend
  const updateExchangeRate = async () => {
    try {
      setIsRateLoading(true);
      // Use our backend proxy endpoint to avoid CORS issues
      const response = await fetch("/api/exchange-rate/doge");
      const data = await response.json();
      
      if (data && data.rate) {
        console.log(`Exchange rate updated: $${data.rate} (source: ${data.source})`);
        setDogeToUsdRate(data.rate);
        return data.rate;
      }
      
      throw new Error("Invalid response from exchange rate API");
    } catch (error) {
      console.error("Error fetching exchange rate:", error);
      // Try to get rate from localStorage as fallback
      const savedSettings = localStorage.getItem("doge_settings");
      if (savedSettings) {
        try {
          const settings = JSON.parse(savedSettings);
          if (settings.manualExchangeRate) {
            const savedRate = parseFloat(settings.manualExchangeRate);
            if (!isNaN(savedRate)) {
              setDogeToUsdRate(savedRate);
              console.log(`Using saved rate from settings: $${savedRate}`);
              return savedRate;
            }
          }
        } catch (e) {
          console.error("Error parsing saved settings:", e);
        }
      }
      
      // Use a default rate if all else fails
      setDogeToUsdRate(0.12);
      return 0.12;
    } finally {
      setIsRateLoading(false);
    }
  };

  // Calculate USD value if we have both balance and exchange rate
  const calculateUsdValue = () => {
    if (balance && dogeToUsdRate) {
      try {
        const balanceValue = parseFloat(balance);
        if (!isNaN(balanceValue)) {
          const usdValue = balanceValue * dogeToUsdRate;
          return `≈ $${usdValue.toFixed(2)} USD`;
        }
      } catch (e) {
        console.error("Error calculating USD value:", e);
      }
    }
    return "";
  };

  // Function to handle the send operation
  const handleSend = async () => {
    if (!sendAmount || !recipientAddress) {
      toast({
        title: "Error",
        description: "Please enter both amount and recipient address",
        variant: "destructive",
      });
      return;
    }
    
    // Validate amount is a valid number
    const amount = parseFloat(sendAmount);
    if (isNaN(amount) || amount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid positive number for the amount",
        variant: "destructive",
      });
      return;
    }
    
    // Basic address validation (should start with D and be reasonable length)
    if (!recipientAddress.startsWith('D') || recipientAddress.length < 30) {
      toast({
        title: "Invalid Address",
        description: "Please enter a valid Dogecoin address starting with 'D'",
        variant: "destructive",
      });
      return;
    }

    try {
      setIsSending(true);
      
      // Validate we have enough balance first
      const currentBalance = parseFloat(balance);
      if (isNaN(currentBalance)) {
        throw new Error("Unable to determine current balance");
      }
      
      if (amount > currentBalance) {
        throw new Error(`Insufficient balance. You have ${currentBalance} DOGE, trying to send ${amount} DOGE`);
      }
      
      const amountInSatoshi = Math.floor(amount * 100000000);
      
      // Implement retry mechanism for better reliability
      let txId: string | null = null;
      let attempts = 0;
      const maxAttempts = 3;
      
      while (!txId && attempts < maxAttempts) {
        try {
          attempts++;
          console.log(`Sending transaction attempt ${attempts}/${maxAttempts}`);
          
          txId = await snapService.sendTransaction(recipientAddress, amountInSatoshi);
          
          if (!txId || typeof txId !== 'string' || txId.length < 10) {
            throw new Error("Invalid transaction ID returned");
          }
        } catch (err) {
          console.error(`Transaction attempt ${attempts} failed:`, err);
          
          if (attempts >= maxAttempts) {
            throw err; // Rethrow the last error if we've exhausted all attempts
          }
          
          // Add exponential backoff between retries
          await delay(1000 * Math.pow(2, attempts - 1));
        }
      }
      
      if (txId) {
        toast({
          title: "Transaction Sent",
          description: `Transaction sent successfully! TxID: ${txId.substring(0, 10)}...`,
        });
        
        setSendAmount("");
        setRecipientAddress("");
        setShowSendPanel(false);
        
        // Refresh the wallet data
        setTimeout(() => {
          refreshWalletData();
          refreshTransactions();
        }, 1000);
      } else {
        throw new Error("Failed to send transaction after multiple attempts");
      }
    } catch (error) {
      console.error("Transaction error:", error);
      toast({
        title: "Transaction Failed",
        description: error instanceof Error ? error.message : "Failed to send transaction",
        variant: "destructive",
      });
    } finally {
      setIsSending(false);
    }
  };

  // If no wallet is connected, show a prompt to connect
  if (!isConnected && !hasWalletData) {
    return (
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Your Wallet</CardTitle>
          <CardDescription>Connect your Dogecoin wallet to get started</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center p-6">
          <p className="text-center mb-4">
            To use this app, you need to connect your Dogecoin wallet
          </p>
          <Button onClick={() => navigate("/connect")}>
            Connect Wallet
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Automatically load exchange rate when component renders
  if (dogeToUsdRate === null && !isRateLoading) {
    updateExchangeRate();
  }
  
  // Listen for wallet balance update events
  useEffect(() => {
    // Handler for wallet_balance_updated event
    const handleBalanceUpdate = (event: any) => {
      if (event.detail && event.detail.balance) {
        console.log("⚡ Wallet balance updated automatically:", event.detail.balance);
        
        // Update the exchange rate with the new balance
        if (!isRateLoading && dogeToUsdRate === null) {
          updateExchangeRate();
        }
      }
    };
    
    // Add event listener
    window.addEventListener('wallet_balance_updated', handleBalanceUpdate);
    
    // Clean up
    return () => {
      window.removeEventListener('wallet_balance_updated', handleBalanceUpdate);
    };
  }, [dogeToUsdRate, isRateLoading]);

  return (
    <Card className="mb-6">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <CardTitle>Your Wallet</CardTitle>
            <CardDescription>Manage your Dogecoin balance</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshWalletData()}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span className="ml-2 hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && !balance ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2 mb-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-muted-foreground">Address:</span>
                <span className="font-mono text-sm">
                  {address ? (
                    `${address.substring(0, 8)}...${address.substring(address.length - 4)}`
                  ) : (
                    <Skeleton className="h-4 w-[100px] inline-block" />
                  )}
                </span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="font-medium text-muted-foreground">Balance:</span>
                <div className="text-right">
                  <div className="font-bold text-xl">{formattedBalance}</div>
                  <div className="text-sm text-muted-foreground">{calculateUsdValue()}</div>
                </div>
              </div>
              
              {lastSynced && (
                <div className="flex items-center justify-end mt-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3 mr-1" />
                  <span>Updated {formatDistanceToNow(lastSynced, { addSuffix: true })}</span>
                </div>
              )}
            </div>
            
            <div className="space-y-4">
              {showSendPanel ? (
                <div className="space-y-3 p-3 border rounded-md">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold">Send DOGE</h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowSendPanel(false)}
                    >
                      <ArrowLeft className="h-4 w-4 mr-1" /> Back
                    </Button>
                  </div>
                  
                  <div className="space-y-2">
                    <div>
                      <Label htmlFor="recipient">Recipient Address</Label>
                      <Input
                        id="recipient"
                        placeholder="Enter Dogecoin address"
                        value={recipientAddress}
                        onChange={(e) => setRecipientAddress(e.target.value)}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="amount">Amount (DOGE)</Label>
                      <Input
                        id="amount"
                        type="number"
                        step="0.1"
                        min="0.1"
                        placeholder="Enter amount to send"
                        value={sendAmount}
                        onChange={(e) => setSendAmount(e.target.value)}
                      />
                    </div>
                    
                    <Button
                      className="w-full"
                      onClick={handleSend}
                      disabled={isSending || isLoading}
                    >
                      {isSending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="mr-2 h-4 w-4" />
                          Send Transaction
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button
                    className="flex-1"
                    onClick={() => setShowSendPanel(true)}
                    disabled={!balance || balance === "Error" || balance === "0" || isLoading}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Send
                  </Button>
                  <Button
                    className="flex-1"
                    variant="outline"
                    onClick={() => navigate("/receive")}
                  >
                    Receive
                  </Button>
                </div>
              )}
              
              {/* Recent transactions section */}
              <div className="mt-6">
                <h3 className="font-semibold mb-2 flex items-center justify-between">
                  <span>Recent Transactions</span>
                  {transactions.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => refreshTransactions()}
                      disabled={isTransactionsLoading}
                      className="h-7 px-2"
                    >
                      {isTransactionsLoading ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                    </Button>
                  )}
                </h3>

                {isTransactionsLoading && transactions.length === 0 ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : transactions.length > 0 ? (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {transactions.slice(0, 5).map((tx) => (
                      <div
                        key={tx.txid}
                        className="p-2 border rounded-md flex justify-between items-center text-sm"
                      >
                        <div className="flex flex-col">
                          <span className="font-mono text-xs">{tx.txid.substring(0, 10)}...</span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(tx.time * 1000).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className={`font-medium ${tx.type === 'received' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                            {tx.type === 'received' ? '+' : '-'}{Math.abs(tx.amount).toFixed(2)} DOGE
                          </span>
                          <div>
                            <Badge variant={tx.confirmations > 0 ? "outline" : "secondary"} className="text-xs">
                              {tx.confirmations > 0 ? `${tx.confirmations} confirms` : 'pending'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                    {transactions.length > 5 && (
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
                  <div className="text-center p-4 text-muted-foreground">
                    No transactions found
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}