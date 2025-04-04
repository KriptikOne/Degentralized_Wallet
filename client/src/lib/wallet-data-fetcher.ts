/**
 * Wallet Data Fetcher
 * 
 * This module handles fetching wallet data (balance, transactions, etc.) from MetaMask
 * and ensures consistent data is available even during connection issues.
 * 
 * Includes fallback to SoChain API when MetaMask data is unavailable or incorrect.
 */

import { snapService } from './snap-service';
import axios from 'axios';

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
  // Check if verification is in cooldown period
  const lastVerification = parseInt(localStorage.getItem('doge_last_verification_time') || '0', 10);
  const verificationCooldown = 30 * 1000; // 30 seconds cooldown
  
  if (Date.now() - lastVerification < verificationCooldown) {
    console.log("Balance fetch skipped due to verification cooldown - using cached data if available");
    return localStorage.getItem('doge_cached_balance') || "0";
  }
  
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
    const address = await fetchAddress();
    
    if (!address) {
      console.log("No address available, cannot fetch balance");
      return localStorage.getItem('doge_cached_balance') || "0";
    }
    
    // Force connection detection before proceeding
    await ensureConnected();
    
    // Set a verification timestamp to prevent excessive attempts
    localStorage.setItem('doge_last_verification_time', Date.now().toString());
    
    // Use snap service to get balance from MetaMask - more aggressive retries
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        console.log(`Attempting to get balance (attempt ${attempt})...`);
        
        // Try different methods based on attempt number
        let balance;
        
        if (attempt === 1) {
          // First try method 1: Standard snap service approach
          balance = await snapService.getBalance(0);
        } else if (attempt === 2) {
          // Second try method 2: Force snap reconnection
          // Reset all snap service caches first
          if (typeof snapService.resetCache === 'function') {
            snapService.resetCache();
            console.log("Reset snap cache before attempt 2");
          }
          
          // Reconnect to MetaMask if possible
          if (window.ethereum) {
            try {
              // Try to get accounts first
              const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
              });
              
              if (accounts && accounts.length > 0) {
                console.log("Got accounts:", accounts[0].substring(0, 10) + "...");
                
                // Short delay before trying snap
                await new Promise(resolve => setTimeout(resolve, 500));
                
                // Try to get snap
                await window.ethereum.request({
                  method: 'wallet_getSnaps'
                });
                
                // Try to get balance again
                balance = await snapService.getBalance(0);
              }
            } catch (e) {
              console.warn("Error reconnecting to MetaMask:", e);
            }
          }
        } else {
          // Final attempt method 3: Direct snap invocation with connection verification
          if (window.ethereum) {
            try {
              // Try a more comprehensive verification approach 
              console.log("Verification attempt " + attempt + " Method 2: Checking accounts");
              
              // First request accounts
              const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
              });
              
              if (accounts && accounts.length > 0) {
                console.log("Connection verified successfully");
                
                // Try a direct snap invoke approach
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
              } else {
                console.log("Verification failed - no accounts available");
              }
            } catch (e) {
              console.warn("Direct snap invocation failed:", e);
              
              // Try one more approach - use the snap service with a fresh request
              try {
                console.log("Attempting direct getBalance invocation via snap service...");
                // Try an alternative approach without the force parameter
                balance = await snapService.getBalance(0);
              } catch (innerE) {
                console.warn("Final balance attempt failed:", innerE);
              }
            }
          }
        }
        
        if (balance) {
          // Normalize the balance to a string
          const balanceStr = typeof balance === 'string' ? balance : String(balance);
          
          // Check if balance is "0" or "0.0" when it shouldn't be - use SoChain API as fallback
          if (parseFloat(balanceStr) === 0) {
            console.log("MetaMask Snap returned zero balance, trying SoChain fallback API...");
            try {
              const sochainBalance = await fetchBalanceFromSoChain(address);
              if (sochainBalance && parseFloat(sochainBalance) > 0) {
                console.log(`SoChain API returned non-zero balance: ${sochainBalance}`);
                
                // Use the SoChain balance instead
                localStorage.setItem('doge_cached_balance', sochainBalance);
                localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
                localStorage.setItem('doge_balance_source', 'sochain');
                
                // Mark connection as "mixed" - using MetaMask for address but SoChain for data
                localStorage.setItem('doge_metamask_connected', 'true');
                localStorage.setItem('doge_connection_state', 'connected');
                localStorage.setItem('doge_using_cached_address', 'false');
                
                console.log(`Using SoChain balance: ${sochainBalance} DOGE`);
                
                // Update UI as connected
                if (window.updateWalletIndicator) {
                  window.updateWalletIndicator('connected');
                }
                
                // Dispatch event with SoChain balance
                window.dispatchEvent(new CustomEvent('wallet_data_updated', {
                  detail: {
                    address,
                    balance: sochainBalance,
                    lastUpdated: Date.now()
                  }
                }));
                
                return sochainBalance;
              }
            } catch (sochainError) {
              console.warn("Error fetching from SoChain fallback:", sochainError);
            }
          }
          
          // Cache the balance from MetaMask if SoChain fallback wasn't used or failed
          localStorage.setItem('doge_cached_balance', balanceStr);
          localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
          localStorage.setItem('doge_balance_source', 'metamask');
          
          // Mark connection as successful
          localStorage.setItem('doge_metamask_connected', 'true');
          localStorage.setItem('doge_connection_state', 'connected');
          localStorage.setItem('doge_using_cached_address', 'false');
          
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
        
        console.log(`Balance attempt ${attempt} failed, trying next method...`);
        
        // Wait before retry with increasing delay
        if (attempt < 3) {
          await new Promise(resolve => setTimeout(resolve, attempt * 1000));
        }
      } catch (e) {
        console.error(`Failed to get balance (attempt ${attempt})`, e);
        
        // Wait before retry with increasing delay
        if (attempt < 3) {
          await new Promise(resolve => setTimeout(resolve, attempt * 1000));
        }
      }
    }
    
    // If all attempts failed, return cached balance but make sure UI knows
    const cachedBalance = localStorage.getItem('doge_cached_balance') || "0";
    
    // If we have a cached address but failed to get fresh balance, mark as using cached
    if (address) {
      localStorage.setItem('doge_using_cached_address', 'true');
      localStorage.setItem('doge_connection_state', 'cached');
      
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
 * Helper function to ensure the wallet is connected before operations
 */
async function ensureConnected(): Promise<boolean> {
  // Check if we're already marked as connected
  const isConnected = localStorage.getItem('doge_metamask_connected') === 'true';
  
  // If already connected, quick verification
  if (isConnected && window.ethereum) {
    try {
      // Quick check for access - no popup if already allowed
      const accounts = await window.ethereum.request({
        method: 'eth_accounts'
      });
      
      if (accounts && accounts.length > 0) {
        console.log("Fast connection verification successful");
        return true;
      }
    } catch (e) {
      console.warn("Fast connection verification failed:", e);
    }
  }
  
  // More thorough connection verification needed
  try {
    // Check if ethereum is available
    const ethereum = window.ethereum;
    if (ethereum) {
      try {
        // Request account access - may trigger popup
        console.log("Requesting MetaMask account access...");
        const accounts = await ethereum.request({
          method: 'eth_requestAccounts'
        });
        
        if (accounts && accounts.length > 0) {
          console.log("Account access granted:", accounts[0].substring(0, 10) + "...");
          
          // Check for snaps
          try {
            const snaps = await ethereum.request({
              method: 'wallet_getSnaps'
            });
            
            if (snaps && Object.keys(snaps).length > 0) {
              // We have snaps, we're connected
              localStorage.setItem('doge_metamask_connected', 'true');
              localStorage.setItem('doge_connection_state', 'connected');
              console.log("Connection verified with active snaps");
              return true;
            } else {
              console.log("No snaps found, attempting to connect one");
              
              // Try to connect to our snap
              try {
                await ethereum.request({
                  method: 'wallet_requestSnaps',
                  params: {
                    'npm:@doggyfi-official/kobosu': {}
                  }
                });
                
                localStorage.setItem('doge_metamask_connected', 'true');
                localStorage.setItem('doge_connection_state', 'connected');
                console.log("Successfully connected to snap");
                return true;
              } catch (e) {
                console.warn("Failed to connect to snap:", e);
              }
            }
          } catch (e) {
            console.warn("Error checking snaps:", e);
          }
        }
      } catch (e) {
        console.warn("Error requesting account access:", e);
      }
    }
  } catch (e) {
    console.warn("Error checking connection:", e);
  }
  
  return false;
}

/**
 * Fetch transactions from MetaMask
 */
async function fetchTransactions(): Promise<any[]> {
  // Check if verification is in cooldown period
  const lastVerification = parseInt(localStorage.getItem('doge_last_verification_time') || '0', 10);
  const verificationCooldown = 30 * 1000; // 30 seconds cooldown
  
  if (Date.now() - lastVerification < verificationCooldown) {
    console.log("Transactions fetch skipped due to verification cooldown - using cached data if available");
    // Return cached transactions if available
    try {
      const cachedTx = localStorage.getItem('doge_cached_transactions');
      if (cachedTx) {
        const parsed = JSON.parse(cachedTx);
        return parsed;
      }
    } catch (e) {
      console.warn("Error parsing cached transactions during cooldown:", e);
    }
    return [];
  }
  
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
  
  // Set flag to prevent concurrent fetches
  isFetchingTransactions = true;
  
  try {
    // First ensure we're connected
    await ensureConnected();
    
    // Keep track of remaining attempts
    let attemptsRemaining = 3;
    
    while (attemptsRemaining > 0) {
      console.log(`Requesting transactions (attempts remaining: ${attemptsRemaining})`);
      
      try {
        // Use the appropriate method based on remaining attempts
        let txs;
        
        if (attemptsRemaining === 3) {
          // First attempt: Standard approach through snap service
          txs = await snapService.getTransactions();
        } 
        else if (attemptsRemaining === 2) {
          // Second attempt: Try to reconnect and then fetch
          if (window.ethereum) {
            try {
              // Force reconnection
              const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
              });
              
              if (accounts && accounts.length > 0) {
                // Now try to get transactions with snap service
                txs = await snapService.getTransactions();
              }
            } catch (e) {
              console.warn("Error during reconnection attempt for transactions:", e);
            }
          }
        }
        else {
          // Final attempt: Try direct snap invocation
          if (window.ethereum) {
            try {
              // Direct snap invocation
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
              console.error("Failed to get transactions (attempt " + attemptsRemaining + ")", e);
            }
          }
        }
        
        // If we got transactions, process and return them
        if (txs && Array.isArray(txs)) {
          // Process transactions - normalize format if needed
          const processedTxs = txs.map(tx => {
            // Ensure consistent format
            return {
              ...tx,
              // Add default values for any missing fields
              timestamp: tx.timestamp || Date.now(),
              confirmed: tx.confirmed !== undefined ? tx.confirmed : true,
              amount: tx.amount || "0"
            };
          });
          
          // Cache the processed transactions
          localStorage.setItem('doge_cached_transactions', JSON.stringify(processedTxs));
          localStorage.setItem('doge_cached_transactions_timestamp', Date.now().toString());
          
          console.log(`Transactions retrieved successfully: ${processedTxs.length} items`);
          
          // Mark connection as successful and update UI
          localStorage.setItem('doge_metamask_connected', 'true');
          localStorage.setItem('doge_connection_state', 'connected');
          localStorage.setItem('doge_using_cached_address', 'false');
          
          if (window.updateWalletIndicator) {
            window.updateWalletIndicator('connected');
          }
          
          return processedTxs;
        }
        
        // If we didn't get transactions, decrement attempts and retry
        attemptsRemaining--;
        
        // Wait between attempts with increasing delay
        if (attemptsRemaining > 0) {
          await new Promise(resolve => setTimeout(resolve, (4 - attemptsRemaining) * 1000));
        }
      } catch (e) {
        console.error(`Error fetching transactions:`, e);
        attemptsRemaining--;
        
        // Wait between attempts with increasing delay
        if (attemptsRemaining > 0) {
          await new Promise(resolve => setTimeout(resolve, (4 - attemptsRemaining) * 1000));
        }
      }
    }
    
    // If all attempts failed, return cached data and update UI state
    console.log("All transaction fetch attempts failed, using cached transactions");
    
    // Get cached transactions
    try {
      const cachedTx = localStorage.getItem('doge_cached_transactions');
      if (cachedTx) {
        const parsed = JSON.parse(cachedTx);
        console.log(`Using cached transactions: ${parsed.length} items`);
        
        // Mark as using cached data
        const address = localStorage.getItem('doge_cached_address');
        if (address) {
          localStorage.setItem('doge_using_cached_address', 'true');
          localStorage.setItem('doge_connection_state', 'cached');
          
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
    
    // As a last resort, return empty array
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

/**
 * Fetch wallet balance from SoChain API when MetaMask fails
 */
async function fetchBalanceFromSoChain(address: string): Promise<string | null> {
  try {
    console.log(`Fetching balance from SoChain API for address: ${address}`);
    
    // Call our server-side fallback endpoint
    const response = await axios.get(`/api/sochain/address/${address}`);
    
    if (response.status === 200 && response.data) {
      const balance = response.data.balance;
      console.log(`SoChain balance for ${address}: ${balance} DOGE`);
      
      // Verify balance is a valid number
      const numBalance = parseFloat(balance);
      if (!isNaN(numBalance)) {
        return balance;
      } else {
        console.warn(`SoChain returned invalid balance format: ${balance}`);
        return null;
      }
    } else {
      console.warn("SoChain API returned an invalid response");
      return null;
    }
  } catch (error) {
    console.error("Error fetching balance from SoChain:", error);
    return null;
  }
}

/**
 * Fetch transactions from SoChain API when MetaMask fails
 */
async function fetchTransactionsFromSoChain(address: string): Promise<any[]> {
  try {
    console.log(`Fetching transactions from SoChain API for address: ${address}`);
    
    // Call our server-side fallback endpoint
    const response = await axios.get(`/api/sochain/transactions/${address}?limit=50`);
    
    if (response.status === 200 && response.data && Array.isArray(response.data.transactions)) {
      const transactions = response.data.transactions;
      console.log(`SoChain returned ${transactions.length} transactions for ${address}`);
      
      // Return the transactions
      return transactions;
    } else {
      console.warn("SoChain API returned invalid transaction data");
      return [];
    }
  } catch (error) {
    console.error("Error fetching transactions from SoChain:", error);
    return [];
  }
}

// Export direct refresh method for components to use
export const refreshWalletDataAndNotify = async () => {
  console.log("Refreshing wallet data with enhanced resilience...");
  
  // Track retry attempts
  let retryCount = 0;
  const maxRetries = 3;
  
  const attemptRefresh = async (): Promise<WalletData> => {
    try {
      // Force reconnection check on first attempt
      if (retryCount === 0 && window.ethereum) {
        try {
          // Check if we have a connection to MetaMask
          const accounts = await window.ethereum.request({
            method: 'eth_accounts'
          });
          
          if (accounts && accounts.length > 0) {
            console.log("MetaMask appears connected with accounts:", accounts[0]);
            localStorage.setItem('doge_metamask_connected', 'true');
            
            // Try to get snaps to verify deep connection
            try {
              const snaps = await window.ethereum.request({
                method: 'wallet_getSnaps'
              });
              
              if (snaps && Object.keys(snaps).length > 0) {
                console.log("Snap connection verified");
              }
            } catch (e) {
              console.warn("Error checking snaps, continuing anyway:", e);
            }
          } else {
            console.log("No active accounts found in MetaMask");
          }
        } catch (e) {
          console.warn("Error checking connection status:", e);
        }
      }
      
      // Try to refresh data
      const data = await refreshWalletData(getCachedWalletData());
      
      // Track if we had a successful refresh
      const hasBalance = data.balance && data.balance !== "0";
      const hasAddress = data.address && data.address.length > 0;
      
      // If we don't have the minimal data we need, and have retries left, try again
      if ((!hasBalance || !hasAddress) && retryCount < maxRetries) {
        retryCount++;
        console.log(`Incomplete data on attempt ${retryCount}, retrying...`);
        
        // Wait with exponential backoff
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
        return attemptRefresh();
      }
      
      // Dispatch an event to notify the UI about the data
      window.dispatchEvent(new CustomEvent('wallet_data_updated', {
        detail: data
      }));
      
      // If we got data but still not complete, set appropriate connection state
      if (data.address && (!data.balance || data.balance === "0")) {
        localStorage.setItem('doge_using_cached_address', 'true');
        
        // Update UI indicators
        if (window.updateWalletIndicator) {
          window.updateWalletIndicator('cached');
          console.log("Set connection indicator to cached due to incomplete data");
        }
      } 
      // If we got complete data, ensure connection state is correct
      else if (data.address && data.balance && data.balance !== "0") {
        localStorage.setItem('doge_metamask_connected', 'true');
        localStorage.setItem('doge_using_cached_address', 'false');
        
        // Update UI indicators
        if (window.updateWalletIndicator) {
          window.updateWalletIndicator('connected');
          console.log("Set connection indicator to connected with complete data");
        }
      }
      
      return data;
    } catch (e) {
      console.error("Error in refresh attempt:", e);
      
      // If we have retries left, try again
      if (retryCount < maxRetries) {
        retryCount++;
        console.log(`Error on attempt ${retryCount}, retrying...`);
        
        // Wait with exponential backoff
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount));
        return attemptRefresh();
      }
      
      // Fall back to cached data if all attempts fail
      console.error("All refresh attempts failed, using cached data");
      const cachedData = getCachedWalletData() || {
        address: null,
        balance: "0",
        transactions: [],
        lastUpdated: 0
      };
      
      // Update UI to show cached state if we have an address
      if (cachedData.address) {
        localStorage.setItem('doge_using_cached_address', 'true');
        
        // Update UI indicators
        if (window.updateWalletIndicator) {
          window.updateWalletIndicator('cached');
          console.log("Set connection indicator to cached due to refresh failure");
        }
      }
      
      return cachedData;
    }
  };
  
  // Start the refresh attempt chain
  return attemptRefresh();
};