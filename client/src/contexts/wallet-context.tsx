import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { snapService } from '@/lib/snap-service';
import { useToast } from '@/hooks/use-toast';

interface WalletContextType {
  address: string;
  balance: string;
  isConnected: boolean;
  isLoading: boolean;
  lastSynced: number | null;
  hasWalletData: boolean;
  drc20Tokens: any[];
  duneTokens: any[];
  transactions: any[];
  isDrc20Loading: boolean;
  isDunesLoading: boolean;
  isTransactionsLoading: boolean;
  refreshWalletData: (showToast?: boolean) => Promise<void>;
  refreshDRC20Tokens: (showToast?: boolean) => Promise<void>;
  refreshDuneTokens: (showToast?: boolean) => Promise<void>;
  refreshTransactions: (showToast?: boolean) => Promise<void>;
}

const WalletContext = createContext<WalletContextType | null>(null);

const AUTO_REFRESH_INTERVAL = 300000; // 5 minutes instead of 1 minute to reduce API load

export const WalletProvider = ({ children }: { children: React.ReactNode }) => {
  const [address, setAddress] = useState<string>('');
  const [balance, setBalance] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [drc20Tokens, setDrc20Tokens] = useState<any[]>([]);
  const [duneTokens, setDuneTokens] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isDrc20Loading, setIsDrc20Loading] = useState<boolean>(false);
  const [isDunesLoading, setIsDunesLoading] = useState<boolean>(false);
  const [isTransactionsLoading, setIsTransactionsLoading] = useState<boolean>(false);
  
  const { toast } = useToast();

  // Helper function to add delay between API calls
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const refreshWalletData = useCallback(async function(showToast = true) {
    try {
      setIsLoading(true);
      console.log("Fetching wallet information...");
      
      // CRITICAL FIX: First check if user has explicitly disconnected
      // This prevents unnecessary requests that might cause throttling errors
      const isExplicitlyDisconnected = localStorage.getItem('doge_mm_user_disconnected') === 'true';
      if (isExplicitlyDisconnected) {
        console.log("User explicitly disconnected - skipping ALL wallet data fetches");
        setIsConnected(false);
        setIsLoading(false);
        
        // Ensure UI reflects disconnected state
        window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
          detail: { connected: false }
        }));
        
        return;
      }
      
      // Check if we have a cached address first before trying to fetch everything
      const cachedAddress = localStorage.getItem('doge_cached_address');
      if (cachedAddress) {
        console.log("Using cached address:", cachedAddress.substring(0, 10) + '...');
        setAddress(cachedAddress);
      }
      
      // Check connection status
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      setIsConnected(isExplicitlyConnected);

      // If not connected, don't try to fetch fresh data
      if (!isExplicitlyConnected && !cachedAddress) {
        console.log("Not connected to MetaMask, skipping wallet data fetch");
        setIsLoading(false);
        return;
      }
      
      // Use SEQUENTIAL fetching with larger delays to avoid throttling errors
      let addressFetched = false;
      let balanceFetched = false;
      
      // Attempt to get address first
      try {
        // Try to fetch address if connected or if no cached address
        if (isExplicitlyConnected || !cachedAddress) {
          const address = await snapService.getAddress();
          if (address) {
            setAddress(address);
            localStorage.setItem('doge_cached_address', address);
            addressFetched = true;
            setIsConnected(true);
          }
        } else {
          // Mark as successful if we already have cached address
          addressFetched = true;
        }
      } catch (error) {
        console.warn("Address fetch failed:", error);
        // Don't retry immediately - this causes throttling errors
      }
      
      // Get cached balance first to show data quickly
      const cachedBalance = localStorage.getItem('doge_cached_balance');
      if (cachedBalance) {
        console.log("Using cached balance:", cachedBalance);
        setBalance(cachedBalance);
      }
      
      // If we're connected, wait a bit then try to get fresh balance
      if (isExplicitlyConnected) {
        // Add a significant delay to avoid throttling
        await delay(4000); // INCREASED delay to prevent throttling errors
        
        // CRITICAL FIX: Check for in-progress balance requests using a custom flag
        const balanceRequestInProgress = localStorage.getItem('doge_balance_request_in_progress') === 'true';
        if (balanceRequestInProgress) {
          console.log("Balance request already in progress, skipping to avoid throttling");
          // Don't make a second request, just use cached balance
        } else {
          try {
            // Set flag before making request
            localStorage.setItem('doge_balance_request_in_progress', 'true');
            
            const balance = await snapService.getBalance();
            if (balance) {
              setBalance(balance);
              localStorage.setItem('doge_cached_balance', balance);
              localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
              balanceFetched = true;
            }
          } catch (error) {
            console.warn("Delayed balance fetch failed:", error);
            // Don't retry - just use cached balance
          } finally {
            // Clear flag whether success or failure
            localStorage.removeItem('doge_balance_request_in_progress');
          }
        }
      }
      
      // Update last synced timestamp
      if (addressFetched || balanceFetched) {
        const now = Date.now();
        setLastSynced(now);
        localStorage.setItem('doge_last_synced', now.toString());
        
        if (showToast) {
          toast({
            title: "Wallet Updated",
            description: "Wallet information has been refreshed",
          });
        }
      }
    } catch (error) {
      console.error("Error in refreshWalletData:", error);
      if (showToast) {
        toast({
          title: "Error",
          description: "Failed to fetch wallet information",
          variant: "destructive",
        });
      }
      
      // Try to use cached data
      const cachedAddress = localStorage.getItem('doge_cached_address');
      const cachedBalance = localStorage.getItem('doge_cached_balance');
      
      if (cachedAddress && !address) {
        setAddress(cachedAddress);
      }
      
      if (cachedBalance && !balance) {
        setBalance(cachedBalance);
      }
    } finally {
      setIsLoading(false);
    }
  }, [address, balance, toast]);

  const refreshDRC20Tokens = useCallback(async function(showToast = true) {
    try {
      setIsDrc20Loading(true);
      
      // CRITICAL FIX: First check if user has explicitly disconnected
      const isExplicitlyDisconnected = localStorage.getItem('doge_mm_user_disconnected') === 'true';
      if (isExplicitlyDisconnected) {
        console.log("User explicitly disconnected - skipping DRC20 fetch");
        setIsDrc20Loading(false);
        return;
      }
      
      // Check connection status
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      if (!isExplicitlyConnected) {
        console.log("Not connected to MetaMask, skipping DRC20 fetch");
        setIsDrc20Loading(false);
        return;
      }
      
      // At this point, we don't have a direct method to fetch all DRC20 tokens
      // We're preserving the interface for future implementation
      // The current snap has methods for DRC20 operations but not for listing all tokens
      
      // Check for cached tokens first
      const cachedTokensJson = localStorage.getItem('doge_cached_drc20');
      let cachedTokens = [];
      
      if (cachedTokensJson) {
        try {
          cachedTokens = JSON.parse(cachedTokensJson);
          if (!Array.isArray(cachedTokens)) cachedTokens = [];
        } catch (e) {
          console.error("Error parsing cached DRC20 tokens:", e);
        }
      }
      
      // For now, we're just using the cached data without making actual API calls
      setDrc20Tokens(cachedTokens);
      
      // Only show toast when we're explicitly refreshing
      if (showToast) {
        if (cachedTokens.length > 0) {
          toast({
            title: "DRC20 Tokens",
            description: `${cachedTokens.length} token${cachedTokens.length !== 1 ? 's' : ''} available`,
          });
        } else {
          toast({
            title: "DRC20 Tokens",
            description: "No tokens found. Use the DRC20 tab to manage tokens.",
          });
        }
      }
    } finally {
      setIsDrc20Loading(false);
    }
  }, [toast]);

  const refreshDuneTokens = useCallback(async function(showToast = true) {
    try {
      setIsDunesLoading(true);
      
      // CRITICAL FIX: First check if user has explicitly disconnected
      const isExplicitlyDisconnected = localStorage.getItem('doge_mm_user_disconnected') === 'true';
      if (isExplicitlyDisconnected) {
        console.log("User explicitly disconnected - skipping Dunes fetch");
        setIsDunesLoading(false);
        return;
      }
      
      // Check connection status
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      if (!isExplicitlyConnected) {
        console.log("Not connected to MetaMask, skipping Dunes fetch");
        setIsDunesLoading(false);
        return;
      }
      
      try {
        // We have a specific method for getting Dune balances
        console.log("Fetching Dune token balances...");
        const response = await snapService.getDuneBalancesForAccount();
        
        if (response && typeof response === 'object') {
          // Convert response to array format if needed
          const duneArray = Array.isArray(response) ? response : 
            (response.items ? response.items : Object.values(response));
          
          setDuneTokens(duneArray);
          
          // Cache the tokens
          localStorage.setItem('doge_cached_dunes', JSON.stringify(duneArray));
          localStorage.setItem('doge_cached_dunes_timestamp', Date.now().toString());
          
          if (showToast) {
            toast({
              title: "Dune Tokens Updated",
              description: `Found ${duneArray.length} dune token${duneArray.length !== 1 ? 's' : ''}`,
            });
          }
        } else {
          console.warn("Invalid Dune balance format received:", response);
          
          // If response is not valid, keep using cached data or set empty array
          const cachedTokensJson = localStorage.getItem('doge_cached_dunes');
          if (cachedTokensJson) {
            try {
              const cachedTokens = JSON.parse(cachedTokensJson);
              if (Array.isArray(cachedTokens)) {
                setDuneTokens(cachedTokens);
                if (showToast) {
                  toast({
                    title: "Using Cached Dune Tokens",
                    description: `${cachedTokens.length} token${cachedTokens.length !== 1 ? 's' : ''} available`,
                  });
                }
                return;
              }
            } catch (e) {
              console.error("Error parsing cached Dune tokens:", e);
            }
          }
          
          // If we reach here, we either don't have cached data or it's invalid
          setDuneTokens([]);
          if (showToast) {
            toast({
              title: "Dune Tokens",
              description: "No tokens found",
            });
          }
        }
      } catch (error) {
        console.error("Failed to get Dune balances:", error);
        
        // Try to use cached tokens
        const cachedTokensJson = localStorage.getItem('doge_cached_dunes');
        if (cachedTokensJson) {
          try {
            const cachedTokens = JSON.parse(cachedTokensJson);
            if (Array.isArray(cachedTokens)) {
              setDuneTokens(cachedTokens);
              if (showToast) {
                toast({
                  title: "Using Cached Dune Tokens",
                  description: "Unable to fetch new token data",
                });
              }
            } else {
              setDuneTokens([]);
            }
          } catch (e) {
            console.error("Error parsing cached Dune tokens:", e);
            setDuneTokens([]);
          }
        } else {
          setDuneTokens([]);
          if (showToast) {
            toast({
              title: "Dune Tokens",
              description: "No tokens available",
            });
          }
        }
      }
    } finally {
      setIsDunesLoading(false);
    }
  }, [toast]);

  const refreshTransactions = useCallback(async function(showToast = true) {
    try {
      setIsTransactionsLoading(true);
      
      // CRITICAL FIX: First check if user has explicitly disconnected
      const isExplicitlyDisconnected = localStorage.getItem('doge_mm_user_disconnected') === 'true';
      if (isExplicitlyDisconnected) {
        console.log("User explicitly disconnected - skipping transactions fetch");
        setIsTransactionsLoading(false);
        return;
      }
      
      // Check connection status
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      if (!isExplicitlyConnected) {
        console.log("Not connected to MetaMask, skipping transactions fetch");
        setIsTransactionsLoading(false);
        return;
      }
      
      try {
        const fetchedTransactions = await snapService.getTransactions();
        
        // Validate transaction data and handle empty arrays gracefully
        if (fetchedTransactions && Array.isArray(fetchedTransactions)) {
          // Limit transactions to 50 most recent
          const MAX_TRANSACTIONS = 50;
          const sortedTransactions = [...fetchedTransactions].sort((a, b) => b.time - a.time);
          const limitedTransactions = sortedTransactions.slice(0, MAX_TRANSACTIONS);
          
          setTransactions(limitedTransactions);
          
          // Cache transactions
          localStorage.setItem('doge_cached_transactions', JSON.stringify(limitedTransactions));
          localStorage.setItem('doge_cached_transactions_timestamp', Date.now().toString());
          
          if (showToast) {
            toast({
              title: "Transactions Updated",
              description: `Loaded ${limitedTransactions.length} transaction${limitedTransactions.length !== 1 ? 's' : ''}`,
            });
          }
        } else {
          console.warn("Invalid transactions data received:", fetchedTransactions);
          setTransactions([]);
        }
      } catch (error) {
        console.error("Error fetching transactions:", error);
        
        // Try to use cached transactions
        const cachedTransactionsJson = localStorage.getItem('doge_cached_transactions');
        if (cachedTransactionsJson) {
          try {
            const cachedTransactions = JSON.parse(cachedTransactionsJson);
            if (Array.isArray(cachedTransactions)) {
              setTransactions(cachedTransactions);
              if (showToast) {
                toast({
                  title: "Using Cached Transactions",
                  description: "Unable to fetch new transaction data",
                });
              }
            }
          } catch (e) {
            console.error("Error parsing cached transactions:", e);
            setTransactions([]);
          }
        } else {
          setTransactions([]);
        }
      }
    } finally {
      setIsTransactionsLoading(false);
    }
  }, [toast]);

  // Initialize with cached data
  useEffect(() => {
    const loadCachedData = () => {
      // Load cached address
      const cachedAddress = localStorage.getItem('doge_cached_address');
      if (cachedAddress) {
        setAddress(cachedAddress);
        
        // Check connection status
        const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
        setIsConnected(isExplicitlyConnected);
        
        // Load cached balance
        const cachedBalance = localStorage.getItem('doge_cached_balance');
        if (cachedBalance) {
          setBalance(cachedBalance);
        }
        
        // Load cached last synced timestamp
        const cachedLastSynced = localStorage.getItem('doge_last_synced');
        if (cachedLastSynced) {
          setLastSynced(parseInt(cachedLastSynced));
        }
        
        // Load cached DRC20 tokens
        const cachedDrc20 = localStorage.getItem('doge_cached_drc20');
        if (cachedDrc20) {
          try {
            setDrc20Tokens(JSON.parse(cachedDrc20));
          } catch (e) {
            console.error("Error parsing cached DRC20 tokens:", e);
          }
        }
        
        // Load cached Dune tokens
        const cachedDunes = localStorage.getItem('doge_cached_dunes');
        if (cachedDunes) {
          try {
            setDuneTokens(JSON.parse(cachedDunes));
          } catch (e) {
            console.error("Error parsing cached Dune tokens:", e);
          }
        }
        
        // Load cached transactions
        const cachedTransactions = localStorage.getItem('doge_cached_transactions');
        if (cachedTransactions) {
          try {
            setTransactions(JSON.parse(cachedTransactions));
          } catch (e) {
            console.error("Error parsing cached transactions:", e);
          }
        }
      }
    };
    
    loadCachedData();
  }, []);

  // Set up auto-refresh for wallet data
  useEffect(() => {
    // First load
    refreshWalletData(false);
    
    // Listen for MetaMask connection events
    const handleConnectionEvent = () => {
      console.log("MetaMask connection event detected, refreshing wallet data");
      
      // First, make sure we give MetaMask time to fully reconnect before fetching data
      setTimeout(() => {
        // Refresh basic wallet data (address and balance) first
        refreshWalletData(false);
        
        // Then wait a longer time before refreshing tokens and transactions
        // to avoid throttling errors with sequential API calls
        setTimeout(() => {
          // Refresh one at a time with delays to prevent throttling
          refreshDRC20Tokens(false);
          
          setTimeout(() => {
            refreshDuneTokens(false);
            
            setTimeout(() => {
              refreshTransactions(false);
            }, 3000); // 3 seconds later
          }, 3000); // 3 seconds later
        }, 5000); // 5 seconds after wallet data
      }, 2000); // Initial 2 second delay
    };
    
    window.addEventListener('metamaskConnected', handleConnectionEvent);
    
    // Auto-refresh interval
    const interval = setInterval(() => {
      // CRITICAL FIX: First check for explicit disconnection flag
      const isExplicitlyDisconnected = localStorage.getItem('doge_mm_user_disconnected') === 'true';
      if (isExplicitlyDisconnected) {
        // Skip auto-refresh if explicitly disconnected
        return;
      }
      
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      if (isExplicitlyConnected) {
        console.log("Auto-refreshing wallet data");
        refreshWalletData(false);
      }
    }, AUTO_REFRESH_INTERVAL);
    
    return () => {
      window.removeEventListener('metamaskConnected', handleConnectionEvent);
      clearInterval(interval);
    };
  }, [refreshWalletData, refreshDRC20Tokens, refreshDuneTokens, refreshTransactions]);

  return (
    <WalletContext.Provider
      value={{
        address,
        balance,
        isConnected,
        isLoading,
        lastSynced,
        hasWalletData: !!address,
        drc20Tokens,
        duneTokens,
        transactions,
        isDrc20Loading,
        isDunesLoading,
        isTransactionsLoading,
        refreshWalletData,
        refreshDRC20Tokens,
        refreshDuneTokens,
        refreshTransactions
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}