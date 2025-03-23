import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { snapService } from "@/lib/snap-service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, Send, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocation } from "wouter";

interface Transaction {
  txid: string;
  amount: number;
  confirmations: number;
  time: number;
  type: "received" | "sent";
}

// Function to fetch current DOGE to USD exchange rate from our backend
async function fetchCurrentExchangeRate(): Promise<number> {
  try {
    // Use our backend proxy endpoint to avoid CORS issues
    const response = await fetch("/api/exchange-rate/doge");
    const data = await response.json();
    
    if (data && data.rate) {
      console.log(`Exchange rate fetched (source: ${data.source}): $${data.rate}`);
      return data.rate;
    }
    
    throw new Error("Invalid response from exchange rate API");
  } catch (error) {
    console.error("Error fetching exchange rate:", error);
    return 0.12; // Fallback default rate
  }
}

export function WalletInfo() {
  const [, navigate] = useLocation();
  const [address, setAddress] = useState("");
  const [balance, setBalance] = useState("");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sendAmount, setSendAmount] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [dogeToUsdRate, setDogeToUsdRate] = useState(0.12);
  const [isRateLoading, setIsRateLoading] = useState(false);
  const { toast } = useToast();

  // Helper function to add delay between API calls
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const fetchWalletInfo = async () => {
    try {
      setLoading(true);
      console.log("Fetching wallet information...");
      
      // Check if we have a cached address first before trying to fetch everything
      const cachedAddress = localStorage.getItem('doge_cached_address');
      if (cachedAddress) {
        setAddress(cachedAddress);
        console.log("Using cached address while fetching fresh data");
      }
      
      // Use Promise.allSettled to fetch all data in parallel with independent error handling
      // This prevents one failure from blocking the others
      const results = await Promise.allSettled([
        // Wrap in retry logic for better reliability
        (async () => {
          try {
            const address = await snapService.getAddress();
            // Cache the address for future use in case of connection issues
            if (address) {
              localStorage.setItem('doge_cached_address', address);
            }
            return address;
          } catch (error) {
            console.error("Address fetch failed, attempting retry", error);
            // Add a small delay and retry once more
            await delay(800);
            return snapService.getAddress();
          }
        })(),
        
        // Small delay for the second request to avoid rate limiting
        (async () => {
          await delay(300);
          try {
            return snapService.getBalance();
          } catch (error) {
            console.error("Balance fetch failed, attempting retry", error);
            // Add a small delay and retry once more
            await delay(800);
            return snapService.getBalance();
          }
        })(),
        
        // Another small delay for the third request
        (async () => {
          await delay(600); 
          try {
            return snapService.getTransactions();
          } catch (error) {
            console.error("Transactions fetch failed, attempting retry", error);
            // Add a small delay and retry once more
            await delay(800);
            return snapService.getTransactions();
          }
        })()
      ]);
      
      let updateSuccess = false;
      
      // Handle address result
      if (results[0].status === 'fulfilled') {
        const fetchedAddress = results[0].value;
        console.log("Address retrieved successfully:", fetchedAddress.substring(0, 10) + "...");
        setAddress(fetchedAddress);
        updateSuccess = true;
      } else {
        console.error("Error fetching address:", results[0].reason);
        // Only show toast if we don't have a cached address
        if (!cachedAddress) {
          toast({
            title: "Address Fetch Failed",
            description: "Could not retrieve your wallet address. Please check your MetaMask connection.",
            variant: "destructive",
          });
        }
      }
      
      // Handle balance result
      if (results[1].status === 'fulfilled') {
        const fetchedBalance = results[1].value;
        console.log("Balance fetched successfully:", fetchedBalance);
        setBalance(fetchedBalance);
        
        // Cache the balance for future use
        localStorage.setItem('doge_cached_balance', fetchedBalance);
        localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
        
        updateSuccess = true;
      } else {
        console.error("Error fetching balance:", results[1].reason);
        
        // Try to use cached balance if available and not too old
        const cachedBalance = localStorage.getItem('doge_cached_balance');
        const cachedTimestamp = localStorage.getItem('doge_cached_balance_timestamp');
        
        if (cachedBalance && cachedTimestamp) {
          const age = Date.now() - parseInt(cachedTimestamp);
          const ONE_HOUR = 60 * 60 * 1000;
          
          if (age < ONE_HOUR) {
            console.log("Using cached balance:", cachedBalance);
            setBalance(cachedBalance);
            toast({
              title: "Using Cached Balance",
              description: "Connected to wallet but using cached balance data",
            });
          } else {
            toast({
              title: "Balance Update Failed",
              description: "Could not retrieve your balance, please try again later",
              variant: "destructive",
            });
            // Set a placeholder to indicate failure
            setBalance("Error");
          }
        } else {
          toast({
            title: "Balance Update Failed",
            description: "Could not retrieve your balance, please try again later",
            variant: "destructive",
          });
          // Set a placeholder to indicate failure
          setBalance("Error");
        }
      }
      
      // Handle transactions result
      if (results[2].status === 'fulfilled') {
        const fetchedTransactions = results[2].value;
        console.log("Transactions fetched:", fetchedTransactions?.length || 0);
        
        // Validate transaction data and handle empty arrays gracefully
        if (fetchedTransactions && Array.isArray(fetchedTransactions)) {
          // Limit transactions to 36 most recent (FIFO deletion for older transactions)
          const MAX_TRANSACTIONS = 36;
          const sortedTransactions = [...fetchedTransactions].sort((a, b) => b.time - a.time);
          const limitedTransactions = sortedTransactions.slice(0, MAX_TRANSACTIONS);
          
          setTransactions(limitedTransactions);
          
          // Cache transactions
          localStorage.setItem('doge_cached_transactions', JSON.stringify(limitedTransactions));
          localStorage.setItem('doge_cached_transactions_timestamp', Date.now().toString());
          
          updateSuccess = true;
        } else {
          console.warn("Invalid transactions data received:", fetchedTransactions);
          setTransactions([]);
        }
      } else {
        console.error("Error fetching transactions:", results[2].reason);
        
        // Try to use cached transactions if available
        const cachedTransactionsJson = localStorage.getItem('doge_cached_transactions');
        const cachedTimestamp = localStorage.getItem('doge_cached_transactions_timestamp');
        
        if (cachedTransactionsJson && cachedTimestamp) {
          try {
            const cachedTransactions = JSON.parse(cachedTransactionsJson);
            if (cachedTransactions && Array.isArray(cachedTransactions)) {
              const age = Date.now() - parseInt(cachedTimestamp);
              const TWO_HOURS = 2 * 60 * 60 * 1000;
              
              if (age < TWO_HOURS) {
                console.log("Using cached transactions");
                setTransactions(cachedTransactions);
                toast({
                  title: "Using Cached Transactions",
                  description: "Unable to fetch new transaction data",
                });
              } else {
                toast({
                  title: "Transactions Update Failed",
                  description: "Could not retrieve your transaction history",
                  variant: "destructive",
                });
              }
            }
          } catch (error) {
            console.error("Error parsing cached transactions:", error);
            toast({
              title: "Transactions Update Failed",
              description: "Could not retrieve your transaction history",
              variant: "destructive",
            });
          }
        } else {
          toast({
            title: "Transactions Update Failed",
            description: "Could not retrieve your transaction history",
            variant: "destructive",
          });
        }
      }

      if (updateSuccess) {
        toast({
          title: "Updated",
          description: "Wallet information has been refreshed",
        });
      }
    } catch (error) {
      console.error("Error in fetchWalletInfo:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to fetch wallet information",
        variant: "destructive",
      });
      
      // Try to use cached data for critical information
      const cachedAddress = localStorage.getItem('doge_cached_address');
      const cachedBalance = localStorage.getItem('doge_cached_balance');
      
      if (cachedAddress && !address) {
        setAddress(cachedAddress);
      }
      
      if (cachedBalance && balance === "Error") {
        setBalance(cachedBalance + " (cached)");
      } else if (!cachedBalance) {
        // Clear the balance to indicate failure
        setBalance("Not Available");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchWalletInfo();
  };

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
        // Record the transaction in local cache for offline access
        try {
          const cachedTxsJson = localStorage.getItem('doge_cached_transactions');
          const timestamp = Math.floor(Date.now() / 1000);
          
          const newTx: Transaction = {
            txid: txId,
            amount: -amount, // Negative for outgoing
            confirmations: 0,
            time: timestamp,
            type: 'sent'
          };
          
          if (cachedTxsJson) {
            const cachedTxs = JSON.parse(cachedTxsJson);
            if (Array.isArray(cachedTxs)) {
              localStorage.setItem('doge_cached_transactions', JSON.stringify([newTx, ...cachedTxs]));
            }
          }
          
          // Also update the cached balance
          const newBalance = (currentBalance - amount).toString();
          localStorage.setItem('doge_cached_balance', newBalance);
          localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
        } catch (err) {
          console.error("Failed to update local cache with new transaction:", err);
        }
        
        toast({
          title: "Transaction Sent",
          description: `Transaction sent successfully! TxID: ${txId.substring(0, 10)}...`,
        });
        
        setSendAmount("");
        setRecipientAddress("");
        
        // Update local balance immediately before fetching
        setBalance((currentBalance - amount).toString());
        
        // Then refresh the data
        fetchWalletInfo();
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

  // Listen for global settings changes
  useEffect(() => {
    // Function to handle storage changes (when settings are updated)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'doge_settings') {
        // If we have global settings, check if we need to update our exchange rate
        const globalSettings = e.newValue ? JSON.parse(e.newValue) : null;
        if (globalSettings) {
          // Update to the global manual rate if manual override is enabled
          if (globalSettings.manualRateOverride && globalSettings.manualExchangeRate) {
            const globalRate = parseFloat(globalSettings.manualExchangeRate);
            if (!isNaN(globalRate) && globalRate > 0) {
              setDogeToUsdRate(globalRate);
              console.log(`Exchange rate updated from global settings: $${globalRate}`);
              toast({
                title: "Exchange rate updated",
                description: `Using global settings: $${globalRate.toFixed(5)}`,
              });
            }
          }
        }
      }
    };
    
    // Add event listener for storage changes
    window.addEventListener('storage', handleStorageChange);
    
    // Clean up event listener on component unmount
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [toast]);

  // Fetch exchange rate
  useEffect(() => {
    async function updateExchangeRate() {
      setIsRateLoading(true);
      try {
        // Check if we have global settings with manual override
        const savedSettings = localStorage.getItem("doge_settings");
        if (savedSettings) {
          const globalSettings = JSON.parse(savedSettings);
          if (globalSettings.manualRateOverride && globalSettings.manualExchangeRate) {
            const globalRate = parseFloat(globalSettings.manualExchangeRate);
            if (!isNaN(globalRate) && globalRate > 0) {
              setDogeToUsdRate(globalRate);
              console.log(`Exchange rate updated from global settings: $${globalRate}`);
              toast({
                title: "Exchange rate updated",
                description: `Using manual rate: $${globalRate.toFixed(5)}`,
              });
              setIsRateLoading(false);
              return;
            }
          }
        }
        
        // If no global override, fetch from API
        const rate = await fetchCurrentExchangeRate();
        if (rate > 0) {
          setDogeToUsdRate(rate);
          console.log(`Exchange rate updated in WalletInfo: ${rate}`);
          toast({
            title: "Exchange rate updated",
            description: `Current DOGE/USD rate: $${rate.toFixed(5)}`,
          });
        }
      } catch (error) {
        console.error("Failed to update exchange rate:", error);
      } finally {
        setIsRateLoading(false);
      }
    }
    
    updateExchangeRate();
    
    // Get update frequency from global settings or use default (3 minutes)
    let updateInterval = 3 * 60 * 1000; // Default: 3 minutes
    
    try {
      const savedSettings = localStorage.getItem("doge_settings");
      if (savedSettings) {
        const globalSettings = JSON.parse(savedSettings);
        if (globalSettings.exchangeUpdateFrequency) {
          updateInterval = parseInt(globalSettings.exchangeUpdateFrequency, 10);
        }
      }
    } catch (error) {
      console.error("Error reading update frequency:", error);
    }
    
    // Update rate at the configured interval
    const interval = setInterval(() => {
      updateExchangeRate();
    }, updateInterval);
    
    return () => clearInterval(interval);
  }, [toast]);

  // Initialize with checking for cached data first
  useEffect(() => {
    // Initialize with cached data for immediate display
    const loadCachedData = () => {
      // Check for cached address first
      const cachedAddress = localStorage.getItem('doge_cached_address');
      if (cachedAddress) {
        setAddress(cachedAddress);
        
        // Also check for cached balance
        const cachedBalance = localStorage.getItem('doge_cached_balance');
        const cachedTimestamp = localStorage.getItem('doge_cached_balance_timestamp');
        
        if (cachedBalance && cachedTimestamp) {
          const age = Date.now() - parseInt(cachedTimestamp);
          const ONE_HOUR = 60 * 60 * 1000;
          
          if (age < ONE_HOUR) {
            console.log("Using cached balance on page load:", cachedBalance);
            setBalance(cachedBalance);
          }
        }
        
        // Also check for cached transactions
        const cachedTransactionsJson = localStorage.getItem('doge_cached_transactions');
        if (cachedTransactionsJson) {
          try {
            const cachedTransactions = JSON.parse(cachedTransactionsJson);
            if (Array.isArray(cachedTransactions)) {
              console.log("Using cached transactions on page load");
              setTransactions(cachedTransactions);
            }
          } catch (err) {
            console.warn("Could not parse cached transactions:", err);
          }
        }
      }
    };
    
    // First load any available cached data for instant display
    loadCachedData();
    
    // Then fetch the latest data (if available)
    fetchWalletInfo();
    
    // Listen for metamask connection events
    const handleConnectionEvent = () => {
      console.log("MetaMask connection event detected in WalletInfo, refreshing data");
      // Slight delay to ensure connection is fully established
      setTimeout(() => fetchWalletInfo(), 1000);
    };
    
    window.addEventListener('metamaskConnected', handleConnectionEvent);
    
    return () => {
      window.removeEventListener('metamaskConnected', handleConnectionEvent);
    };
  }, []);

  return (
    <div className="space-y-4">
      {/* Back Button */}
      <div className="flex items-center mb-4">
        <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="text-primary">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
      </div>

      <Card>
        <CardHeader className="relative">
          <CardTitle>Wallet Information</CardTitle>
          <CardDescription>Your Dogecoin wallet details and balance</CardDescription>
          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute top-2 right-2" 
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <div className="flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label>Address</Label>
                <div className="flex">
                  <div className="font-mono text-sm break-all p-2 rounded-l bg-muted/50 flex-1">{address}</div>
                  <Button 
                    variant="outline" 
                    className="rounded-l-none" 
                    onClick={() => {
                      navigator.clipboard.writeText(address);
                      toast({
                        title: "Address copied",
                        description: "Address has been copied to clipboard"
                      });
                    }}
                    size="sm"
                  >
                    Copy
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label>Balance</Label>
                <div className="flex flex-col">
                  <div className="text-xl font-bold text-primary">{balance} DOGE</div>
                  <div className="flex items-center text-sm text-muted-foreground">
                    <span>≈ ${(parseFloat(balance || "0") * dogeToUsdRate).toFixed(2)} USD</span>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-5 w-5 p-0 ml-1"
                      onClick={async () => {
                        if (isRateLoading) return; // Prevent multiple clicks
                        
                        setIsRateLoading(true);
                        try {
                          // Check if we have global settings with manual override
                          const savedSettings = localStorage.getItem("doge_settings");
                          if (savedSettings) {
                            const globalSettings = JSON.parse(savedSettings);
                            if (globalSettings.manualRateOverride && globalSettings.manualExchangeRate) {
                              const globalRate = parseFloat(globalSettings.manualExchangeRate);
                              if (!isNaN(globalRate) && globalRate > 0) {
                                setDogeToUsdRate(globalRate);
                                toast({
                                  title: "Rate updated",
                                  description: `Using manual rate: $${globalRate.toFixed(5)}`
                                });
                                setTimeout(() => {
                                  setIsRateLoading(false);
                                }, 500);
                                return;
                              }
                            }
                          }
                          
                          // If no manual override, fetch from API
                          const rate = await fetchCurrentExchangeRate();
                          if (rate > 0) {
                            setDogeToUsdRate(rate);
                            toast({
                              title: "Rate updated",
                              description: `Current DOGE/USD rate: $${rate.toFixed(5)}`
                            });
                          }
                        } catch (error) {
                          console.error("Failed to update exchange rate:", error);
                          toast({
                            title: "Failed to update rate",
                            description: "Using previous rate",
                            variant: "destructive"
                          });
                        } finally {
                          setTimeout(() => {
                            setIsRateLoading(false);
                          }, 500);
                        }
                      }}
                    >
                      <RefreshCw className={`h-3 w-3 ${isRateLoading ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Rate: 1 DOGE = ${dogeToUsdRate.toFixed(4)} USD
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Send DOGE</CardTitle>
          <CardDescription>Send Dogecoin to another address</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (DOGE)</Label>
            <Input
              id="amount"
              type="number"
              step="0.00000001"
              value={sendAmount}
              onChange={(e) => setSendAmount(e.target.value)}
              placeholder="0.00"
              className="bg-background"
            />
            {sendAmount && parseFloat(sendAmount) > 0 && (
              <div className="text-xs text-muted-foreground mt-1">
                ≈ ${(parseFloat(sendAmount) * dogeToUsdRate).toFixed(2)} USD
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="recipient">Recipient Address</Label>
            <Input
              id="recipient"
              type="text"
              value={recipientAddress}
              onChange={(e) => setRecipientAddress(e.target.value)}
              placeholder="D..."
              className="bg-background"
            />
          </div>
          <Button 
            className="w-full"
            onClick={handleSend}
            disabled={isSending || !sendAmount || !recipientAddress}
          >
            {isSending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Send DOGE
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="relative">
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>Your recent Dogecoin transactions</CardDescription>
          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute top-2 right-2" 
            onClick={handleRefresh}
            disabled={refreshing || loading}
          >
            <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : transactions.length > 0 ? (
            <div className="space-y-4">
              {transactions.map((tx) => (
                <div
                  key={tx.txid}
                  className="p-4 rounded-lg border flex justify-between items-center"
                >
                  <div>
                    <div className="font-mono text-sm">{tx.txid.slice(0, 12)}...{tx.txid.slice(-8)}</div>
                    <div className="text-sm text-muted-foreground">
                      {new Date(tx.time * 1000).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <div className={tx.type === "received" ? "text-green-600" : "text-red-600"}>
                      {tx.type === "received" ? "+" : "-"}{tx.amount} DOGE
                    </div>
                    <div className="text-xs text-muted-foreground">
                      ≈ ${(tx.amount * dogeToUsdRate).toFixed(2)} USD
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground">
              No transactions found
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}