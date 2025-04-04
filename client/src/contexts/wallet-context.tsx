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
      
      // Check if we have a cached address first before trying to fetch everything
      const cachedAddress = localStorage.getItem('doge_cached_address');
      if (cachedAddress) {
        console.log("Using cached address:", cachedAddress.substring(0, 10) + '...');
        setAddress(cachedAddress);
      }
      
      // Check connection status
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      setIsConnected(isExplicitlyConnected || !!cachedAddress); // Consider connected if we have cached address
      
      // Set the cached flag appropriately
      if (!isExplicitlyConnected && cachedAddress) {
        console.log("In cached wallet mode - setting UI indicators to yellow state");
        localStorage.setItem('doge_using_cached_address', 'true');
        
        // Update wallet indicators in the DOM
        try {
          // Force wallet indicators to show yellow (cached) state
          const walletIndicators = document.querySelectorAll('[data-wallet-indicator]');
          walletIndicators.forEach(indicator => {
            indicator.setAttribute('data-using-cached', 'true');
          });
        } catch (e) {
          console.warn('Error updating indicator elements for cached state:', e);
        }
      } else if (isExplicitlyConnected) {
        // If explicitly connected, we're not in cached mode
        localStorage.removeItem('doge_using_cached_address');
      }

      // If not connected and no cached address, don't try to fetch data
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
      
      // If we're connected or have cached address, try to get balance
      // For connected state, we try to get fresh data; for cached state we use cached data
      if (isExplicitlyConnected) {
        // Add a slight delay to avoid throttling
        await delay(1000);
        
        try {
          console.log("Getting fresh balance for connected wallet...");
          const balance = await snapService.getBalance();
          
          if (balance) {
            console.log(`Got fresh balance: ${balance} DOGE`);
            setBalance(balance);
            localStorage.setItem('doge_cached_balance', balance);
            localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
            balanceFetched = true;
            
            // Force an immediate update of wallet indicators with new balance
            if (window.updateWalletIndicator) {
              window.updateWalletIndicator('connected');
            }
            
            // Since we have fresh balance, let's also trigger transaction refresh
            setTimeout(() => refreshTransactions(false), 2000);
          }
        } catch (error) {
          console.warn("Balance fetch failed:", error);
          // Try to use cached balance if fetch fails
          const cachedBalance = localStorage.getItem('doge_cached_balance');
          if (cachedBalance && !balance) {
            setBalance(cachedBalance);
          }
        }
      } else if (cachedAddress) {
        // For cached address, we'll rely on cached data
        const cachedBalance = localStorage.getItem('doge_cached_balance');
        if (cachedBalance) {
          console.log(`Using cached balance: ${cachedBalance} DOGE`);
          setBalance(cachedBalance);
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
      
      // Check connection status or if we have cached address
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      const cachedAddress = localStorage.getItem('doge_cached_address');
      
      // First load cached tokens to display something immediately
      const cachedDrc20Json = localStorage.getItem('doge_cached_drc20');
      if (cachedDrc20Json) {
        try {
          const cachedTokens = JSON.parse(cachedDrc20Json);
          if (Array.isArray(cachedTokens) && cachedTokens.length > 0) {
            console.log(`Using ${cachedTokens.length} cached DRC20 tokens for immediate display`);
            setDrc20Tokens(cachedTokens);
          }
        } catch (e) {
          console.warn("Error parsing cached DRC20 tokens:", e);
        }
      }
      
      // If we have neither active connection nor cached address, don't proceed with fetch
      if (!isExplicitlyConnected && !cachedAddress) {
        console.log("Not connected to MetaMask and no cached address, skipping DRC20 fetch");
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
      
      // Check connection status or if we have cached address
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      const cachedAddress = localStorage.getItem('doge_cached_address');
      
      // First load cached dunes to display something immediately
      const cachedDunesJson = localStorage.getItem('doge_cached_dunes');
      if (cachedDunesJson) {
        try {
          const cachedDunes = JSON.parse(cachedDunesJson);
          if (Array.isArray(cachedDunes) && cachedDunes.length > 0) {
            console.log(`Using ${cachedDunes.length} cached Dune tokens for immediate display`);
            setDuneTokens(cachedDunes);
          }
        } catch (e) {
          console.warn("Error parsing cached Dune tokens:", e);
        }
      }
      
      // If we have neither active connection nor cached address, don't proceed with fetch
      if (!isExplicitlyConnected && !cachedAddress) {
        console.log("Not connected to MetaMask and no cached address, skipping Dunes fetch");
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
      
      // Check connection status or if we have cached address
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      const cachedAddress = localStorage.getItem('doge_cached_address');
      
      // If we have neither active connection nor cached address, don't proceed
      if (!isExplicitlyConnected && !cachedAddress) {
        console.log("Not connected to MetaMask and no cached address, skipping transactions fetch");
        setIsTransactionsLoading(false);
        return;
      }
      
      // First try to use cached transactions for faster UI response
      const cachedTransactionsJson = localStorage.getItem('doge_cached_transactions');
      if (cachedTransactionsJson) {
        try {
          const cachedTransactions = JSON.parse(cachedTransactionsJson);
          if (Array.isArray(cachedTransactions) && cachedTransactions.length > 0) {
            console.log(`Using ${cachedTransactions.length} cached transactions for immediate display`);
            setTransactions(cachedTransactions);
          }
        } catch (e) {
          console.warn("Error parsing cached transactions:", e);
        }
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
        setIsConnected(isExplicitlyConnected || localStorage.getItem('doge_using_cached_address') === 'true');
        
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

  // Add a listener specifically for mobile connection events
  useEffect(() => {
    // Handler function for mobile connection events
    const handleMobileConnection = (event: Event) => {
      const customEvent = event as CustomEvent;
      console.log("Mobile connection event detected, event type:", event.type);
      
      if (customEvent?.detail?.address) {
        // Update local state with the connected address
        setAddress(customEvent.detail.address);
        setIsConnected(true);
        
        // Store the address in localStorage for persistence
        localStorage.setItem('doge_cached_address', customEvent.detail.address);
        localStorage.setItem('doge_metamask_connected', 'true');
        localStorage.removeItem('doge_using_cached_address');
        
        // Use the global indicator update function if available
        if (window.updateWalletIndicator) {
          window.updateWalletIndicator('connected');
        }
        
        // Try to fetch balance after a slight delay
        setTimeout(() => {
          refreshWalletData(false);
        }, 2000);
      }
    };
    
    // Add event listeners for mobile events
    window.addEventListener('metamask_mobile_connected', handleMobileConnection);
    
    return () => {
      window.removeEventListener('metamask_mobile_connected', handleMobileConnection);
    };
  }, [refreshWalletData]);

  // Set up auto-refresh for wallet data with reduced frequency
  useEffect(() => {
    // Check for cooldown period before any refresh
    const isInCooldown = () => {
      const disconnectTimestamp = localStorage.getItem('doge_mm_disconnection_timestamp');
      if (!disconnectTimestamp) return false;
      
      const cooldownTime = 30000; // 30 seconds cooldown
      const now = Date.now();
      const disconnectTime = parseInt(disconnectTimestamp, 10);
      return (now - disconnectTime) < cooldownTime;
    };
    
    // Avoid immediate refreshes on component mount to reduce API calls
    // Only load if we have no cached data
    if (!address && !localStorage.getItem('doge_cached_address')) {
      console.log("No wallet data, performing initial load");
      setTimeout(() => refreshWalletData(false), 3000);
    }
    
    // Listen for MetaMask connection events with throttling
    const handleConnectionEvent = () => {
      // Skip refresh if in cooldown period
      if (isInCooldown()) {
        console.log("In reconnect cooldown period - skipping connection refresh");
        return;
      }
      
      console.log("MetaMask connection event detected, refreshing wallet data");
      
      // First, make sure we give MetaMask time to fully reconnect before fetching data
      setTimeout(() => {
        // Skip if somehow entered cooldown during timeout
        if (isInCooldown()) return;
        
        // Refresh basic wallet data (address and balance) first
        refreshWalletData(false);
        
        // Much longer delay before refresh attempts
        const tokenRefreshDelay = 10000; // 10 seconds
        
        // Only do one refresh at a time with long gaps between them
        setTimeout(() => {
          if (isInCooldown() || localStorage.getItem('doge_metamask_connected') !== 'true') return;
          refreshDRC20Tokens(false);
        }, tokenRefreshDelay);
        
        // Only refresh dunes 20 seconds after initial connection
        setTimeout(() => {
          if (isInCooldown() || localStorage.getItem('doge_metamask_connected') !== 'true') return;
          refreshDuneTokens(false);
        }, tokenRefreshDelay + 10000);
        
        // Transactions are least important - delay them the most
        setTimeout(() => {
          if (isInCooldown() || localStorage.getItem('doge_metamask_connected') !== 'true') return;
          refreshTransactions(false);
        }, tokenRefreshDelay + 20000);
      }, 5000); // Longer initial delay
    };
    
    // Listen for both older events and the new unified event
    window.addEventListener('metamaskConnected', handleConnectionEvent);
    
    // Define the handler function separately so we can keep a reference for cleanup
    const handleConnectionUpdateEvent = (event: Event) => {
      // Cast the event to CustomEvent to access the detail property
      const customEvent = event as CustomEvent;
      
      // Check if event is for a confirmed active connection
      if (customEvent?.detail?.connected) {
        // This is an active connection - we need to fully refresh wallet data
        console.log("MetaMask explicit connection event detected, refreshing all wallet data");
        
        // Store explicit connection state
        localStorage.setItem('doge_metamask_connected', 'true');
        localStorage.removeItem('doge_using_cached_address');
        
        // If we have address info, update immediately
        if (customEvent?.detail?.address) {
          setAddress(customEvent.detail.address);
          setIsConnected(true);
          
          // Store the address for later cached access
          localStorage.setItem('doge_cached_address', customEvent.detail.address);
        }
        
        // Early connection detection for fast UI updates
        console.log("Early connection detection in handleConnectionUpdateEvent - marking as connected");
        
        // Trigger the indicator updates immediately for UI responsiveness
        if (window.updateWalletIndicator) {
          window.updateWalletIndicator('connected');
        }
        
        // Refresh wallet data (with small delay to allow MetaMask to fully connect)
        setTimeout(() => {
          refreshWalletData(false).then(() => {
            // After basic wallet data, refresh transactions and tokens
            setTimeout(() => refreshTransactions(false), 2000);
            setTimeout(() => refreshDRC20Tokens(false), 3000);
            setTimeout(() => refreshDuneTokens(false), 5000);
          });
        }, 1000);
      } else if (customEvent?.detail?.usingCachedAddress) {
        // Handle cached address mode differently - we want to show the address
        // but not do active refreshes which could cause API throttling
        console.log("Cached address mode detected, showing cached data only");
        
        const cachedAddress = customEvent?.detail?.address || localStorage.getItem('doge_cached_address') || '';
        setAddress(cachedAddress);
        
        // Check if we have cached balance data
        const cachedBalance = localStorage.getItem('doge_cached_balance');
        if (cachedBalance) {
          setBalance(cachedBalance);
        }
        
        // Set proper cached flags
        localStorage.setItem('doge_using_cached_address', 'true');
        localStorage.removeItem('doge_metamask_connected');
        
        // Indicate we're using a cached connection, not an active one
        setIsConnected(true); // We still show as connected in UI, just with cached data
        
        // Update wallet indicator to show cached state
        if (window.updateWalletIndicator) {
          window.updateWalletIndicator('cached');
        }
      }
    };
    
    // Add the event listener with our named function
    window.addEventListener('metamask_connection_updated', handleConnectionUpdateEvent);
    
    // Greatly reduced auto-refresh frequency - only every 10 minutes
    const interval = setInterval(() => {
      // Skip if in cooldown or not connected
      if (isInCooldown()) {
        console.log("Auto-refresh skipped - in reconnection cooldown");
        return;
      }
      
      // Only auto-refresh if we have an active connection, not just a cached address
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      if (!isExplicitlyConnected) {
        console.log("Auto-refresh skipped - not connected");
        return;
      }
      
      // Check when we last refreshed to avoid redundant refreshes
      const lastSyncTimestamp = localStorage.getItem('doge_last_synced');
      if (lastSyncTimestamp) {
        const lastSyncTime = parseInt(lastSyncTimestamp);
        const timeSinceLastSync = Date.now() - lastSyncTime;
        
        // Only auto-refresh if it's been more than 2 minutes since last sync
        // This prevents auto-refresh right after manual refreshes
        if (timeSinceLastSync < 120000) {
          console.log("Auto-refresh skipped - refreshed recently", 
                    Math.round(timeSinceLastSync/1000), "seconds ago");
          return;
        }
      }
      
      console.log("Auto-refreshing wallet data - only address and balance");
      refreshWalletData(false);
    }, AUTO_REFRESH_INTERVAL);
    
    return () => {
      window.removeEventListener('metamaskConnected', handleConnectionEvent);
      window.removeEventListener('metamask_connection_updated', handleConnectionUpdateEvent);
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