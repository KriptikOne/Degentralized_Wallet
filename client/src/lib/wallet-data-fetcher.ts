/**
 * Wallet Data Fetcher
 * 
 * This module handles fetching wallet data (balance, transactions, etc.) from MetaMask
 * and ensures consistent data is available even during connection issues.
 */

import { snapService } from './snap-service';

// Maximum age of cached data in milliseconds (5 minutes)
const MAX_CACHE_AGE = 5 * 60 * 1000; 

interface WalletData {
  address: string | null;
  balance: string;
  transactions: any[];
  lastUpdated: number;
}

// Track current fetching state to avoid duplicate fetches
let isFetchingBalance = false;
let isFetchingTransactions = false;

/**
 * Retrieve the current wallet data, either from MetaMask or cache
 */
export async function getWalletData(forceRefresh = false): Promise<WalletData> {
  const cachedData = getCachedWalletData();
  
  // If we have recent cached data and aren't forcing a refresh, use it
  if (!forceRefresh && 
      cachedData && 
      Date.now() - cachedData.lastUpdated < MAX_CACHE_AGE) {
    console.log("Using cached wallet data:", 
      cachedData.address?.substring(0, 8) + "...", 
      "Balance:", cachedData.balance);
    return cachedData;
  }
  
  // Otherwise fetch fresh data
  return await refreshWalletData(cachedData);
}

/**
 * Get wallet data from cache (localStorage)
 */
function getCachedWalletData(): WalletData | null {
  // Start with default empty values
  const defaultData: WalletData = {
    address: null,
    balance: "0",
    transactions: [],
    lastUpdated: 0
  };
  
  try {
    // Check if we have cached address
    const address = localStorage.getItem('doge_cached_address');
    if (!address) return null;
    
    // Get other cached values
    const balance = localStorage.getItem('doge_cached_balance') || "0";
    const lastUpdated = parseInt(localStorage.getItem('doge_cached_balance_timestamp') || "0", 10);
    
    // Try to get transactions from localStorage
    let transactions: any[] = [];
    try {
      const txData = localStorage.getItem('doge_cached_transactions');
      if (txData) {
        transactions = JSON.parse(txData);
      }
    } catch (e) {
      console.warn("Error parsing cached transactions:", e);
    }
    
    return {
      address,
      balance,
      transactions,
      lastUpdated
    };
  } catch (e) {
    console.error("Error getting cached wallet data:", e);
    return defaultData;
  }
}

/**
 * Update the wallet data cache
 */
function updateWalletDataCache(data: Partial<WalletData>): void {
  try {
    const timestamp = Date.now();
    
    // Only update address if provided
    if (data.address) {
      localStorage.setItem('doge_cached_address', data.address);
    }
    
    // Update balance if provided
    if (data.balance !== undefined) {
      localStorage.setItem('doge_cached_balance', data.balance);
      localStorage.setItem('doge_cached_balance_timestamp', timestamp.toString());
    }
    
    // Update transactions if provided
    if (data.transactions !== undefined) {
      localStorage.setItem('doge_cached_transactions', JSON.stringify(data.transactions));
      localStorage.setItem('doge_cached_transactions_timestamp', timestamp.toString());
    }
  } catch (e) {
    console.error("Error updating wallet data cache:", e);
  }
}

/**
 * Fetch fresh wallet data from MetaMask
 */
async function refreshWalletData(existingData: WalletData | null): Promise<WalletData> {
  const result: WalletData = existingData || {
    address: null,
    balance: "0",
    transactions: [],
    lastUpdated: 0
  };
  
  // Mark as updated now
  result.lastUpdated = Date.now();
  
  // Fetch wallet address
  try {
    const address = await fetchAddress();
    if (address) {
      result.address = address;
      updateWalletDataCache({ address });
    }
  } catch (e) {
    console.warn("Error fetching address:", e);
  }
  
  // Fetch wallet balance
  try {
    const balance = await fetchBalance();
    if (balance) {
      result.balance = balance;
      updateWalletDataCache({ balance });
    }
  } catch (e) {
    console.warn("Error fetching balance:", e);
  }
  
  // Fetch transactions
  try {
    const transactions = await fetchTransactions();
    if (transactions && transactions.length > 0) {
      result.transactions = transactions;
      updateWalletDataCache({ transactions });
    }
  } catch (e) {
    console.warn("Error fetching transactions:", e);
  }
  
  return result;
}

/**
 * Fetch wallet address from MetaMask
 */
async function fetchAddress(): Promise<string | null> {
  try {
    // Check if we have a cached address first
    const cachedAddress = localStorage.getItem('doge_cached_address');
    
    // If we're connected to MetaMask, try to get the address from there
    if (localStorage.getItem('doge_metamask_connected') === 'true') {
      const address = await snapService.getAddress();
      if (address) {
        return address;
      }
    }
    
    // Fall back to cached address if available
    return cachedAddress;
  } catch (e) {
    console.warn("Address fetch failed:", e);
    return localStorage.getItem('doge_cached_address');
  }
}

/**
 * Fetch wallet balance from MetaMask
 */
async function fetchBalance(): Promise<string> {
  // If already fetching, don't start another fetch
  if (isFetchingBalance) {
    console.log("Balance fetch already in progress, using cached balance");
    return localStorage.getItem('doge_cached_balance') || "0";
  }
  
  // Always try to get a fresh balance first, fallback to cached if needed
  // This is important for mobile connections where we need more aggressive fetching
  
  // Set flag to prevent concurrent fetches
  isFetchingBalance = true;
  
  try {
    // First check if we have a cached address
    const hasAddress = await fetchAddress();
    
    if (!hasAddress) {
      console.log("No address available, cannot fetch balance");
      return localStorage.getItem('doge_cached_balance') || "0";
    }
    
    // Force a connection check before fetching balance
    const isConnected = localStorage.getItem('doge_metamask_connected') === 'true';
    
    if (!isConnected) {
      // Try to re-establish connection state
      try {
        // Check if ethereum is available
        const ethereum = window.ethereum;
        if (ethereum) {
          try {
            // First check if snaps are available
            const snaps = await ethereum.request({
              method: 'wallet_getSnaps'
            });
            
            if (snaps && Object.keys(snaps).length > 0) {
              // We have snaps, likely still connected
              localStorage.setItem('doge_metamask_connected', 'true');
              console.log("Re-established connection state from available snaps");
            }
          } catch (e) {
            console.warn("Error checking snaps:", e);
          }
        }
      } catch (e) {
        console.warn("Error checking connection:", e);
      }
    }
    
    // Use snap service to get balance from MetaMask - more aggressive retries
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        console.log(`Attempting to get balance (attempt ${attempt})...`);
        
        // Try different methods based on attempt number
        let balance;
        
        if (attempt <= 3) {
          // First try the normal method
          balance = await snapService.getBalance(0);
        } else if (attempt === 4) {
          // On 4th attempt, try forcing a refresh
          if (window.ethereum) {
            try {
              // Try to refresh the connection first
              await window.ethereum.request({
                method: 'wallet_getSnaps'
              });
              
              // Short delay before retrying balance
              await new Promise(resolve => setTimeout(resolve, 500));
              balance = await snapService.getBalance(0);
            } catch (e) {
              console.warn("Error refreshing connection:", e);
            }
          }
        } else {
          // Last attempt - use any method available
          if (window.ethereum) {
            try {
              // Try invoking the snap directly as last resort
              balance = await window.ethereum.request({
                method: 'wallet_invokeSnap',
                params: {
                  snapId: 'npm:@doggyfi-official/kobosu',
                  request: {
                    method: 'doge_getBalance',
                    params: { addressIndex: 0 }
                  }
                }
              });
            } catch (e) {
              console.warn("Direct snap invocation failed:", e);
            }
          }
        }
        
        if (balance) {
          // Normalize the balance to a string
          const balanceStr = typeof balance === 'string' ? balance : String(balance);
          
          // Cache the balance
          localStorage.setItem('doge_cached_balance', balanceStr);
          localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
          
          // Mark connection as successful
          localStorage.setItem('doge_metamask_connected', 'true');
          localStorage.setItem('doge_connection_state', 'connected');
          
          // Also set cached address if not already set
          const address = await fetchAddress();
          if (address) {
            localStorage.setItem('doge_cached_address', address);
          }
          
          console.log(`Successfully fetched balance: ${balanceStr} DOGE`);
          
          // Update the UI indicators
          if (window.updateWalletIndicator) {
            window.updateWalletIndicator('connected');
          }
          
          // Dispatch a wallet update event
          window.dispatchEvent(new CustomEvent('wallet_data_updated', {
            detail: {
              address,
              balance: balanceStr,
              lastUpdated: Date.now()
            }
          }));
          
          return balanceStr;
        }
      } catch (e) {
        console.warn(`Failed to get balance, attempt ${attempt}:`, e);
        
        // Wait before retry with increasing delay
        await new Promise(resolve => setTimeout(resolve, attempt * 500));
      }
    }
    
    // If all attempts failed, return cached balance but make sure UI knows
    const cachedBalance = localStorage.getItem('doge_cached_balance') || "0";
    
    // If we have a cached address but failed to get fresh balance, mark as using cached
    if (localStorage.getItem('doge_cached_address')) {
      localStorage.setItem('doge_using_cached_address', 'true');
      
      // Update UI indicators
      if (window.updateWalletIndicator) {
        window.updateWalletIndicator('cached');
      }
    }
    
    return cachedBalance;
  } catch (e) {
    console.error("Error fetching balance:", e);
    return localStorage.getItem('doge_cached_balance') || "0";
  } finally {
    // Clear fetching flag
    isFetchingBalance = false;
  }
}

/**
 * Fetch transactions from MetaMask
 */
async function fetchTransactions(): Promise<any[]> {
  // If already fetching, don't start another fetch
  if (isFetchingTransactions) {
    console.log("Transactions fetch already in progress");
    
    // Return cached transactions if available
    try {
      const cachedTx = localStorage.getItem('doge_cached_transactions');
      if (cachedTx) {
        const parsed = JSON.parse(cachedTx);
        console.log(`Using cached transactions: ${parsed.length} items`);
        return parsed;
      }
    } catch (e) {
      console.warn("Error parsing cached transactions:", e);
    }
    
    return [];
  }
  
  // First check if we're connected - if not, we'll still try but with fallbacks
  const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
  
  // Set flag to prevent concurrent fetches
  isFetchingTransactions = true;
  
  try {
    // Try to get fresh transactions if we think we're connected
    if (isExplicitlyConnected || window.ethereum) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`Attempting to get transactions (attempt ${attempt})...`);
          
          // Direct or indirect approach based on attempt number
          let txs;
          
          if (attempt <= 2) {
            // Standard approach first
            txs = await snapService.getTransactions();
          } else {
            // Direct approach as last resort
            if (window.ethereum) {
              try {
                // Try direct invocation
                txs = await window.ethereum.request({
                  method: 'wallet_invokeSnap',
                  params: {
                    snapId: 'npm:@doggyfi-official/kobosu',
                    request: {
                      method: 'doge_getTransactions'
                    }
                  }
                });
              } catch (e) {
                console.warn("Direct transaction fetch failed:", e);
              }
            }
          }
          
          if (txs && Array.isArray(txs)) {
            // Cache the transactions
            localStorage.setItem('doge_cached_transactions', JSON.stringify(txs));
            localStorage.setItem('doge_cached_transactions_timestamp', Date.now().toString());
            
            console.log(`Transactions retrieved successfully: ${txs.length} items`);
            
            // Ensure wallet connection state is properly set
            if (!isExplicitlyConnected && txs.length > 0) {
              localStorage.setItem('doge_metamask_connected', 'true');
              localStorage.setItem('doge_connection_state', 'connected');
              
              // Update UI indicators
              if (window.updateWalletIndicator) {
                window.updateWalletIndicator('connected');
              }
            }
            
            return txs;
          }
        } catch (e) {
          console.warn(`Failed to get transactions, attempt ${attempt}:`, e);
          
          // Wait before retry with increasing delay
          await new Promise(resolve => setTimeout(resolve, attempt * 700));
        }
      }
    }
    
    // If we reach here, either we're not connected or fetching failed
    // Return cached transactions if available
    try {
      const cachedTx = localStorage.getItem('doge_cached_transactions');
      if (cachedTx) {
        const parsed = JSON.parse(cachedTx);
        console.log(`Using cached transactions: ${parsed.length} items`);
        
        // If we have cached address but fetching failed, mark as using cached mode
        if (localStorage.getItem('doge_cached_address') && !isExplicitlyConnected) {
          localStorage.setItem('doge_using_cached_address', 'true');
          
          // Update UI indicators
          if (window.updateWalletIndicator) {
            window.updateWalletIndicator('cached');
          }
        }
        
        return parsed;
      }
    } catch (e) {
      console.warn("Error parsing cached transactions:", e);
    }
    
    return [];
  } finally {
    // Clear fetching flag
    isFetchingTransactions = false;
  }
}

/**
 * Initialize wallet data monitoring
 */
export function initWalletDataMonitor(): () => void {
  console.log("Initializing wallet data monitor");
  
  // Handler for connection events
  const handleConnectionEvent = () => {
    // Schedule a refresh after a short delay
    setTimeout(() => {
      refreshWalletData(getCachedWalletData())
        .then((data) => {
          console.log("Wallet data refreshed after connection event");
          
          // Dispatch an event to notify the UI
          window.dispatchEvent(new CustomEvent('wallet_data_updated', {
            detail: data
          }));
        })
        .catch(e => console.error("Error refreshing wallet data:", e));
    }, 500);
  };
  
  // Listen for connection events
  window.addEventListener('metamask_connection_updated', handleConnectionEvent);
  window.addEventListener('metamaskConnected', handleConnectionEvent);
  
  // Set up periodic refresh (every 60 seconds)
  const intervalId = setInterval(() => {
    // Only refresh if connected
    if (localStorage.getItem('doge_metamask_connected') === 'true') {
      console.log("Auto-refreshing wallet data");
      refreshWalletData(getCachedWalletData())
        .then((data) => {
          // Dispatch an event to notify the UI
          window.dispatchEvent(new CustomEvent('wallet_data_updated', {
            detail: data
          }));
        })
        .catch(e => console.error("Error auto-refreshing wallet data:", e));
    } else {
      console.log("Auto-refresh skipped - not connected");
    }
  }, 60000);
  
  // Return cleanup function
  return () => {
    window.removeEventListener('metamask_connection_updated', handleConnectionEvent);
    window.removeEventListener('metamaskConnected', handleConnectionEvent);
    clearInterval(intervalId);
  };
}

// Export direct refresh method for components to use
export const refreshWalletDataAndNotify = async () => {
  try {
    const data = await refreshWalletData(getCachedWalletData());
    
    // Dispatch an event to notify the UI
    window.dispatchEvent(new CustomEvent('wallet_data_updated', {
      detail: data
    }));
    
    return data;
  } catch (e) {
    console.error("Error refreshing wallet data:", e);
    return getCachedWalletData() || {
      address: null,
      balance: "0",
      transactions: [],
      lastUpdated: 0
    };
  }
};