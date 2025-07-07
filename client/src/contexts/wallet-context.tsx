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
  inscriptions: any[];
  transactions: any[];
  isDrc20Loading: boolean;
  isDunesLoading: boolean;
  isInscriptionsLoading: boolean;
  isTransactionsLoading: boolean;
  refreshWalletData: (showToast?: boolean) => Promise<void>;
  refreshDRC20Tokens: (showToast?: boolean) => Promise<void>;
  refreshDuneTokens: (showToast?: boolean) => Promise<void>;
  refreshInscriptions: (showToast?: boolean) => Promise<void>;
  refreshTransactions: (showToast?: boolean) => Promise<void>;
}

// Create the context
const WalletContext = createContext<WalletContextType | null>(null);

// Define the hook immediately after the context creation for proper Fast Refresh
// Using regular function declaration to avoid issues with Fast Refresh
export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
}

const AUTO_REFRESH_INTERVAL = 300000; // 5 minutes instead of 1 minute to reduce API load

export const WalletProvider = ({ children }: { children: React.ReactNode }) => {
  const [address, setAddress] = useState<string>('');
  const [balance, setBalance] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastSynced, setLastSynced] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [drc20Tokens, setDrc20Tokens] = useState<any[]>([]);
  const [duneTokens, setDuneTokens] = useState<any[]>([]);
  const [inscriptions, setInscriptions] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isDrc20Loading, setIsDrc20Loading] = useState<boolean>(false);
  const [isDunesLoading, setIsDunesLoading] = useState<boolean>(false);
  const [isInscriptionsLoading, setIsInscriptionsLoading] = useState<boolean>(false);
  const [isTransactionsLoading, setIsTransactionsLoading] = useState<boolean>(false);
  
  // Sync state for tracking wallet synchronization
  const [syncState, setSyncState] = useState({
    isBalanceSyncing: false,
    balanceSyncAttempts: 0,
    balanceSyncSuccess: false,
    balanceErrors: 0,
    isAddressSyncing: false,
    isTransactionsSyncing: false,
    timedOut: false,
    statusMessage: '',
    lastError: ''
  });
  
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
      
      // New architecture: Set up event listeners for the enhanced balance fetching process
      if (isExplicitlyConnected) {
        
        // Set up sync event listeners to track the enhanced balance fetching process
        const setupSyncEventListeners = () => {
          // Handle sync start events
          const handleSyncStart = (event: any) => {
            const { type } = event.detail;
            if (type === 'balance') {
              console.log('Balance sync started');
              setSyncState(prev => ({ ...prev, isBalanceSyncing: true }));
            }
          };
          
          // Handle sync progress events
          const handleSyncProgress = (event: any) => {
            const { type, attempt, message } = event.detail;
            if (type === 'balance') {
              console.log(`Balance sync progress: ${message} (attempt ${attempt})`);
              setSyncState(prev => ({ 
                ...prev, 
                balanceSyncAttempts: attempt,
                statusMessage: message 
              }));
            }
          };
          
          // Handle sync error events
          const handleSyncError = (event: any) => {
            const { type, attempt, error } = event.detail;
            if (type === 'balance') {
              console.warn(`Balance sync error on attempt ${attempt}: ${error}`);
              setSyncState(prev => ({ 
                ...prev, 
                balanceErrors: prev.balanceErrors + 1,
                lastError: error
              }));
            }
          };
          
          // Handle sync timeout events
          const handleSyncTimeout = (event: any) => {
            const { type, attempts } = event.detail;
            if (type === 'balance') {
              console.warn(`Balance sync timed out after ${attempts} attempts`);
              setSyncState(prev => ({ 
                ...prev, 
                isBalanceSyncing: false,
                timedOut: true,
                statusMessage: `Balance update timed out after ${attempts} attempts` 
              }));
            }
          };
          
          // Handle successful balance update events
          const handleBalanceRetrieved = (event: any) => {
            const { balance, address: walletAddress } = event.detail;
            if (balance !== undefined) {
              console.log(`Balance retrieved: ${balance} DOGE`);
              setBalance(String(balance));
              localStorage.setItem('doge_cached_balance', String(balance));
              localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
              localStorage.setItem('doge_balance_fetched_once', 'true');
              
              // Mark that this fetch was successful
              balanceFetched = true;
              
              // Update sync state to show success
              setSyncState(prev => ({ 
                ...prev, 
                isBalanceSyncing: false,
                balanceSyncSuccess: true,
                statusMessage: `Balance updated: ${balance} DOGE` 
              }));
              
              // Also trigger a wallet UI update event
              window.dispatchEvent(new CustomEvent('wallet_balance_updated', { 
                detail: { 
                  balance, 
                  address: walletAddress || address 
                }
              }));
            }
          };
          
          // Register all event listeners
          window.addEventListener('doge-wallet-sync-start', handleSyncStart);
          window.addEventListener('doge-wallet-sync-progress', handleSyncProgress);
          window.addEventListener('doge-wallet-sync-error', handleSyncError);
          window.addEventListener('doge-wallet-sync-timeout', handleSyncTimeout);
          window.addEventListener('balance_retrieved', handleBalanceRetrieved);
          
          // Return cleanup function
          return () => {
            window.removeEventListener('doge-wallet-sync-start', handleSyncStart);
            window.removeEventListener('doge-wallet-sync-progress', handleSyncProgress);
            window.removeEventListener('doge-wallet-sync-error', handleSyncError);
            window.removeEventListener('doge-wallet-sync-timeout', handleSyncTimeout);
            window.removeEventListener('balance_retrieved', handleBalanceRetrieved);
          };
        };
        
        // Set up the event listeners
        const cleanupListeners = setupSyncEventListeners();
        
        // Trigger the enhanced balance fetch process (the implementation is in snap-service.ts)
        console.log('Starting enhanced balance fetch with extreme retry strategy...');
        snapService.getBalance().catch(error => {
          console.error('Balance fetch process error:', error);
        });

        // GLOBAL DATA PRE-LOADING: Fetch all wallet data simultaneously
        console.log('Starting comprehensive data pre-loading...');
        
        // Pre-load DRC20 tokens using the existing working method
        const fetchDRC20Data = async () => {
          try {
            console.log('PRE-LOAD: Fetching DRC20 tokens...');
            const result = await snapService.getCachedDrc20Tokens();
            if (result && Array.isArray(result)) {
              setDrc20Tokens(result);
              localStorage.setItem('doge_cached_drc20', JSON.stringify(result));
              console.log(`PRE-LOAD: Cached ${result.length} DRC20 tokens`);
            } else if (result && result.tokens && Array.isArray(result.tokens)) {
              setDrc20Tokens(result.tokens);
              localStorage.setItem('doge_cached_drc20', JSON.stringify(result.tokens));
              console.log(`PRE-LOAD: Cached ${result.tokens.length} DRC20 tokens`);
            }
          } catch (error) {
            console.error('PRE-LOAD: DRC20 fetch failed:', error);
          }
        };

        // Pre-load Dunes data using backend API
        const fetchDunesData = async () => {
          try {
            console.log('PRE-LOAD: Fetching Dunes tokens...');
            const response = await fetch(`/api/blockchain/address/${cachedAddress || address}/dunes`);
            if (response.ok) {
              const dunesResult = await response.json();
              if (dunesResult && dunesResult.dunes) {
                setDuneTokens(dunesResult.dunes);
                localStorage.setItem('doge_cached_dunes', JSON.stringify(dunesResult.dunes));
                console.log(`PRE-LOAD: Cached ${dunesResult.dunes.length} Dunes tokens`);
              }
            }
          } catch (error) {
            console.error('PRE-LOAD: Dunes fetch failed:', error);
          }
        };

        // Pre-load inscriptions data using backend API
        const fetchInscriptionsData = async () => {
          try {
            console.log('PRE-LOAD: Fetching inscriptions...');
            const response = await fetch(`/api/blockchain/address/${cachedAddress || address}/inscriptions`);
            if (response.ok) {
              const inscriptionsResult = await response.json();
              if (inscriptionsResult && inscriptionsResult.inscriptions) {
                setInscriptions(inscriptionsResult.inscriptions);
                localStorage.setItem('doge_cached_inscriptions', JSON.stringify(inscriptionsResult.inscriptions));
                console.log(`PRE-LOAD: Cached ${inscriptionsResult.inscriptions.length} inscriptions`);
              }
            }
          } catch (error) {
            console.error('PRE-LOAD: Inscriptions fetch failed:', error);
          }
        };

        // Pre-load transactions using backend API
        const fetchTransactionsData = async () => {
          try {
            console.log('PRE-LOAD: Fetching transactions...');
            const response = await fetch(`/api/blockchain/address/${cachedAddress || address}/transactions`);
            if (response.ok) {
              const transactionsResult = await response.json();
              if (transactionsResult && Array.isArray(transactionsResult)) {
                setTransactions(transactionsResult);
                localStorage.setItem('doge_cached_transactions', JSON.stringify(transactionsResult));
                console.log(`PRE-LOAD: Cached ${transactionsResult.length} transactions`);
              }
            }
          } catch (error) {
            console.error('PRE-LOAD: Transactions fetch failed:', error);
          }
        };

        // Execute all data fetching operations in parallel
        Promise.all([
          fetchDRC20Data(),
          fetchDunesData(), 
          fetchInscriptionsData(),
          fetchTransactionsData()
        ]).then(() => {
          console.log('PRE-LOAD: All wallet data pre-loading completed');
        }).catch((error) => {
          console.error('PRE-LOAD: Error during comprehensive data fetch:', error);
        });
        
        // Return cleanup function (for future use when we convert this to a proper hook/effect)
        const cleanup = () => {
          cleanupListeners();
        };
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
  }, [address, balance, toast, syncState, setSyncState]);

  const refreshDRC20Tokens = useCallback(async function(showToast = true) {
    try {
      setIsDrc20Loading(true);
      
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
            (response && typeof response === 'object' && 'items' in response ? 
              (response as any).items : Object.values(response as Record<string, any>));
          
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

  // Refresh inscriptions function
  const refreshInscriptions = useCallback(async function(showToast = true) {
    try {
      setIsInscriptionsLoading(true);
      console.log("Refreshing inscriptions...");
      
      const response = await fetch(`/api/blockchain/address/${address}/inscriptions`);
      if (response.ok) {
        const result = await response.json();
        if (result && result.inscriptions) {
          setInscriptions(result.inscriptions);
          localStorage.setItem('doge_cached_inscriptions', JSON.stringify(result.inscriptions));
          
          if (showToast) {
            toast({
              title: "Inscriptions Updated",
              description: `Found ${result.inscriptions.length} inscription${result.inscriptions.length !== 1 ? 's' : ''}`,
            });
          }
        }
      }
    } catch (error) {
      console.error("Error refreshing inscriptions:", error);
      if (showToast) {
        toast({
          title: "Error",
          description: "Failed to refresh inscriptions",
          variant: "destructive",
        });
      }
    } finally {
      setIsInscriptionsLoading(false);
    }
  }, [address, toast]);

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
    
    // Handle complete wallet data event (when all data is loaded after connection)
    const handleWalletDataComplete = (event: any) => {
      const { address, balance, transactions, tokens } = event.detail;
      console.log("Complete wallet data received from connection:", 
                 { 
                   address: address.substring(0, 8) + '...', 
                   balance, 
                   transactionCount: transactions?.length || 0,
                   tokenCount: tokens?.length || 0
                 });
      
      // Update all wallet data at once
      setAddress(address);
      setBalance(balance.toString());
      
      if (transactions && Array.isArray(transactions)) {
        setTransactions(transactions);
      }
      
      if (tokens && Array.isArray(tokens)) {
        setDrc20Tokens(tokens);
      }
      
      setLastSynced(Date.now());
      localStorage.setItem('doge_last_synced', Date.now().toString());
      
      // Also update connection state
      setIsConnected(true);
      
      // Build a more comprehensive description
      let description = `Successfully connected wallet`;
      
      if (transactions && transactions.length > 0) {
        description += ` with ${transactions.length} transaction${transactions.length !== 1 ? 's' : ''}`;
      }
      
      if (tokens && tokens.length > 0) {
        description += ` and ${tokens.length} DRC-20 token${tokens.length !== 1 ? 's' : ''}`;
      }
      
      // Show a success toast
      toast({
        title: "Wallet Connected",
        description,
      });
    };
    
    // Add a handler for DRC-20 token retrieval event
    const handleDrc20TokensRetrieved = (event: any) => {
      const { tokens } = event.detail;
      if (tokens && Array.isArray(tokens)) {
        console.log(`DRC-20 tokens event received with ${tokens.length} tokens`);
        setDrc20Tokens(tokens);
      }
    };
    
    window.addEventListener('metamaskConnected', handleConnectionEvent);
    window.addEventListener('wallet_data_complete', handleWalletDataComplete as EventListener);
    window.addEventListener('drc20_tokens_retrieved', handleDrc20TokensRetrieved as EventListener);
    
    // Greatly reduced auto-refresh frequency - only every 10 minutes
    const interval = setInterval(() => {
      // Skip if in cooldown or not connected
      if (isInCooldown()) {
        console.log("Auto-refresh skipped - in reconnection cooldown");
        return;
      }
      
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
      window.removeEventListener('wallet_data_complete', handleWalletDataComplete as EventListener);
      window.removeEventListener('drc20_tokens_retrieved', handleDrc20TokensRetrieved as EventListener);
      clearInterval(interval);
    };
  }, [refreshWalletData, refreshDRC20Tokens, refreshDuneTokens, refreshInscriptions, refreshTransactions]);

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
        inscriptions,
        transactions,
        isDrc20Loading,
        isDunesLoading,
        isInscriptionsLoading,
        isTransactionsLoading,
        refreshWalletData,
        refreshDRC20Tokens,
        refreshDuneTokens,
        refreshInscriptions,
        refreshTransactions
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

// The useWallet hook is now defined at the top of the file
// to avoid circular dependency issues with Fast Refresh