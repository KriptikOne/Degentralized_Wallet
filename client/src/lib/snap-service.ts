import { MetaMaskInpageProvider } from "@metamask/providers";
import { markDisconnection, clearReconnectCooldown } from "@/utils/connection-utils";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const SNAP_ID = "npm:@doggyfi-official/kobosu";

// Define developer fee configuration
const DEV_FEE_CONFIG = {
  addresses: ["dev_address_1", "dev_address_2", "dev_address_3"], // Replace with actual DOGE addresses
  percentages: [0.01, 0.005, 0.0025], // 1%, 0.5%, 0.25% of the transaction amount
  dustThreshold: 100, // 0.001 DOGE in satoshis
};

export class SnapService {
  private static instance: SnapService;
  private cache: {
    address?: { value: string; timestamp: number };
    balance?: { value: string; timestamp: number };
    transactions?: { value: any[]; timestamp: number };
    disconnectedAddress?: { value: string; timestamp: number };
    duneBalances?: { value: any; timestamp: number };
    drc20Tokens?: { value: any[]; timestamp: number };
    drc20Info?: { [ticker: string]: { value: any; timestamp: number } };
    duneMetadata?: { [duneId: string]: { value: any; timestamp: number } };
  };
  private readonly CACHE_TTL = 5 * 60 * 1000; // Cache TTL in milliseconds (5 minutes)
  private lastRequestTimes: { [key: string]: number } = {};
  private readonly THROTTLE_INTERVAL = 5 * 1000; // 5 seconds between similar requests
  private readonly CONNECTION_THROTTLE_INTERVAL = 2000; // 2 seconds for connection-related requests
  private readonly INITIAL_CONNECTION_THROTTLE = 500; // Much shorter for very first connection
  private activeRequests: { [key: string]: boolean } = {};
  private connected: boolean = false;
  private _keepAliveInterval: any = null;

  private constructor() {
    this.cache = {};
  }

  private shouldThrottle(requestType: string): boolean {
    const now = Date.now();
    const isInCooldown =
      localStorage.getItem("doge_mm_disconnection_timestamp") !== null;
    
    // Critical operations bypass throttling completely
    const isCriticalOperation = 
      requestType === "getState" || 
      requestType.includes("cached") ||
      requestType === "connectSnap";
      
    // First startup operations get high priority
    const isHighPriorityOperation = 
      !this.connected &&
      (requestType === "getAddress-0" ||
       requestType === "getBalance-0");
    
    if (isCriticalOperation) {
      console.log(`Bypassing throttle for critical operation: ${requestType}`);
      this.lastRequestTimes[requestType] = now;
      return false;
    }
    
    if (isHighPriorityOperation && !this.cache.balance) {
      console.log(`Bypassing throttle for initial ${requestType} fetch`);
      this.lastRequestTimes[requestType] = now;
      return false;
    }
    
    if (isInCooldown && !isCriticalOperation && !isHighPriorityOperation) {
      console.log(`Request ${requestType} throttled (in reconnection cooldown)`);
      return true;
    }

    // Check if there's already an active request of this type
    if (this.activeRequests[requestType]) {
      // Special case for initial connection - we need to allow these even if in progress
      if (isHighPriorityOperation) {
        console.log(`Request ${requestType} in progress but allowing for initial connection`);
        return false;
      }
      console.log(`Request ${requestType} already in progress, throttling`);
      return true;
    }

    // Calculate throttle intervals based on request type
    let throttleInterval = 10000; // Default interval: 10 seconds
    
    // Adjust throttling for address and balance requests
    if (requestType.startsWith("getAddress") || requestType.startsWith("getBalance")) {
      if (!this.connected) {
        // Allow more frequent requests during initial connection
        throttleInterval = 500; // 0.5 seconds during initial connection
      } else if (this.cache.balance || this.cache.address) {
        // We already have some data, can throttle more aggressively
        throttleInterval = 3000; // 3 seconds if we have cached data
      } else {
        // Standard case when connected but no cache
        throttleInterval = 2000; // 2 seconds
      }
    }

    const lastTime = this.lastRequestTimes[requestType] || 0;
    const timeSinceLastRequest = now - lastTime;

    if (timeSinceLastRequest < throttleInterval) {
      console.log(
        `Request ${requestType} throttled (called too frequently, min interval: ${throttleInterval}ms)`,
      );
      return true;
    }

    this.lastRequestTimes[requestType] = now;
    this.activeRequests[requestType] = true;
    return false;
  }

  private markRequestComplete(requestType: string): void {
    this.activeRequests[requestType] = false;
  }

  resetCache(keepAddress: boolean = true): void {
    console.log(
      "Resetting SnapService cache" + (keepAddress ? " (keeping address)" : ""),
    );
    const addressCache = keepAddress ? this.cache.address : undefined;
    const disconnectedAddressCache = this.cache.disconnectedAddress;
    this.cache = {};
    if (keepAddress && addressCache) this.cache.address = addressCache;
    if (disconnectedAddressCache)
      this.cache.disconnectedAddress = disconnectedAddressCache;
    this.activeRequests = {};
    this.lastRequestTimes = {};
  }
  
  /**
   * Check if a snap error is likely due to a method name mismatch/missing doge_ prefix
   * This helps identify when we should retry with a different method name format
   * @param error The error to check
   * @returns True if the error looks like a method not found error
   */
  private isMethodNotFoundError(error: any): boolean {
    if (!error) return false;
    
    // Check for various error message patterns that indicate method not found
    if (error.message) {
      const msg = error.message.toLowerCase();
      if (
        msg.includes("method not found") || 
        msg.includes("method not supported") ||
        msg.includes("unsupported method") ||
        msg.includes("unknown method") ||
        msg.includes("not implement") ||
        msg.includes("cannot read") && msg.includes("method") ||
        msg.includes("invalid method")
      ) {
        return true;
      }
    }
    
    // Also check error code patterns
    if (error.code) {
      return error.code === -32601 || // Standard JSON-RPC method not found
             error.code === 4200;     // Some providers use this for unsupported method
    }
    
    return false;
  }
  
  /**
   * Check if an error indicates UTXO-related issues that would require state repair
   * This helps identify when we should trigger the repairSnapState process
   * @param error The error to check
   * @returns True if the error appears to be related to UTXO state issues
   */
  private isUtxoStateError(error: any): boolean {
    if (!error) return false;
    
    // Convert error or error message to string for easy checking
    const errorString = typeof error === 'string' 
      ? error.toLowerCase() 
      : (error.message ? error.message.toLowerCase() : String(error).toLowerCase());
    
    // Check for MetaMask snap connection/execution errors that indicate deeper issues
    if (
      errorString.includes("no rpc handler") ||
      errorString.includes("snap execution service") ||
      errorString.includes("failed to respond to the request in time") ||
      errorString.includes("snap service returned no") ||
      errorString.includes("failed to respond in time")
    ) {
      console.log("Detected snap execution/connection issue in error:", errorString.substring(0, 100) + "...");
      return true;
    }
    
    // Check for common UTXO-related error patterns
    return (
      // Direct unspents iteration errors
      errorString.includes("unspents is not iterable") ||
      (errorString.includes("cannot read") && errorString.includes("unspents")) ||
      (errorString.includes("is not a function") && errorString.includes("unspents")) ||
      
      // UTXO mapping/reduce errors
      (errorString.includes("reduce") && errorString.includes("undefined")) ||
      (errorString.includes("map") && errorString.includes("undefined")) ||
      (errorString.includes("cannot read") && errorString.includes("utxo")) ||
      
      // Balance calculation errors that often relate to UTXOs
      (errorString.includes("balance calculation") && errorString.includes("failed")) ||
      (errorString.includes("undefined") && errorString.includes("balance") && errorString.includes("calculation")) ||
      
      // Transaction building errors often related to UTXO issues
      (errorString.includes("insufficient") && errorString.includes("funds") && errorString.includes("utxo")) ||
      (errorString.includes("missing") && errorString.includes("utxo")) ||
      
      // Method not found errors - may indicate snap execution issues
      (errorString.includes("method not found") && (
        errorString.includes("doge_") || 
        errorString.includes("getbalance") || 
        errorString.includes("getaddress") || 
        errorString.includes("utxo") ||
        errorString.includes("unspen")
      )) ||
      
      // Specific error messages observed in the logs
      errorString.includes("i.unspents is not iterable") ||
      errorString.includes("t.unspents is not iterable") ||
      (errorString.includes("cannot destructure property") && errorString.includes("unspent"))
    );
  }
  
  /**
   * Repair snap issues by attempting to fix UTXO data problems
   * This is used when we detect specific errors like 'reduce' or 'not iterable'
   * that indicate there might be corrupted UTXO data
   */
  async repairSnapState(): Promise<boolean> {
    console.log("⚠️ Attempting to repair snap state due to UTXO data issues...");
    try {
      // First, ensure the snap is connected
      try {
        await this.connectSnap();
      } catch (err) {
        console.error("Cannot repair: Failed to connect to snap", err);
        return false;
      }

      // Get the ethereum object
      const { ethereum } = window;
      if (!ethereum) {
        console.error("Cannot repair: MetaMask is not installed");
        return false;
      }

      // Try to clear any in-progress operations
      try {
        await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_cancelOperations",
              params: {} 
            },
          },
        });
        console.log("Cancelled any in-progress operations");
      } catch (err) {
        // This method might not exist, just continue
        console.log("Cancel operations not supported, continuing with repair");
      }

      // Check wallet state to diagnose issues
      let snapState;
      try {
        console.log("Fetching snap state to diagnose issues...");
        snapState = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { method: "doge_getState", params: { } },
          },
        });
        
        if (snapState) {
          console.log("Successfully retrieved snap state for diagnosis");
          
          // Check for null or undefined unspents
          const hasUnspentsIssue = !snapState.unspents || 
            (Array.isArray(snapState.unspents) && snapState.unspents.length === 0) ||
            (typeof snapState.unspents === 'object' && Object.keys(snapState.unspents).length === 0);
            
          if (hasUnspentsIssue) {
            console.log("Detected empty or missing unspents in state - will attempt targeted repair");
          }
        }
      } catch (err) {
        console.log("Could not retrieve state for diagnosis, continuing with standard repair");
      }

      // Try multiple repair strategies starting with the least invasive

      // Strategy 1: Try to explicitly refresh the UTXO data with robust fallbacks
      let utxoRefreshSuccess = false;
      
      // Try multiple methods with fallbacks between prefixed and non-prefixed versions
      console.log("Strategy 1A: Attempting UTXO refresh with doge_refreshUtxos...");
      try {
        // Try with doge_ prefix first
        await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_refreshUtxos", 
              params: { 
                force: true,
                addressIndex: 0  // Add addressIndex to avoid parameter mismatch
              } 
            },
          },
        });
        console.log("UTXO refresh successful with doge_refreshUtxos!");
        utxoRefreshSuccess = true;
      } catch (prefixErr) {
        console.log("UTXO refresh with doge_refreshUtxos failed:", prefixErr);
        
        // Try without prefix as fallback
        console.log("Strategy 1B: Attempting UTXO refresh without prefix...");
        try {
          await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "refreshUtxos", 
                params: { 
                  force: true,
                  addressIndex: 0
                } 
              },
            },
          });
          console.log("UTXO refresh successful with refreshUtxos!");
          utxoRefreshSuccess = true;
        } catch (noPrefixErr) {
          console.log("UTXO refresh without prefix also failed:", noPrefixErr);
        }
      }
      
      // If neither worked, try direct utxo fetching which might reset internal state
      if (!utxoRefreshSuccess) {
        console.log("Strategy 1C: Attempting getUtxos as fallback repair mechanism...");
        try {
          // Try with doge_ prefix first
          await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_getUtxos", 
                params: { addressIndex: 0 } 
              },
            },
          });
          console.log("getUtxos successful with doge_getUtxos - may have fixed internal state!");
          utxoRefreshSuccess = true;
        } catch (getUtxoErr) {
          console.log("getUtxos with prefix failed:", getUtxoErr);
          
          // Try without prefix
          try {
            await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "getUtxos", 
                  params: { addressIndex: 0 } 
                },
              },
            });
            console.log("getUtxos successful without prefix - may have fixed internal state!");
            utxoRefreshSuccess = true;
          } catch (noPrefixUtxoErr) {
            console.log("All UTXO refresh approaches failed, will try next strategy");
          }
        }
      }

      // Strategy 2: Clear transaction cache to force UTXO recalculation with fallback
      let txCacheResetSuccess = false;
      
      // Try with doge_ prefix first
      try {
        console.log("Strategy 2A: Attempting to reset transaction cache with doge_resetState...");
        await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_resetState", 
              params: { 
                type: "transactions",
                addressIndex: 0  // Include addressIndex parameter to ensure compatibility
              } 
            },
          },
        });
        console.log("Transaction cache reset successful with doge_resetState!");
        txCacheResetSuccess = true;
      } catch (resetErr) {
        console.log("Transaction cache reset with prefixed method failed:", resetErr);
        
        // Try without prefix as fallback
        try {
          console.log("Strategy 2B: Attempting to reset transaction cache without prefix...");
          await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "resetState", 
                params: { 
                  type: "transactions",
                  addressIndex: 0
                } 
              },
            },
          });
          console.log("Transaction cache reset successful with resetState!");
          txCacheResetSuccess = true;
        } catch (noPrefixErr) {
          console.log("Transaction cache reset without prefix also failed:", noPrefixErr);
        }
      }
      
      // Strategy 2C: Try additional state reset types if transaction-specific reset failed
      if (!txCacheResetSuccess) {
        try {
          console.log("Strategy 2C: Attempting to reset UTXO state...");
          await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_resetState", 
                params: { 
                  type: "utxos",
                  addressIndex: 0
                } 
              },
            },
          });
          console.log("UTXO state reset successful!");
          txCacheResetSuccess = true;
        } catch (utxoResetErr) {
          // Try without prefix
          try {
            await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "resetState", 
                  params: { 
                    type: "utxos",
                    addressIndex: 0
                  } 
                },
              },
            });
            console.log("UTXO state reset successful without prefix!");
            txCacheResetSuccess = true;
          } catch (noPrefixUtxoErr) {
            console.log("All transaction/UTXO state reset attempts failed, trying next strategy");
          }
        }
      }

      // Strategy 3: Force UTXO rebuild by requesting balance (often triggers rebuild)
      let balanceRequestSuccess = false;
      
      // Try with doge_ prefix first
      try {
        console.log("Strategy 3A: Triggering UTXO rebuild via doge_getBalance...");
        await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_getBalance", 
              params: { 
                addressIndex: 0,
                forceRefresh: true
              } 
            },
          },
        });
        console.log("Balance request with doge_getBalance successful!");
        balanceRequestSuccess = true;
      } catch (balanceErr) {
        console.log("Balance request with doge_getBalance failed:", balanceErr);
        
        // Try without prefix as fallback
        try {
          console.log("Strategy 3B: Triggering UTXO rebuild via getBalance...");
          await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "getBalance", 
                params: { 
                  addressIndex: 0,
                  forceRefresh: true
                } 
              },
            },
          });
          console.log("Balance request with getBalance successful!");
          balanceRequestSuccess = true;
        } catch (noPrefixErr) {
          console.log("Balance request without prefix also failed:", noPrefixErr);
        }
      }
      
      // Strategy 3C: If direct balance approach failed, try with alternative approaches
      if (!balanceRequestSuccess) {
        try {
          console.log("Strategy 3C: Attempting getAddress to trigger internal UTXO refresh...");
          await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_getAddress", 
                params: { addressIndex: 0 } 
              },
            },
          });
          console.log("Address retrieval successful - may have triggered UTXO refresh");
        } catch (addressErr) {
          // Try without prefix as final fallback
          try {
            await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "getAddress", 
                  params: { addressIndex: 0 } 
                },
              },
            });
            console.log("Address retrieval without prefix successful");
          } catch (noPrefixAddressErr) {
            console.log("All balance-related repair attempts failed, continuing to next strategy");
          }
        }
      }

      // Strategy 4: Try alternative method for recovering specifically from null/undefined unspents
      let unspentsRepairSuccess = false;
      if (snapState && (!snapState.unspents || snapState.unspents.length === 0)) {
        // Try with doge_ prefix first
        try {
          console.log("Strategy 4A: Attempting unspents recovery with doge_repairUnspents...");
          await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_repairUnspents", 
                params: { 
                  addressIndex: 0
                } 
              },
            },
          });
          console.log("Unspents repair request with doge_repairUnspents successful!");
          unspentsRepairSuccess = true;
        } catch (repairErr) {
          console.log("Unspents repair with doge_repairUnspents failed:", repairErr);
          
          // Try without prefix as fallback
          try {
            console.log("Strategy 4B: Attempting unspents recovery without prefix...");
            await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "repairUnspents", 
                  params: { 
                    addressIndex: 0
                  } 
                },
              },
            });
            console.log("Unspents repair request without prefix successful!");
            unspentsRepairSuccess = true;
          } catch (noPrefixErr) {
            console.log("Unspents repair without prefix also failed:", noPrefixErr);
          }
        }
        
        // Strategy 4C: Try rebuilding unspents from scratch with alternative methods
        if (!unspentsRepairSuccess) {
          try {
            console.log("Strategy 4C: Attempting to rebuild unspents from scratch...");
            await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_rebuildUnspents", 
                  params: { 
                    addressIndex: 0,
                    force: true
                  } 
                },
              },
            });
            console.log("Unspents rebuild request successful!");
            unspentsRepairSuccess = true;
          } catch (rebuildErr) {
            // Try without prefix
            try {
              await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: { 
                    method: "rebuildUnspents", 
                    params: { 
                      addressIndex: 0,
                      force: true
                    } 
                  },
                },
              });
              console.log("Unspents rebuild without prefix successful!");
              unspentsRepairSuccess = true;
            } catch (noPrefixRebuildErr) {
              console.log("All unspents repair/rebuild methods failed");
            }
          }
        }
      }

      // Reset our own caches to force fresh data fetches
      this.resetCache(true);
      console.log("Local cache reset, keeping address data");

      // Success - let the UI know we've attempted repair with detailed status
      window.dispatchEvent(
        new CustomEvent("snap_repair_attempted", {
          detail: { 
            timestamp: Date.now(),
            utxoRefreshSuccess,
            txCacheResetSuccess,
            balanceRequestSuccess,
            unspentsRepairSuccess,
            hasStateData: !!snapState,
            repairStrategiesAttempted: {
              utxoRefresh: true,
              txCacheReset: true,
              balanceRequest: true,
              unspentsRepair: snapState && (!snapState.unspents || snapState.unspents.length === 0)
            }
          },
        })
      );

      console.log("✅ Snap repair process completed. Check for data availability.");
      return true;
    } catch (error) {
      console.error("Failed to repair snap state:", error);
      
      // Even if the full repair process failed, we should still reset our local cache
      try {
        this.resetCache(true);
        console.log("Local cache reset despite repair failure");
      } catch (cacheError) {
        console.error("Failed to reset cache after repair failure:", cacheError);
      }
      
      return false;
    }
  }
  
  /**
   * Set the cached address directly
   * This bypasses normal service methods and is used for direct updates
   * @param address The Dogecoin address to cache
   */
  setCachedAddress(address: string): void {
    if (!address || !address.startsWith('D')) {
      console.warn('Invalid Dogecoin address format:', address);
      return;
    }
    this.cache.address = { value: address, timestamp: Date.now() };
    localStorage.setItem('doge_cached_address', address);
    console.log(`Explicitly set cached address: ${address.substring(0, 8)}...`);
  }
  
  /**
   * Set the cached balance directly
   * This bypasses normal service methods and is used for direct updates
   * @param balance The Dogecoin balance to cache
   */
  setCachedBalance(balance: string): void {
    this.cache.balance = { value: balance, timestamp: Date.now() };
    localStorage.setItem('doge_cached_balance', balance);
    console.log(`Explicitly set cached balance: ${balance} DOGE`);
  }
  
  /**
   * Get the cached address
   * @returns The cached Dogecoin address, or undefined if not in cache
   */
  getCachedAddress(): string | undefined {
    const now = Date.now();
    
    // Always check localStorage first for most up-to-date values
    const localStorageAddress = localStorage.getItem('doge_cached_address');
    if (localStorageAddress) {
      if (!this.cache.address || this.cache.address.value !== localStorageAddress) {
        this.cache.address = { value: localStorageAddress, timestamp: now };
      }
      return localStorageAddress;
    }
    
    if (this.cache.address && now - this.cache.address.timestamp < this.CACHE_TTL) {
      return this.cache.address.value;
    }
    
    return undefined;
  }
  
  /**
   * Get the cached balance
   * @returns The cached Dogecoin balance, or undefined if not in cache
   */
  getCachedBalance(): number | undefined {
    const now = Date.now();
    
    // Always check localStorage first for most up-to-date values
    const localStorageBalance = localStorage.getItem('doge_cached_balance');
    if (localStorageBalance) {
      const numericBalance = parseFloat(localStorageBalance);
      if (!isNaN(numericBalance)) {
        if (!this.cache.balance || this.cache.balance.value !== localStorageBalance) {
          this.cache.balance = { value: localStorageBalance, timestamp: now };
        }
        return numericBalance;
      }
    }
    
    if (this.cache.balance && now - this.cache.balance.timestamp < this.CACHE_TTL) {
      return parseFloat(this.cache.balance.value);
    }
    
    return undefined;
  }
  
  /**
   * Get cached DRC-20 tokens
   * @returns The cached DRC-20 tokens, or undefined if not in cache
   */
  getCachedDrc20Tokens(): any[] | undefined {
    const now = Date.now();
    
    if (this.cache.drc20Tokens && now - this.cache.drc20Tokens.timestamp < this.CACHE_TTL) {
      return this.cache.drc20Tokens.value;
    }
    
    return undefined;
  }
  
  /**
   * Get cached Dune balances
   * @returns The cached Dune balances, or undefined if not in cache
   */
  getCachedDuneBalances(): any | undefined {
    const now = Date.now();
    
    if (this.cache.duneBalances && now - this.cache.duneBalances.timestamp < this.CACHE_TTL) {
      return this.cache.duneBalances.value;
    }
    
    return undefined;
  }
  
  /**
   * Get cached transactions
   * @returns The cached transactions, or undefined if not in cache
   */
  getCachedTransactions(): any[] | undefined {
    const now = Date.now();
    
    if (this.cache.transactions && now - this.cache.transactions.timestamp < this.CACHE_TTL) {
      return this.cache.transactions.value;
    }
    
    return undefined;
  }

  static getInstance(): SnapService {
    if (!SnapService.instance) {
      SnapService.instance = new SnapService();
    }
    return SnapService.instance;
  }

  async connectSnap(): Promise<void> {
    console.log("Connecting to DoggyFi Snap with proper method names");
    const storedConnection =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (this.connected && storedConnection) {
      console.log("Already connected to MetaMask");
      return;
    }

    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");

    try {
      console.log("Requesting MetaMask account access...");
      const addressCache = this.cache.address;
      this.cache = { address: addressCache };

      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });
      if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
        throw new Error(
          "MetaMask access denied - please approve the connection request",
        );
      }

      console.log(`MetaMask connected with account: ${accounts[0]}`);
      console.log("Installing Dogecoin snap...");
      await ethereum.request({
        method: "wallet_requestSnaps",
        params: { [SNAP_ID]: {} },
      });

      // Clear any reconnection cooldown period to allow immediate data fetching
      clearReconnectCooldown();
      
      this.connected = true;
      localStorage.setItem("doge_metamask_connected", "true");

      window.addEventListener("metamaskDisconnected", () => {
        console.log("MetaMask disconnected event received");
        this.connected = false;
        localStorage.setItem("doge_metamask_connected", "false");
        this.cache = { address: this.cache.address };
      });

      this.setupConnectionKeepAlive();
      window.dispatchEvent(new CustomEvent("metamaskConnected"));
      console.log("Dogecoin snap connected successfully!");
      await this.getAddress(0).catch((err) =>
        console.warn("Initial address fetch failed:", err),
      );
    } catch (error) {
      console.error("Failed to connect snap:", error);
      this.connected = false;
      if (error instanceof Error) {
        if (error.message.includes("User rejected the request")) {
          throw new Error(
            "Connection cancelled - please approve MetaMask access to continue",
          );
        } else if (error.message.includes("snap not found")) {
          throw new Error(
            "Dogecoin snap not found - please ensure you have the latest version of MetaMask",
          );
        } else if (error.message.includes("Already processing")) {
          throw new Error(
            "MetaMask is busy - please check your MetaMask extension and complete any pending requests",
          );
        } else {
          throw new Error(`Failed to connect DoggyFi snap: ${error.message}`);
        }
      } else {
        throw new Error(
          "Failed to connect DoggyFi snap. Please make sure MetaMask is installed and try again.",
        );
      }
    }
  }

  private setupConnectionKeepAlive(): void {
    if (this._keepAliveInterval) clearInterval(this._keepAliveInterval);
    this._keepAliveInterval = setInterval(async () => {
      if (!this.connected) return;
      try {
        const { ethereum } = window;
        if (!ethereum) return;
        const snaps: any = await ethereum.request({
          method: "wallet_getSnaps",
        });
        if (!snaps || !(SNAP_ID in snaps)) {
          console.log("Snap no longer installed, marking as disconnected");
          this.connected = false;
          if (this._keepAliveInterval) clearInterval(this._keepAliveInterval);
        }
      } catch (error) {
        console.warn("Connection keep-alive ping failed:", error);
        
        // Check if this is a serious connection issue that needs immediate handling
        if (error && (
          String(error).includes("no RPC handler") || 
          String(error).includes("failed to respond to the request in time")
        )) {
          console.warn("Detected serious connection issue during keep-alive, triggering reconnection");
          this.markForReconnection();
        }
      }
    }, 50000);
  }
  
  /**
   * Force a complete reconnection of the snap
   * This is more aggressive than repairSnapState and will completely reinitialize the connection
   * @returns True if reconnection was successful, false otherwise
   */
  async forceReconnectSnap(): Promise<boolean> {
    console.log("🔄 Force reconnecting MetaMask snap due to persistent connection issues");
    
    try {
      // First try to disconnect cleanly
      await this.disconnectSnap().catch(err => console.warn("Error during disconnect phase:", err));
      
      // Brief pause to allow the snap state to reset
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Clear all local storage connection flags to ensure clean slate
      localStorage.removeItem("doge_metamask_connected");
      localStorage.removeItem("doge_connection_state");
      localStorage.removeItem("doge_mm_disconnection_timestamp");
      localStorage.removeItem("doge_reconnection_cooldown");
      
      // Reset internal state
      this.connected = false;
      this.resetCache(true); // Keep address to avoid data loss
      
      // Clear any active operation tracking flags
      this.activeRequests = {};
      this.lastRequestTimes = {};
      
      // Dispatch a disconnection event for the UI to handle
      window.dispatchEvent(new CustomEvent("metamaskDisconnected"));
      window.dispatchEvent(new CustomEvent("metamask_connection_updated", { 
        detail: { connected: false, forceReconnecting: true } 
      }));
      
      // Notify the UI that a forced reconnection is happening
      window.dispatchEvent(new CustomEvent("snap_force_reconnecting"));
      
      // Brief pause to ensure UI has time to process disconnection events
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Try to reconnect
      await this.connectSnap();
      
      // Test if connection is working by requesting the address
      const address = await this.getAddress(0);
      
      if (address && address.startsWith('D')) {
        console.log("✅ Force reconnection successful, address retrieved:", address.substring(0, 10) + "...");
        
        // Notify the UI that reconnection was successful
        window.dispatchEvent(new CustomEvent("snap_force_reconnected", {
          detail: { successful: true, address }
        }));
        
        return true;
      } else {
        throw new Error("Failed to get valid address after reconnection");
      }
    } catch (error) {
      console.error("❌ Force reconnection failed:", error);
      
      // Notify the UI that reconnection failed
      window.dispatchEvent(new CustomEvent("snap_force_reconnected", {
        detail: { successful: false, error: String(error) }
      }));
      
      return false;
    }
  }
  
  /**
   * Mark the connection for reconnection after detecting serious issues
   * This will trigger a UI notification asking the user to reconnect
   */
  markForReconnection(): void {
    if (localStorage.getItem("doge_marked_for_reconnection") === "true") {
      // Already marked, don't notify again
      return;
    }
    
    localStorage.setItem("doge_marked_for_reconnection", "true");
    
    // Notify the UI that the connection needs to be reestablished
    window.dispatchEvent(new CustomEvent("snap_needs_reconnection", {
      detail: { 
        reason: "Persistent connection issues detected. The connection to MetaMask needs to be reestablished.",
        timestamp: Date.now()
      }
    }));
  }

  async disconnectSnap(): Promise<void> {
    if (!this.connected) {
      console.log("Already disconnected from MetaMask");
      return;
    }

    markDisconnection();
    if (this._keepAliveInterval) {
      clearInterval(this._keepAliveInterval);
      this._keepAliveInterval = null;
    }

    if (this.cache.address) {
      this.cache.disconnectedAddress = {
        value: this.cache.address.value,
        timestamp: Date.now(),
      };
      localStorage.setItem("doge_cached_address", this.cache.address.value);
      localStorage.setItem("doge_using_cached_address", "true");
      console.log(
        `Storing disconnected address for future reconnection: ${this.cache.address.value.substring(0, 10)}...`,
      );
    }
    const cachedAddress =
      this.cache.address?.value || localStorage.getItem("doge_cached_address");

    try {
      const { ethereum } = window;
      if (ethereum) {
        const snaps: any = await ethereum.request({
          method: "wallet_getSnaps",
        });
        if (snaps && SNAP_ID in snaps) {
          try {
            await ethereum.request({
              method: "wallet_requestSnaps",
              params: { [SNAP_ID]: null },
            });
            console.log("Snap successfully disconnected");
          } catch (snapDisconnectError) {
            console.warn(
              "Error using wallet_requestSnaps to disconnect:",
              snapDisconnectError,
            );
            try {
              await ethereum.request({
                method: "wallet_invokeSnap",
                params: { snapId: SNAP_ID, request: { method: "doge_disconnect", params: {} } },
              });
              console.log("Used snap's disconnect method");
            } catch (alternateError) {
              console.warn(
                "Error invoking snap disconnect method:",
                alternateError,
              );
            }
          }
        } else {
          console.log("Snap not found, already removed");
        }
        try {
          await ethereum.request({
            method: "wallet_revokePermissions",
            params: [{ eth_accounts: {} }],
          });
          console.log("Permissions revoked successfully");
        } catch (permError) {
          console.warn("Error revoking permissions:", permError);
        }
      }
    } catch (error) {
      console.warn("Error during disconnection process:", error);
    }

    this.connected = false;
    localStorage.removeItem("doge_metamask_connected");
    localStorage.setItem("doge_connection_state", "disconnected");

    const disconnectedAt = Date.now();
    if (cachedAddress) {
      localStorage.setItem("doge_disconnected_address", cachedAddress);
      localStorage.setItem("doge_disconnected_at", disconnectedAt.toString());
    }
    localStorage.removeItem("doge_cached_address");
    localStorage.removeItem("doge_using_cached_address");

    this.resetCache(false);
    if (cachedAddress) {
      this.cache.disconnectedAddress = {
        value: cachedAddress,
        timestamp: disconnectedAt,
      };
    }

    console.log("Disconnected from MetaMask Snap");
    window.dispatchEvent(new CustomEvent("metamaskDisconnected"));
    window.dispatchEvent(
      new CustomEvent("metamask_connection_updated", {
        detail: { connected: false },
      }),
    );
  }

  async importWallet(seedPhrase: string): Promise<void> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: { method: "doge_importWallet", params: { seedPhrase } },
        },
      });
    } catch (error) {
      console.error("Failed to import wallet:", error);
      throw new Error(
        "Failed to import Dogecoin wallet. Please check your seed phrase and try again.",
      );
    }
  }

  async getState(): Promise<any | undefined> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");

    try {
      const snaps: any = await ethereum.request({ method: "wallet_getSnaps" });
      if (!snaps || !(SNAP_ID in snaps)) return undefined;
      const state = await ethereum.request({
        method: "wallet_invokeSnap",
        params: { 
          snapId: SNAP_ID, 
          request: { 
            method: "doge_getState",
            params: {} // Empty object as params - important for API compatibility
          } 
        },
      });
      return state;
    } catch (error) {
      console.warn("Error getting snap state:", error);
      return undefined;
    }
  }

  async getAddress(addressIndex: number = 0): Promise<string> {
    const localStorageAddress = localStorage.getItem("doge_cached_address");
    if (localStorageAddress) {
      if (
        !this.cache.address ||
        this.cache.address.value !== localStorageAddress
      ) {
        this.cache.address = {
          value: localStorageAddress,
          timestamp: Date.now(),
        };
      }
      console.log(
        `Using cached address: ${localStorageAddress.substring(0, 8)}...`,
      );
      return localStorageAddress;
    }

    if (this.cache.address) {
      const now = Date.now();
      if (now - this.cache.address.timestamp < this.CACHE_TTL) {
        console.log(
          `Using cached address: ${this.cache.address.value.substring(0, 8)}...`,
        );
        return this.cache.address.value;
      }
    }

    const isExplicitlyConnected =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (!isExplicitlyConnected && !this.connected) {
      if (this.cache.address) {
        console.log(
          `Not connected, using cached address: ${this.cache.address.value.substring(0, 8)}...`,
        );
        return this.cache.address.value;
      }
      throw new Error("Not connected to MetaMask");
    }

    const requestKey = `getAddress-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.address) {
        console.log(`Throttled address request - using cached data`);
        return this.cache.address.value;
      }
      throw new Error("Request throttled");
    }

    const { ethereum } = window;
    if (!ethereum) {
      this.markRequestComplete(requestKey);
      throw new Error("MetaMask is not installed");
    }

    let retries = 3;
    let lastError: Error | null = null;

    try {
      while (retries > 0) {
        try {
          console.log(`Requesting address (attempts remaining: ${retries})`);
          
          // Try with doge_ prefix first, then fallback without prefix if needed
          let address;
          try {
            // Try with doge_ prefix first
            address = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { method: "doge_getAddress", params: { addressIndex } },
              },
            });
          } catch (addressPrefixError) {
            console.log("Error with doge_getAddress, trying fallback method:", addressPrefixError);
            // If method not found or timeout, try without prefix
            if (addressPrefixError && 
                (String(addressPrefixError).includes("Method not found") || 
                String(addressPrefixError).includes("failed to respond"))) {
              console.log("Attempting fallback to getAddress without doge_ prefix");
              address = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: { method: "getAddress", params: { addressIndex } },
                },
              });
            } else {
              throw addressPrefixError; // Re-throw if it's not a method not found error
            }
          }

          if (typeof address === "string" && address.startsWith("D")) {
            console.log(
              `Address retrieved successfully: ${address.substring(0, 8)}...`,
            );
            this.cache.address = { value: address, timestamp: Date.now() };
            localStorage.setItem("doge_cached_address", address);
            localStorage.setItem("doge_metamask_connected", "true");
            this.connected = true;
            this.markRequestComplete(requestKey);
            return address;
          }

          console.warn(`Invalid address format received: ${address}`);
          throw new Error("Invalid address format received from wallet");
        } catch (error) {
          console.error(
            `Failed to get address (attempt ${4 - retries})`,
            error,
          );
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          if (retries > 0)
            await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      if (this.cache.address) {
        console.warn("Using stale cached address after failed refresh");
        return this.cache.address.value;
      }
      throw (
        lastError ||
        new Error("Failed to get Dogecoin address after multiple attempts")
      );
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  /**
   * Fetch DRC-20 tokens for the current wallet
   * @param addressIndex The address index to use
   * @returns Promise resolving to an array of DRC-20 tokens
   */
  async getDrc20Tokens(addressIndex: number = 0): Promise<any[]> {
    // Use cached tokens if available and not expired
    if (this.cache.drc20Tokens) {
      const now = Date.now();
      if (now - this.cache.drc20Tokens.timestamp < this.CACHE_TTL) {
        return this.cache.drc20Tokens.value;
      }
    }
    
    const requestKey = `getDrc20Tokens-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.drc20Tokens) {
        return this.cache.drc20Tokens.value;
      }
      throw new Error("Request throttled");
    }
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      console.log('Fetching DRC-20 tokens...');
      
      let tokens;
      try {
        // Try with doge_ prefix first
        tokens = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { method: "doge_getDrc20Tokens", params: { addressIndex } },
          },
        });
      } catch (drcPrefixError) {
        console.log("Error with doge_getDrc20Tokens, trying fallback method:", drcPrefixError);
        // If method not found or timeout, try without prefix
        if (drcPrefixError && 
            (String(drcPrefixError).includes("Method not found") || 
            String(drcPrefixError).includes("failed to respond"))) {
          console.log("Attempting fallback to getDrc20Tokens without doge_ prefix");
          tokens = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "getDrc20Tokens", params: { addressIndex } },
            },
          });
        } else {
          throw drcPrefixError; // Re-throw if it's not a method not found error
        }
      }
      
      // Handle undefined, null, or error responses
      if (tokens === undefined || tokens === null) {
        console.log('No DRC-20 tokens found or empty response received');
        this.cache.drc20Tokens = { value: [], timestamp: Date.now() };
        return [];
      }
      
      // Handle error object responses
      if (typeof tokens === 'object' && tokens.code && tokens.message) {
        console.warn(`Error in DRC-20 response: ${tokens.message}`);
        
        // For Method not found errors, create an empty cache to prevent repeated calls
        if (tokens.message.includes('Method not found')) {
          this.cache.drc20Tokens = { value: [], timestamp: Date.now() };
          return [];
        }
        
        throw new Error(`Error in DRC-20 response: ${tokens.message}`);
      }
      
      // Handle specific errors related to null/undefined data in the response
      if (tokens instanceof Error || 
          (typeof tokens === 'object' && tokens.toString().includes('Cannot read properties'))) {
        console.warn('Invalid DRC-20 data format from wallet');
        this.cache.drc20Tokens = { value: [], timestamp: Date.now() };
        return [];
      }
      
      // Cache the result (ensuring it's always an array)
      const validTokens = Array.isArray(tokens) ? tokens : [];
      this.cache.drc20Tokens = { value: validTokens, timestamp: Date.now() };
      
      // Log success or empty result
      if (validTokens.length > 0) {
        console.log(`DRC-20 tokens retrieved: ${validTokens.length} tokens`);
      } else {
        console.log('No DRC-20 tokens found in wallet');
      }
      
      return validTokens;
    } catch (error) {
      console.error('Error fetching DRC-20 tokens:', error);
      
      // If method not found or UTXO-related error, try recovery methods
      if (error instanceof Error && 
          (error.message.includes('Method not found') || 
           error.message.includes('reduce') || 
           error.message.includes('not iterable') || 
           error.message.includes('unspents') ||
           error.message.includes('Cannot read') ||
           error.message.includes('undefined') ||
           error.message.includes('null'))) {
        
        console.warn("Detected UTXO error or method not found in DRC-20 token handling - attempting recovery");
        
        // Try to repair snap state
        try {
          console.log("Attempting to repair snap state for DRC-20 tokens...");
          const repaired = await this.repairSnapState();
          
          if (repaired) {
            console.log("Snap state repaired, retrying DRC-20 token fetch...");
            // Try one more time after repair
            try {
              const { ethereum } = window;
              if (!ethereum) throw new Error("MetaMask not available");
              
              const repairedTokens = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: { method: "doge_getDrc20Tokens", params: { addressIndex } },
                },
              });
              
              if (repairedTokens) {
                console.log('Successfully retrieved DRC-20 tokens after repair');
                const validTokens = Array.isArray(repairedTokens) ? repairedTokens : [];
                this.cache.drc20Tokens = { value: validTokens, timestamp: Date.now() };
                return validTokens;
              }
            } catch (retryError) {
              console.warn('DRC-20 token fetch failed even after repair:', retryError);
            }
          }
        } catch (repairError) {
          console.warn('Failed to repair snap state:', repairError);
        }
        
        // Try alternative method if primary one failed
        try {
          console.log("Attempting alternative method for DRC-20 tokens...");
          const { ethereum } = window;
          if (!ethereum) throw new Error("MetaMask not available");
          
          const alternativeTokens = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "doge_getDrc20Balance", params: { addressIndex } },
            },
          });
          
          if (alternativeTokens && alternativeTokens.tokens) {
            console.log('Successfully retrieved DRC-20 tokens using alternative method');
            const validTokens = Array.isArray(alternativeTokens.tokens) ? alternativeTokens.tokens : [];
            this.cache.drc20Tokens = { value: validTokens, timestamp: Date.now() };
            return validTokens;
          }
        } catch (altError) {
          console.warn('Alternative DRC-20 method also failed:', altError);
        }
        
        // All recovery attempts failed
        console.warn("All recovery attempts failed - returning empty DRC-20 list");
        this.cache.drc20Tokens = { 
          value: [], 
          timestamp: Date.now() - this.CACHE_TTL + 60000 // Cache for just 1 minute
        };
        return [];
      }
      
      throw error;
    } finally {
      this.markRequestComplete(requestKey);
    }
  }
  
  /**
   * Fetch DRC-20 token information for a specific ticker
   * @param ticker The token ticker to get info for, or an object with ticker property
   * @returns Promise resolving to token info object
   */
  /**
   * Get information about a specific DRC-20 token (Wrapper for compatibility)
   * This is the compatibility wrapper that supports both string and object parameters
   * @param tickerOrParams The ticker or object with ticker property
   * @returns Promise with the token info
   */
  async getDrc20Info(tickerOrParams: string | { ticker: string }): Promise<any> {
    // Extract ticker from either string or object parameter
    const ticker = typeof tickerOrParams === 'string' 
      ? tickerOrParams 
      : tickerOrParams.ticker;
    
    // Call the implementation with object format
    return this.getDrc20TokenInfo({ ticker });
  }
  
  /**
   * Implementation of getDrc20Info with enhanced caching 
   * @param params Object with ticker parameter
   * @returns Promise with the token info
   */
  private async getDrc20TokenInfo(params: { ticker: string }): Promise<any> {
    console.log(`Getting token info for ${params.ticker} via private implementation`);
    
    // Cache handling for DRC-20 token info
    const cacheKey = `drc20_info_${params.ticker}`;
    const cacheTTL = this.CACHE_TTL * 4; // Longer cache for token info (20 minutes)
    
    // Check for cache
    const cachedData = localStorage.getItem(`doge_cached_${cacheKey}`);
    if (cachedData) {
      try {
        const parsed = JSON.parse(cachedData);
        const now = Date.now();
        if (parsed && parsed.timestamp && (now - parsed.timestamp < cacheTTL)) {
          console.log(`Using cached info for token ${params.ticker}`);
          return parsed.data;
        }
      } catch (e) {
        console.warn(`Error parsing cached info for token ${params.ticker}:`, e);
      }
    }
    
    // Handle throttling
    const requestKey = `getDrc20Info-${params.ticker}`;
    if (this.shouldThrottle(requestKey)) {
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log(`Using cached info for token ${params.ticker} (throttled request)`);
          return parsed.data;
        } catch (e) {
          // Cache parsing failed
        }
      }
      // Return basic info if throttled and no cache
      return { ticker: params.ticker, error: 'Throttled request' };
    }
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      console.log(`Fetching info for token ${params.ticker}...`);
      
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_getDrc20Info",
            params: { ticker: params.ticker }
          }
        }
      });
      
      // Cache the result
      localStorage.setItem(`doge_cached_${cacheKey}`, JSON.stringify({
        timestamp: Date.now(),
        data: result
      }));
      
      console.log(`Info retrieved for token ${params.ticker}`);
      return result;
    } catch (error) {
      console.error(`Failed to fetch info for token ${params.ticker}:`, error);
      
      // Return cached data as fallback
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log(`Using cached info for token ${params.ticker} after fetch error`);
          return parsed.data;
        } catch (e) {
          // Cache parsing failed
        }
      }
      
      // Return basic error info if no cache
      return { ticker: params.ticker, error: 'Failed to fetch token info' };
    } finally {
      this.markRequestComplete(requestKey);
    }
  }
  
  /**
   * Fetch Dune balances for the current wallet
   * This method is deprecated, use getDuneBalancesForAccount instead
   * @param addressIndex The address index to use
   * @returns Promise resolving to Dune balances object
   */
  private async getDuneBalancesInternal(addressIndex: number = 0): Promise<any> {
    // Use cached dunes if available and not expired
    if (this.cache.duneBalances) {
      const now = Date.now();
      if (now - this.cache.duneBalances.timestamp < this.CACHE_TTL) {
        return this.cache.duneBalances.value;
      }
    }
    
    const requestKey = `getDuneBalances-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.duneBalances) {
        return this.cache.duneBalances.value;
      }
      throw new Error("Request throttled");
    }
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      console.log('Requesting Dunes data...');
      const duneBalances = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: { method: "doge_getDuneBalancesForAccount", params: { addressIndex } },
        },
      });
      
      // Cache the result
      const formattedResult = duneBalances || { dunes: [] };
      this.cache.duneBalances = { value: formattedResult, timestamp: Date.now() };
      
      // Log success or empty result
      if (duneBalances && duneBalances.dunes && duneBalances.dunes.length > 0) {
        console.log(`Dunes retrieved: ${duneBalances.dunes.length} dunes`);
      } else {
        console.log('No Dunes found in wallet');
      }
      
      return formattedResult;
    } catch (error) {
      console.error('Error fetching Dunes:', error);
      
      // If method not found or UTXO-related error, try alternative methods
      if (error instanceof Error && 
          (error.message.includes('Method not found') || 
           error.message.includes('reduce') || 
           error.message.includes('not iterable') || 
           error.message.includes('unspents') || 
           error.message.includes('Cannot read') ||
           error.message.includes('undefined') ||
           error.message.includes('null'))) {
        
        console.warn("Detected UTXO-related or method not found error - attempting recovery");
        
        // Try alternative method name if available
        try {
          console.log("Attempting alternative method for Dunes...");
          const { ethereum } = window;
          if (!ethereum) throw new Error("MetaMask not available");
          
          const alternativeDunes = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "doge_getDuneBalances", params: { addressIndex } },
            },
          });
          
          if (alternativeDunes) {
            console.log('Successfully retrieved Dunes using alternative method');
            const formattedResult = alternativeDunes || { dunes: [] };
            this.cache.duneBalances = { value: formattedResult, timestamp: Date.now() };
            return formattedResult;
          }
        } catch (altError) {
          console.warn('Alternative Dunes method also failed:', altError);
        }
        
        // Try to repair snap state before returning empty result
        try {
          console.log("Attempting to repair snap state...");
          const repaired = await this.repairSnapState();
          if (repaired) {
            console.log("Snap state repaired, retrying Dunes fetch...");
            // Try one more time after repair
            try {
              const { ethereum } = window;
              if (!ethereum) throw new Error("MetaMask not available");
              
              const repairedDunes = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: { method: "doge_getDuneBalancesForAccount", params: { addressIndex } },
                },
              });
              
              if (repairedDunes) {
                console.log('Successfully retrieved Dunes after repair');
                const formattedResult = repairedDunes || { dunes: [] };
                this.cache.duneBalances = { value: formattedResult, timestamp: Date.now() };
                return formattedResult;
              }
            } catch (retryError) {
              console.warn('Dunes fetch failed even after repair:', retryError);
            }
          }
        } catch (repairError) {
          console.warn('Failed to repair snap state:', repairError);
        }
        
        // All recovery attempts failed, create empty cache to prevent repeated failed calls
        console.warn("All recovery attempts failed - returning empty Dunes list");
        const emptyResult = { dunes: [] };
        this.cache.duneBalances = { value: emptyResult, timestamp: Date.now() - this.CACHE_TTL + 60000 }; // Cache for 1 minute only
        return emptyResult;
      }
      
      if (this.cache.duneBalances) {
        console.warn('Using previously cached Dunes data after error');
        return this.cache.duneBalances.value;
      }
      
      throw error;
    } finally {
      this.markRequestComplete(requestKey);
    }
  }
  
  /**
   * Fetch metadata for a specific Dune
   * @param duneIdOrParams The ID of the Dune to get metadata for, or an object with duneId property
   * @returns Promise resolving to Dune metadata object
   */
  async getDuneMetadata(duneIdOrParams: string | { duneId: string }): Promise<any> {
    // Extract duneId from either string or object parameter
    const duneId = typeof duneIdOrParams === 'string' 
      ? duneIdOrParams 
      : duneIdOrParams.duneId;
    
    // Check cache first
    if (this.cache.duneMetadata && this.cache.duneMetadata[duneId]) {
      const now = Date.now();
      if (now - this.cache.duneMetadata[duneId].timestamp < this.CACHE_TTL) {
        return this.cache.duneMetadata[duneId].value;
      }
    }
    
    const requestKey = `getDuneMetadata-${duneId}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.duneMetadata && this.cache.duneMetadata[duneId]) {
        return this.cache.duneMetadata[duneId].value;
      }
      throw new Error("Request throttled");
    }
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      console.log(`Fetching metadata for Dune: ${duneId}`);
      const metadata = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: { method: "doge_getDuneMetadata", params: { duneId } },
        },
      });
      
      // Initialize cache object if needed
      if (!this.cache.duneMetadata) {
        this.cache.duneMetadata = {};
      }
      
      // Cache the result
      this.cache.duneMetadata[duneId] = { value: metadata || {}, timestamp: Date.now() };
      
      console.log(`Dune metadata for ${duneId} retrieved`);
      return metadata || {};
    } catch (error) {
      console.error(`Error fetching Dune metadata for ${duneId}:`, error);
      
      // If method not found or UTXO-related error, try recovery methods
      if (error instanceof Error && 
          (error.message.includes('Method not found') || 
           error.message.includes('reduce') || 
           error.message.includes('not iterable') || 
           error.message.includes('unspents') ||
           error.message.includes('Cannot read') ||
           error.message.includes('undefined') ||
           error.message.includes('null'))) {
        
        // Initialize cache if needed
        if (!this.cache.duneMetadata) {
          this.cache.duneMetadata = {};
        }
        
        console.warn(`Detected UTXO-related error for Dune ${duneId} - attempting recovery`);
        
        // Try to repair snap state before returning empty result
        try {
          console.log("Attempting to repair snap state...");
          const repaired = await this.repairSnapState();
          if (repaired) {
            console.log(`Snap state repaired, retrying Dune metadata fetch for ${duneId}...`);
            // Try one more time after repair
            try {
              const { ethereum } = window;
              if (!ethereum) throw new Error("MetaMask not available");
              
              const repairedMetadata = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: { method: "doge_getDuneMetadata", params: { duneId } },
                },
              });
              
              if (repairedMetadata) {
                console.log(`Successfully retrieved Dune metadata for ${duneId} after repair`);
                this.cache.duneMetadata[duneId] = { value: repairedMetadata || {}, timestamp: Date.now() };
                return repairedMetadata;
              }
            } catch (retryError) {
              console.warn(`Dune metadata fetch failed even after repair for ${duneId}:`, retryError);
            }
          }
        } catch (repairError) {
          console.warn('Failed to repair snap state:', repairError);
        }
        
        // Attempt to use an alternative method if available
        try {
          console.log(`Attempting alternative method to fetch metadata for Dune ${duneId}...`);
          const { ethereum } = window;
          if (!ethereum) throw new Error("MetaMask not available");
          
          const alternativeMetadata = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_fetchDuneMetadata", 
                params: { duneId } 
              },
            },
          });
          
          if (alternativeMetadata) {
            console.log(`Successfully retrieved Dune metadata for ${duneId} using alternative method`);
            this.cache.duneMetadata[duneId] = { value: alternativeMetadata || {}, timestamp: Date.now() };
            return alternativeMetadata;
          }
        } catch (altError) {
          console.warn(`Alternative method for Dune metadata fetch also failed for ${duneId}:`, altError);
        }
        
        // All recovery attempts failed
        console.warn(`All recovery attempts failed - returning empty metadata for Dune ${duneId}`);
        
        // Create empty cache to prevent repeated failed calls (short cache time)
        const emptyMetadata = {};
        this.cache.duneMetadata[duneId] = { 
          value: emptyMetadata, 
          timestamp: Date.now() - this.CACHE_TTL + 60000 // Cache for just 1 minute
        };
        return emptyMetadata;
      }
      
      // Check if we have a cached version we can return instead of error
      if (this.cache.duneMetadata && this.cache.duneMetadata[duneId]) {
        console.warn(`Using previously cached metadata for Dune ${duneId} after error`);
        return this.cache.duneMetadata[duneId].value;
      }
      
      throw error;
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  async getBalance(addressIndex: number = 0): Promise<string> {
    console.log("Getting balance with right doge_ prefix method");
    // PERFORMANCE OPTIMIZATION: Use cached balance whenever possible
    // This includes during initial connection where we want to be responsive
    if (this.cache.balance) {
      const now = Date.now();
      if (now - this.cache.balance.timestamp < this.CACHE_TTL) {
        // Quietly use cached balance (reducing console noise)
        return this.cache.balance.value;
      }
    }
    
    // Connection state detection for UI - only log once during startup
    if (
      localStorage.getItem("doge_metamask_connected") === "true" &&
      !this.connected &&
      this.cache.address
    ) {
      this.connected = true;
      window.dispatchEvent(
        new CustomEvent("metamask_connection_updated", {
          detail: { connected: true },
        }),
      );
    }

    // Throttle balance requests to avoid rate limits
    const requestKey = `getBalance-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.balance) {
        // Quietly return cached balance (reducing console noise)
        return this.cache.balance.value;
      }
    }

    // Handle disconnected state gracefully
    const isExplicitlyConnected =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (!isExplicitlyConnected && !this.connected) {
      this.markRequestComplete(requestKey);
      if (this.cache.disconnectedAddress) {
        localStorage.setItem("doge_using_cached_address", "true");
        localStorage.setItem(
          "doge_cached_address",
          this.cache.disconnectedAddress.value,
        );
        return this.cache.balance ? this.cache.balance.value : "0";
      }
      throw new Error("Not connected to MetaMask");
    }

    const { ethereum } = window;
    if (!ethereum) {
      this.markRequestComplete(requestKey);
      throw new Error("MetaMask is not installed");
    }

    // PERFORMANCE OPTIMIZATION: Prioritize cached address to avoid extra requests
    if (!this.cache.address) {
      try {
        // Try to load from localStorage first before making an API call
        const cachedAddress = localStorage.getItem("doge_cached_address");
        if (cachedAddress && cachedAddress.startsWith('D')) {
          this.cache.address = { value: cachedAddress, timestamp: Date.now() };
        } else {
          // Only fetch address if absolutely necessary
          await this.getAddress(addressIndex);
        }
      } catch (err) {
        // Proceed even if we can't get the address - the balance request might work
        console.warn("Could not get address before balance fetch, proceeding anyway");
      }
    }

    // PERFORMANCE OPTIMIZATION: Better retry strategy with exponential backoff
    let retries = 3;
    let lastError: Error | null = null;

    try {
      while (retries > 0) {
        try {
          // Only log balance retrieval on first attempt to reduce noise
          if (retries === 3) {
            console.log(`Requesting wallet balance...`);
          }
          
          // Ensure we're using the correct parameter format
          // Try with doge_ prefix first, then fallback to without prefix if needed
          let balance;
          try {
            balance = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_getBalance", 
                  params: { addressIndex } 
                },
              },
            });
          } catch (prefixError) {
            console.log("Error with doge_getBalance, trying fallback method:", prefixError);
            
            // Check for serious snap execution/connection issues that we should handle specially
            const errorStr = String(prefixError);
            const isSnapExecutionIssue = 
              errorStr.includes("no RPC handler") || 
              errorStr.includes("failed to respond to the request in time") ||
              errorStr.includes("Snap execution service");
            
            if (isSnapExecutionIssue) {
              // This is a critical connection issue - mark this for reconnection
              this.markForReconnection();
              
              // If we have no cached data at all, we should try force reconnection immediately
              const hasCachedData = !!this.cache.balance || !!this.cache.address;
              if (!hasCachedData) {
                console.log("No cached data available, attempting immediate force reconnection");
                try {
                  // Try to force reconnect right away as a last resort
                  const reconnectSuccess = await this.forceReconnectSnap();
                  if (reconnectSuccess) {
                    // If reconnection was successful, try again with the refreshed connection
                    console.log("Force reconnection successful, retrying balance request");
                    balance = await ethereum.request({
                      method: "wallet_invokeSnap",
                      params: {
                        snapId: SNAP_ID,
                        request: { 
                          method: "doge_getBalance", 
                          params: { addressIndex } 
                        },
                      },
                    });
                  } else {
                    throw new Error("Force reconnection failed, unable to retrieve balance");
                  }
                } catch (reconnectError) {
                  console.error("Error during force reconnection attempt:", reconnectError);
                  throw new Error("Failed to reconnect to MetaMask snap: " + String(reconnectError));
                }
              } else {
                // We have cached data, so let's use that and notify user about reconnection need
                throw prefixError; // Let the cached data handle flow
              }
            }
            
            // If method not found or timeout, try without prefix
            else if (prefixError && 
                (String(prefixError).includes("Method not found") || 
                 String(prefixError).includes("failed to respond"))) {
              console.log("Attempting fallback to getBalance without doge_ prefix");
              balance = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: { 
                    method: "getBalance", 
                    params: { addressIndex } 
                  },
                },
              });
            } else {
              throw prefixError; // Re-throw if it's not a method not found error
            }
          }

          // Handle undefined, null, or error responses (common with API changes)
          if (balance === undefined || balance === null) {
            throw new Error("Received empty balance response from MetaMask");
          }
          
          // Handle error object responses
          if (typeof balance === 'object' && balance.code && balance.message) {
            throw new Error(`Error in balance response: ${balance.message}`);
          }
          
          // Handle specific error related to the "reduce" function (UTXO processing issue)
          if (balance instanceof Error || 
             (typeof balance === 'object' && 
              (balance.toString().includes('reduce') || 
               (balance.message && balance.message.includes('reduce'))))) {
            console.warn("Invalid UTXO data format detected - returning zero balance");
            this.cache.balance = { value: "0", timestamp: Date.now() };
            return "0";
          }

          // Safely convert to string, handling any unexpected formats
          const balanceStr = 
            typeof balance === "string" ? balance : String(balance || '0');
          const numBalance = parseFloat(balanceStr);

          if (!isNaN(numBalance)) {
            console.log(`Balance retrieved successfully: ${numBalance} DOGE`);
            this.cache.balance = { value: balanceStr, timestamp: Date.now() };
            
            // Only update UI indicators on first successful balance retrieval
            if (!localStorage.getItem("doge_balance_updated")) {
              if (window.updateWalletIndicator) {
                window.updateWalletIndicator("connected");
                localStorage.setItem("doge_balance_updated", "true");
              }
              
              // Mobile connection success notification (only once)
              if (!this.connected) {
                import("./mobile-wallet-connector")
                  .then(({ notifyMobileConnectionSuccess }) => {
                    const address =
                      this.cache.address?.value ||
                      localStorage.getItem("doge_cached_address") ||
                      undefined;
                    notifyMobileConnectionSuccess(
                      `Connected: ${numBalance} DOGE`,
                      address,
                    );
                  })
                  .catch(() => {/* Silently handle import error */});
              }
            }
            
            // Dispatch balance events
            window.dispatchEvent(
              new CustomEvent("balance_retrieved", {
                detail: {
                  balance: numBalance,
                  address: this.cache.address?.value,
                },
              }),
            );
            window.dispatchEvent(
              new CustomEvent("wallet_ready", {
                detail: {
                  address: this.cache.address?.value,
                  balance: numBalance,
                },
              }),
            );
            
            this.markRequestComplete(requestKey);
            return balanceStr;
          }

          throw new Error("Invalid balance format received from wallet");
        } catch (error) {
          // Only log errors on final attempt to reduce console noise
          if (retries === 1) {
            console.error(`Failed to get balance (attempt ${4 - retries})`, error);
          }
          
          // Extended error handling for all variations of UTXO-related errors
          if (error) {
            const errorString = String(error);
            const errorMessage = typeof error === 'object' && 'message' in error 
              ? String(error.message) 
              : errorString;
            
            // Use our specialized UTXO error detection method
            if (this.isUtxoStateError(error) || 
                (typeof error === 'object' && 'code' in error && error.code === -32603)) {
              
              console.warn("Detected UTXO state error - attempting repair process");
              console.log("Full error details:", errorString);
              
              // Try to repair the UTXO state automatically
              try {
                const repairSuccess = await this.repairSnapState();
                if (repairSuccess) {
                  console.log("UTXO state repair was successful! Attempting balance retrieval again...");
                  // Try to get balance again after repair
                  try {
                    const repairedBalance = await this.getBalance(addressIndex);
                    if (repairedBalance) {
                      return repairedBalance;
                    }
                  } catch (rebalanceErr) {
                    console.warn("Balance retrieval failed even after UTXO repair:", rebalanceErr);
                  }
                } else {
                  console.log("UTXO state repair was not successful, falling back to direct UTXO calculation");
                }
              } catch (repairErr) {
                console.warn("UTXO state repair process failed:", repairErr);
              }
              
              // If repair failed or we're still having issues, fall back to manual UTXO calculation
              try {
                // Try to get UTXOs with doge_ prefix first, then fallback without prefix
                console.log("Attempting to get UTXOs with proper doge_getUtxos method for balance calculation");
                
                let utxos;
                try {
                  // Try with doge_ prefix first
                  utxos = await ethereum.request({
                    method: "wallet_invokeSnap",
                    params: {
                      snapId: SNAP_ID,
                      request: { 
                        method: "doge_getUtxos", 
                        params: { addressIndex } 
                      },
                    },
                  });
                } catch (utxoPrefixError) {
                  console.log("Error with doge_getUtxos, trying fallback method:", utxoPrefixError);
                  // If method not found or timeout, try without prefix
                  if (utxoPrefixError && 
                      (String(utxoPrefixError).includes("Method not found") || 
                      String(utxoPrefixError).includes("failed to respond"))) {
                    console.log("Attempting fallback to getUtxos without doge_ prefix");
                    utxos = await ethereum.request({
                      method: "wallet_invokeSnap",
                      params: {
                        snapId: SNAP_ID,
                        request: { 
                          method: "getUtxos", 
                          params: { addressIndex } 
                        },
                      },
                    });
                  } else {
                    throw utxoPrefixError; // Re-throw if it's not a method not found error
                  }
                }
                
                if (utxos && Array.isArray(utxos) && utxos.length > 0) {
                  // Calculate balance manually from UTXOs
                  let total = 0;
                  utxos.forEach((utxo: any) => {
                    if (utxo && typeof utxo.value === 'number') {
                      total += utxo.value;
                    }
                  });
                  
                  // Convert from satoshi to DOGE
                  const balanceInDoge = (total / 100000000).toString();
                  console.log(`Manual balance calculation successful: ${balanceInDoge} DOGE`);
                  
                  // Update cache and dispatch events
                  this.cache.balance = { value: balanceInDoge, timestamp: Date.now() };
                  window.dispatchEvent(
                    new CustomEvent("balance_retrieved", {
                      detail: {
                        balance: parseFloat(balanceInDoge),
                        address: this.cache.address?.value,
                      },
                    }),
                  );
                  
                  this.markRequestComplete(requestKey);
                  return balanceInDoge;
                } else {
                  console.log("No UTXOs found, falling back to zero balance");
                }
              } catch (utxoError) {
                console.warn("Manual UTXO calculation failed:", utxoError);
              }
              
              // If fallback method fails, return zero
              console.log("Falling back to zero balance after UTXO fallback failed");
              
              // Update cache and mark complete
              this.cache.balance = { value: "0", timestamp: Date.now() };
              this.markRequestComplete(requestKey);
              
              // Dispatch events to update UI with zero balance
              window.dispatchEvent(
                new CustomEvent("balance_retrieved", {
                  detail: {
                    balance: 0,
                    address: this.cache.address?.value,
                  },
                }),
              );
              
              // Always return zero for any UTXO-related errors after all fallbacks fail
              return "0";
            }
          }
          
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          if (retries > 0) {
            // PERFORMANCE OPTIMIZATION: True exponential backoff with longer delays
            const backoffDelay = 1000 * Math.pow(2, 3 - retries);
            await new Promise((resolve) => setTimeout(resolve, backoffDelay));
          }
        }
      }

      // PERFORMANCE OPTIMIZATION: Always use cached balance if available after failed refresh
      if (this.cache.balance) {
        return this.cache.balance.value;
      }
      
      throw (
        lastError ||
        new Error("Failed to get Dogecoin balance after multiple attempts")
      );
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  async getTransactions(addressIndex: number = 0): Promise<any[]> {
    // Use cached transactions whenever possible (no logging to reduce noise)
    if (this.cache.transactions) {
      const now = Date.now();
      // Use a much longer cache time for transactions - they don't change that often
      // and fetching them is expensive
      if (now - this.cache.transactions.timestamp < this.CACHE_TTL * 3) {
        return this.cache.transactions.value;
      }
    }

    // Handle throttling
    const requestKey = `getTransactions-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.transactions) {
        // Quietly use cached data
        return this.cache.transactions.value;
      }
    }

    // Efficiently handle disconnected state
    const isExplicitlyConnected =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (!isExplicitlyConnected && !this.connected) {
      this.markRequestComplete(requestKey);
      // Use cached data if available
      if (this.cache.disconnectedAddress && this.cache.transactions) {
        localStorage.setItem("doge_using_cached_address", "true");
        localStorage.setItem(
          "doge_cached_address",
          this.cache.disconnectedAddress.value,
        );
        return this.cache.transactions.value;
      }
      return [];
    }

    const { ethereum } = window;
    if (!ethereum) {
      this.markRequestComplete(requestKey);
      throw new Error("MetaMask is not installed");
    }

    // Prioritize address cache to avoid extra API calls
    if (!this.cache.address) {
      try {
        const cachedAddress = localStorage.getItem("doge_cached_address");
        if (cachedAddress && cachedAddress.startsWith('D')) {
          this.cache.address = { value: cachedAddress, timestamp: Date.now() };
        } else {
          await this.getAddress(addressIndex);
        }
      } catch (err) {
        // Continue even if we can't get the address
      }
    }

    // Better retry logic with longer backoff for transaction requests
    // since they're more expensive
    let retries = 2; // Reduced number of retries for transactions
    let lastError: Error | null = null;

    try {
      while (retries > 0) {
        try {
          // Only log on first attempt to reduce noise
          if (retries === 2) {
            console.log("Requesting transaction history...");
          }
          
          // Log the transaction retrieval attempt
          console.log("Requesting transactions with doge_getTransactions method");
          
          let transactions;
          try {
            // Try with doge_ prefix first
            transactions = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: {
                  method: "doge_getTransactions",
                  params: { addressIndex },
                },
              },
            });
          } catch (txPrefixError) {
            console.log("Error with doge_getTransactions, trying fallback method:", txPrefixError);
            // If method not found or timeout, try without prefix
            if (txPrefixError && 
                (String(txPrefixError).includes("Method not found") || 
                String(txPrefixError).includes("failed to respond"))) {
              console.log("Attempting fallback to getTransactions without doge_ prefix");
              transactions = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: {
                    method: "getTransactions",
                    params: { addressIndex },
                  },
                },
              });
            } else {
              throw txPrefixError; // Re-throw if it's not a method not found error
            }
          }
          
          // Handle undefined, null, or error responses
          if (transactions === undefined || transactions === null) {
            console.log('No transactions found or empty response received');
            this.cache.transactions = { value: [], timestamp: Date.now() };
            this.markRequestComplete(requestKey);
            return [];
          }
          
          // Handle error object responses
          if (typeof transactions === 'object' && transactions.code && transactions.message) {
            console.warn(`Error in transactions response: ${transactions.message}`);
            
            // For Method not found errors, create an empty cache to prevent repeated calls
            if (transactions.message.includes('Method not found')) {
              this.cache.transactions = { value: [], timestamp: Date.now() };
              this.markRequestComplete(requestKey);
              return [];
            }
            
            throw new Error(`Error in transactions response: ${transactions.message}`);
          }
          
          // Handle specific errors related to null/undefined data in the response
          if (transactions instanceof Error || 
              (typeof transactions === 'object' && !Array.isArray(transactions) && 
               (transactions.toString().includes('not iterable') ||
                (transactions.message && 
                 (transactions.message.includes('not iterable') || 
                  transactions.message.includes('unspents')))))) {
            console.warn('Invalid transaction data format from wallet - returning empty transaction list');
            this.cache.transactions = { value: [], timestamp: Date.now() };
            this.markRequestComplete(requestKey);
            return [];
          }

          if (Array.isArray(transactions)) {
            console.log(`Transactions retrieved: ${transactions.length} items`);
            this.cache.transactions = {
              value: transactions as any[],
              timestamp: Date.now(),
            };
            this.markRequestComplete(requestKey);
            return transactions as any[];
          }

          throw new Error("Invalid transactions format received from wallet");
        } catch (error) {
          // Only log errors on final attempt
          if (retries === 1) {
            console.error("Failed to get transactions on final attempt", error);
          }
          
          // Extended error handling for all possible UTXO and timeout errors
          if (error) {
            const errorString = String(error);
            const errorMessage = typeof error === 'object' && 'message' in error 
              ? String(error.message) 
              : errorString;
            
            // Use our specialized UTXO error detection or timeout checks
            const isTimeoutError = 
                errorString.includes("failed to respond") ||
                errorString.includes("timeout") ||
                errorMessage.includes("failed to respond") ||
                errorMessage.includes("timeout");
            
            if (this.isUtxoStateError(error) || 
                isTimeoutError ||
                (typeof error === 'object' && 'code' in error && error.code === -32603)) {
              
              // If it's a UTXO state error, try to repair it first
              if (this.isUtxoStateError(error) && !isTimeoutError) {
                console.warn("Detected UTXO state error in transaction fetch - attempting repair process");
                console.log("Full transaction error details:", errorString);
                
                try {
                  const repairSuccess = await this.repairSnapState();
                  if (repairSuccess) {
                    console.log("UTXO state repair was successful! Attempting transaction retrieval again...");
                    
                    // Try to get transactions again after repair
                    try {
                      const repairedTransactions = await this.getTransactions(addressIndex);
                      if (repairedTransactions && Array.isArray(repairedTransactions)) {
                        return repairedTransactions;
                      }
                    } catch (retreiveErr) {
                      console.warn("Transaction retrieval failed even after UTXO repair:", retreiveErr);
                    }
                  } else {
                    console.log("UTXO state repair was not successful, falling back to direct UTXO calculation");
                  }
                } catch (repairErr) {
                  console.warn("UTXO state repair process failed:", repairErr);
                }
              }
              
              // If repair failed or it's a timeout error, try getting UTXOs directly as fallback
              console.warn("Attempting to get UTXOs directly for transaction fallback");
              console.log("Full transaction error details:", errorString);
              
              try {
                // Try to get UTXOs directly using the correct method name
                console.log("Attempting to get UTXOs with proper doge_getUtxos method");
                const utxos = await ethereum.request({
                  method: "wallet_invokeSnap",
                  params: {
                    snapId: SNAP_ID,
                    request: { 
                      method: "doge_getUtxos", 
                      params: { addressIndex } 
                    },
                  },
                });
                
                if (utxos && Array.isArray(utxos) && utxos.length > 0) {
                  console.log(`Manual UTXO retrieval successful: ${utxos.length} UTXOs found`);
                  
                  // Create simple transaction objects from UTXOs
                  const simpleTransactions = utxos.map((utxo: any, index: number) => {
                    if (!utxo || typeof utxo.value !== 'number') return null;
                    
                    // Create a simple transaction object from UTXO data
                    return {
                      txid: utxo.txid || `utxo-${index}`,
                      amount: utxo.value / 100000000, // convert satoshi to DOGE
                      confirmations: utxo.confirmations || 0,
                      time: Date.now() / 1000, // current time in seconds
                      type: 'utxo',
                      address: this.cache.address?.value || '',
                      isIncoming: true
                    };
                  }).filter(Boolean);
                  
                  // Update cache and UI
                  this.cache.transactions = { value: simpleTransactions, timestamp: Date.now() };
                  
                  // Dispatch transaction list event
                  window.dispatchEvent(
                    new CustomEvent("transactions_retrieved", {
                      detail: {
                        transactions: simpleTransactions,
                        address: this.cache.address?.value,
                      },
                    }),
                  );
                  
                  this.markRequestComplete(requestKey);
                  return simpleTransactions;
                } else {
                  console.log("No UTXOs found, returning empty transaction list");
                }
              } catch (utxoError) {
                console.warn("Manual UTXO retrieval for transactions failed:", utxoError);
              }
              
              // If the fallback method fails, return empty list
              console.log("Falling back to empty transaction list after all recovery attempts failed");
              
              // Cache empty transactions and update UI
              this.cache.transactions = { value: [], timestamp: Date.now() };
              
              // Dispatch empty transaction list event
              window.dispatchEvent(
                new CustomEvent("transactions_retrieved", {
                  detail: {
                    transactions: [],
                    address: this.cache.address?.value,
                  },
                }),
              );
              
              this.markRequestComplete(requestKey);
              return [];
            }
          }
          
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          if (retries > 0) {
            // Longer backoff for transactions (4s then 8s)
            const backoffDelay = 4000 * Math.pow(2, 2 - retries);
            await new Promise(resolve => setTimeout(resolve, backoffDelay));
          }
        }
      }

      // Always use cached data if available
      if (this.cache.transactions) {
        return this.cache.transactions.value;
      }
      
      // Only throw if we have no cached data at all
      throw (
        lastError ||
        new Error("Failed to get Dogecoin transactions after multiple attempts")
      );
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  async sendTransaction(
    toAddress: string,
    amountInSatoshi: number,
    addressIndex: number = 0,
    devFeeConfig?: any,
  ): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");

    // Define parameters with and without devFeeConfig
    const paramsWithFees = {
      addressIndex,
      toAddress,
      amountInSatoshi,
      devFeeConfig: devFeeConfig || DEV_FEE_CONFIG,
    };
    const paramsWithoutFees = { addressIndex, toAddress, amountInSatoshi };

    let retries = 3;
    let lastError: Error | null = null;

    while (retries > 0) {
      try {
        console.log(
          `Sending transaction with devFeeConfig (attempts remaining: ${retries})`,
        );
        
        let txId;
        try {
          // Try with doge_ prefix first
          txId = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "doge_makeTransaction", params: paramsWithFees },
            },
          });
        } catch (txPrefixError) {
          console.log("Error with doge_makeTransaction, trying fallback method:", txPrefixError);
          // If method not found or timeout, try without prefix
          if (txPrefixError && 
              (String(txPrefixError).includes("Method not found") || 
               String(txPrefixError).includes("failed to respond"))) {
            console.log("Attempting fallback to makeTransaction without doge_ prefix");
            txId = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { method: "makeTransaction", params: paramsWithFees },
              },
            });
          } else {
            throw txPrefixError; // Re-throw if it's not a method not found error
          }
        }

        if (typeof txId === "string" && txId.length > 0) {
          console.log(
            `Transaction sent successfully: ${txId.substring(0, 8)}...`,
          );
          return txId as string;
        }

        console.warn(`Invalid transaction ID format received:`, txId);
        throw new Error("Invalid transaction ID format received from wallet");
      } catch (error) {
        console.error(
          `Failed to send transaction with devFeeConfig (attempt ${4 - retries})`,
          error,
        );
        lastError = error instanceof Error ? error : new Error(String(error));
        
        // Check for UTXO-related errors first
        if (this.isUtxoStateError(error)) {
          console.warn("Detected UTXO state error during transaction - attempting repair process");
          try {
            const repairSuccess = await this.repairSnapState();
            if (repairSuccess) {
              console.log("UTXO state repair was successful! Attempting transaction again immediately...");
              
              // Try the same transaction again after UTXO repair (no retry count decrease)
              try {
                let txId = await ethereum.request({
                  method: "wallet_invokeSnap",
                  params: {
                    snapId: SNAP_ID,
                    request: { method: "doge_makeTransaction", params: paramsWithFees },
                  },
                });
                
                if (typeof txId === "string" && txId.length > 0) {
                  console.log(`Transaction successful after UTXO repair: ${txId.substring(0, 8)}...`);
                  return txId as string;
                }
              } catch (retrySendErr) {
                console.warn("Transaction still failed after UTXO repair:", retrySendErr);
                // Continue with normal retry process
              }
            } else {
              console.log("UTXO state repair was not successful, continuing with normal retry process");
            }
          } catch (repairErr) {
            console.warn("UTXO state repair process failed:", repairErr);
          }
        }
        
        retries--;
        
        // Check if the error suggests devFeeConfig is unsupported
        const errorMessage = lastError.message;
        if (
          errorMessage.includes("devFeeConfig") ||
          errorMessage.includes("unsupported parameter")
        ) {
          console.log(
            "Snap does not support devFeeConfig, retrying without it...",
          );
          try {
            const txId = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: {
                  method: "doge_makeTransaction",
                  params: paramsWithoutFees,
                },
              },
            });

            if (typeof txId === "string" && txId.length > 0) {
              console.log(
                `Transaction successful without devFeeConfig: ${txId.substring(0, 8)}...`,
              );
              return txId as string;
            }

            throw new Error("Invalid transaction ID received");
          } catch (fallbackError) {
            console.error(
              "Transaction without devFeeConfig failed:",
              fallbackError,
            );
            throw fallbackError;
          }
        }

        if (retries > 0)
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * Math.pow(2, 3 - retries)),
          );
      }
    }

    throw (
      lastError ||
      new Error("Failed to send Dogecoin transaction after multiple attempts")
    );
  }

  // DRC-20 methods
  async deployDRC20(params: {
    ticker: string;
    maxSupply: number;
    lim?: number;
    decimals?: number;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_deployDrc20",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return result as [string, string];
    } catch (error) {
      console.error("Failed to deploy DRC-20:", error);
      throw new Error("Failed to deploy DRC-20 token");
    }
  }

  async mintDRC20(params: {
    ticker: string;
    amount: string;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_mintDrc20",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return result as [string, string];
    } catch (error) {
      console.error("Failed to mint DRC-20:", error);
      throw new Error("Failed to mint DRC-20 token");
    }
  }

  async mintTransferDRC20(params: {
    ticker: string;
    amount: string;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_mintTransferDrc20",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return result as [string, string];
    } catch (error) {
      console.error("Failed to mint transfer DRC-20:", error);
      throw new Error("Failed to mint transfer DRC-20 token");
    }
  }

  async sendDRC20(params: {
    ticker: string;
    amount: string;
    toAddress: string;
    utxo: string;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const txId = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_sendDrc20",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return txId as string;
    } catch (error) {
      console.error("Failed to send DRC-20:", error);
      throw new Error("Failed to send DRC-20 token");
    }
  }

  // Doginals methods
  async sendDoginal(params: {
    utxo: string;
    toAddress: string;
    outputIndex?: number;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const txId = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_sendDoginal",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return txId as string;
    } catch (error) {
      console.error("Failed to send Doginal:", error);
      throw new Error("Failed to send Doginal");
    }
  }

  async inscribeDoginal(params: {
    data: string;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_inscribeData",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return result as [string, string];
    } catch (error) {
      console.error("Failed to inscribe Doginal:", error);
      throw new Error("Failed to inscribe Doginal");
    }
  }

  // Dunes methods
  async openDune(params: {
    tick: string;
    symbol: string;
    limit: string;
    divisibility: string;
    cap: string;
    heightStart: string;
    heightEnd: string;
    offsetStart: string;
    offsetEnd: string;
    premine: string;
    turbo: boolean;
    openMint: boolean;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const txId = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_openDune",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return txId as string;
    } catch (error) {
      console.error("Failed to open Dune:", error);
      throw new Error("Failed to open Dune");
    }
  }

  async mintDune(params: {
    id: string;
    amount: string;
    receiver: string;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const txId = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_mintDune",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return txId as string;
    } catch (error) {
      console.error("Failed to mint Dune:", error);
      throw new Error("Failed to mint Dune");
    }
  }

  async getDuneBalancesForAccount(addressIndex: number = 0): Promise<any> {
    // Use cached Dunes data whenever possible (no logging to reduce noise)
    if (this.cache.duneBalances) {
      const now = Date.now();
      // Use a much longer cache time for Dunes - they don't change that often
      if (now - this.cache.duneBalances.timestamp < this.CACHE_TTL * 2) {
        return this.cache.duneBalances.value;
      }
    }

    // Handle throttling
    const requestKey = `getDuneBalances-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.duneBalances) {
        // Quietly return cached data
        return this.cache.duneBalances.value;
      }
    }

    try {
      // Handle disconnected state efficiently
      const isExplicitlyConnected =
        localStorage.getItem("doge_metamask_connected") === "true";
      if (!isExplicitlyConnected && !this.connected) {
        this.markRequestComplete(requestKey);
        return this.cache.duneBalances
          ? this.cache.duneBalances.value
          : { dunes: [] };
      }

      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }

      // Only 2 retries for Dunes data - it's less essential than core wallet data
      let retries = 2;
      let lastError: Error | null = null;

      while (retries > 0) {
        try {
          // Only log on first attempt
          if (retries === 2) {
            console.log("Requesting Dunes data...");
          }
          
          let balances;
          try {
            // Try with doge_ prefix first
            balances = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: {
                  method: "doge_getDuneBalancesForAccount",
                  params: { addressIndex: addressIndex },
                },
              },
            });
          } catch (dunesPrefixError) {
            console.log("Error with doge_getDuneBalancesForAccount, trying fallback method:", dunesPrefixError);
            // If method not found or timeout, try without prefix
            if (dunesPrefixError && 
                (String(dunesPrefixError).includes("Method not found") || 
                String(dunesPrefixError).includes("failed to respond"))) {
              console.log("Attempting fallback to getDuneBalancesForAccount without doge_ prefix");
              balances = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: {
                    method: "getDuneBalancesForAccount",
                    params: { addressIndex: addressIndex },
                  },
                },
              });
            } else {
              throw dunesPrefixError; // Re-throw if it's not a method not found error
            }
          }
          
          // Handle undefined, null, or error responses (common with API changes)
          if (balances === undefined || balances === null) {
            throw new Error("Received empty Dunes response from MetaMask");
          }
          
          // Handle error object responses
          if (typeof balances === 'object' && balances.code && balances.message) {
            throw new Error(`Error in Dunes response: ${balances.message}`);
          }
          
          // Handle specific errors related to methods not found (often in older snap versions)
          if (balances instanceof Error || 
              (typeof balances === 'object' && 
               (balances.toString().includes('Method not found') ||
                this.isUtxoStateError(balances)))) {
                
            // If it's a UTXO state error, try to repair it
            if (this.isUtxoStateError(balances)) {
              console.warn("Detected UTXO state error in Dunes handling - attempting repair process");
              try {
                const repairSuccess = await this.repairSnapState();
                if (repairSuccess) {
                  console.log("UTXO state repair was successful! Retrying Dunes retrieval...");
                  try {
                    // Try one more time after repair
                    const repairedBalances = await ethereum.request({
                      method: "wallet_invokeSnap",
                      params: {
                        snapId: SNAP_ID,
                        request: {
                          method: "doge_getDuneBalancesForAccount",
                          params: { addressIndex: addressIndex },
                        },
                      },
                    });
                    
                    if (repairedBalances && typeof repairedBalances === 'object' && 
                        !repairedBalances.message && !repairedBalances.code) {
                      const duneCount = repairedBalances && repairedBalances.dunes ? repairedBalances.dunes.length : 0;
                      console.log(`Dunes retrieved after repair: ${duneCount} items`);
                      
                      this.cache.duneBalances = {
                        value: repairedBalances,
                        timestamp: Date.now(),
                      };
                      this.markRequestComplete(requestKey);
                      return repairedBalances;
                    }
                  } catch (retryErr) {
                    console.warn("Dunes retrieval still failed after UTXO repair:", retryErr);
                  }
                }
              } catch (repairErr) {
                console.warn("UTXO state repair for Dunes failed:", repairErr);
              }
            }
            
            // As final fallback, return empty list
            console.warn("Returning empty Dunes list after error or failed repair");
            const emptyResponse = { dunes: [] };
            this.cache.duneBalances = { value: emptyResponse, timestamp: Date.now() };
            return emptyResponse;
          }

          // Only log successful retrieval (not the full data object)
          const duneCount = balances && balances.dunes ? balances.dunes.length : 0;
          console.log(`Dunes retrieved: ${duneCount} items`);
          
          this.cache.duneBalances = {
            value: balances && typeof balances === 'object' ? balances : { dunes: [] },
            timestamp: Date.now(),
          };
          this.markRequestComplete(requestKey);
          return balances as any;
        } catch (error) {
          // Only log on final attempt
          if (retries === 1) {
            console.error("Failed to get Dunes data on final attempt", error);
          }
          
          // Special handling for "reduce" or "not iterable" errors
          if (error instanceof Error && 
             (error.message.includes('reduce') || 
              error.message.includes('not iterable') || 
              error.message.includes('unspents'))) {
            console.warn("Detected UTXO-related error in Dunes data - returning empty Dunes list");
            const emptyDunesData = { dunes: [] };
            this.cache.duneBalances = { 
              value: emptyDunesData, 
              timestamp: Date.now() 
            };
            this.markRequestComplete(requestKey);
            return emptyDunesData;
          }
          
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          if (retries > 0) {
            // Longer backoff for Dunes requests
            const backoffDelay = 2000 * Math.pow(2, 2 - retries);
            await new Promise(resolve => setTimeout(resolve, backoffDelay));
          }
        }
      }

      // Use cached data if available
      if (this.cache.duneBalances) {
        return this.cache.duneBalances.value;
      }

      // Return empty data if no cache is available
      return { dunes: [] };
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  /**
   * Get DRC-20 token balance information for the current wallet
   * @param addressIndex Optional address index (defaults to 0)
   * @returns Promise resolving to DRC-20 balance information
   */
  async getDrc20Balance(addressIndex: number = 0): Promise<any> {
    // Cache handling for DRC-20 balances - higher TTL than regular balances
    const cacheKey = 'drc20Balance';
    const cacheTTL = this.CACHE_TTL * 2; // Longer cache time for tokens
    
    // Check for cache
    const cachedData = localStorage.getItem(`doge_cached_${cacheKey}`);
    if (cachedData) {
      try {
        const parsed = JSON.parse(cachedData);
        const now = Date.now();
        if (parsed && parsed.timestamp && (now - parsed.timestamp < cacheTTL)) {
          console.log('Using cached DRC-20 balance data');
          return parsed.data;
        }
      } catch (e) {
        console.warn('Error parsing cached DRC-20 data:', e);
      }
    }
    
    // Handle throttling
    const requestKey = `getDrc20Balance-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log('Using cached DRC-20 data (throttled request)');
          return parsed.data;
        } catch (e) {
          // Cache parsing failed, continue with request
        }
      }
      // No valid cache and throttled, return empty data
      return { tokens: [] };
    }
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      console.log('Fetching DRC-20 token balances...');
      
      let result;
      try {
        // Try with doge_ prefix first
        result = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: {
              method: "doge_getDrc20Tokens",
              params: { addressIndex: addressIndex }
            }
          }
        });
      } catch (tokensPrefixError) {
        console.log("Error with doge_getDrc20Tokens, trying fallback method:", tokensPrefixError);
        // If method not found or timeout, try without prefix
        if (tokensPrefixError && 
            (String(tokensPrefixError).includes("Method not found") || 
             String(tokensPrefixError).includes("failed to respond"))) {
          console.log("Attempting fallback to getDrc20Tokens without doge_ prefix");
          result = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: {
                method: "getDrc20Tokens",
                params: { addressIndex: addressIndex }
              }
            }
          });
        } else {
          throw tokensPrefixError; // Re-throw if it's not a method not found error
        }
      }
      
      // Cache the result
      localStorage.setItem(`doge_cached_${cacheKey}`, JSON.stringify({
        timestamp: Date.now(),
        data: result
      }));
      
      console.log(`DRC-20 tokens retrieved: ${result && result.tokens ? result.tokens.length : 0} items`);
      return result;
    } catch (error) {
      console.error("Failed to fetch DRC-20 token balances:", error);
      
      // Check for UTXO-related errors and attempt repair
      if (this.isUtxoStateError(error)) {
        console.warn("Detected UTXO state error during DRC-20 fetch - attempting repair process");
        try {
          const repairSuccess = await this.repairSnapState();
          if (repairSuccess) {
            console.log("UTXO state repair was successful! Retrying DRC-20 token fetch...");
            
            // Try again with the corrected UTXO state
            try {
              const repairedResult = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: {
                    method: "doge_getDrc20Tokens",
                    params: { addressIndex: addressIndex }
                  }
                }
              });
              
              if (repairedResult) {
                // Cache the repaired result
                localStorage.setItem(`doge_cached_${cacheKey}`, JSON.stringify({
                  timestamp: Date.now(),
                  data: repairedResult
                }));
                
                console.log(`DRC-20 tokens retrieved after repair: ${repairedResult && repairedResult.tokens ? repairedResult.tokens.length : 0} items`);
                return repairedResult;
              }
            } catch (repairFetchError) {
              console.warn("DRC-20 fetch still failed after UTXO repair:", repairFetchError);
            }
          }
        } catch (repairErr) {
          console.warn("UTXO state repair for DRC-20 fetch failed:", repairErr);
        }
      }
      
      // Return cached data as fallback if repair failed or for other errors
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log('Using cached DRC-20 data after fetch error');
          return parsed.data;
        } catch (e) {
          // Cache parsing failed
        }
      }
      
      // Return empty data if no cache and repair failed
      return { tokens: [] };
    } finally {
      this.markRequestComplete(requestKey);
    }
  }
  
  /**
   * Get detailed metadata for a specific Dune token
   * @param params Object containing duneId parameter
   * @returns Promise resolving to Dune metadata
   */
  async fetchDuneMetadata(params: { duneId: string }): Promise<any> {
    // Cache handling for Dune metadata - even higher TTL
    const cacheKey = `dune_metadata_${params.duneId}`;
    const cacheTTL = this.CACHE_TTL * 4; // Much longer cache for metadata (20 minutes)
    
    // Check for cache
    const cachedData = localStorage.getItem(`doge_cached_${cacheKey}`);
    if (cachedData) {
      try {
        const parsed = JSON.parse(cachedData);
        const now = Date.now();
        if (parsed && parsed.timestamp && (now - parsed.timestamp < cacheTTL)) {
          console.log(`Using cached metadata for Dune ${params.duneId}`);
          return parsed.data;
        }
      } catch (e) {
        console.warn(`Error parsing cached metadata for Dune ${params.duneId}:`, e);
      }
    }
    
    // Handle throttling
    const requestKey = `getDuneMetadata-${params.duneId}`;
    if (this.shouldThrottle(requestKey)) {
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log(`Using cached metadata for Dune ${params.duneId} (throttled request)`);
          return parsed.data;
        } catch (e) {
          // Cache parsing failed, continue with request if not throttled
        }
      }
      // Return basic info if throttled and no cache
      return { duneId: params.duneId, error: 'Throttled request' };
    }
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      console.log(`Fetching metadata for Dune ${params.duneId}...`);
      
      let result;
      try {
        // Try with doge_ prefix first
        result = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: {
              method: "doge_getDuneMetadata",
              params: { duneId: params.duneId }
            }
          }
        });
      } catch (metadataPrefixError) {
        console.log("Error with doge_getDuneMetadata, trying fallback method:", metadataPrefixError);
        // If method not found or timeout, try without prefix
        if (metadataPrefixError && 
            (String(metadataPrefixError).includes("Method not found") || 
             String(metadataPrefixError).includes("failed to respond"))) {
          console.log("Attempting fallback to getDuneMetadata without doge_ prefix");
          result = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: {
                method: "getDuneMetadata",
                params: { duneId: params.duneId }
              }
            }
          });
        } else {
          throw metadataPrefixError; // Re-throw if it's not a method not found error
        }
      }
      
      // Cache the result
      localStorage.setItem(`doge_cached_${cacheKey}`, JSON.stringify({
        timestamp: Date.now(),
        data: result
      }));
      
      console.log(`Metadata retrieved for Dune ${params.duneId}`);
      return result;
    } catch (error) {
      console.error(`Failed to fetch metadata for Dune ${params.duneId}:`, error);
      
      // Return cached data as fallback
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log(`Using cached metadata for Dune ${params.duneId} after fetch error`);
          return parsed.data;
        } catch (e) {
          // Cache parsing failed
        }
      }
      
      // Return basic error info if no cache
      return { duneId: params.duneId, error: 'Failed to fetch metadata' };
    } finally {
      this.markRequestComplete(requestKey);
    }
  }
  
  /**
   * Get information about a specific DRC-20 token
   * @param params Object containing ticker parameter
   * @returns Promise resolving to DRC-20 token information
   */
  // This method is a wrapper for compatibility with existing code
  async getDrc20InfoObject(params: { ticker: string }): Promise<any> {
    // Use correct API format with object params
    return this.getDrc20TokenInfo({ ticker: params.ticker });
  }

  async sendDune(params: {
    dune: string;
    amount: number;
    toAddress: string;
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const txId = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_sendDune",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return txId as string;
    } catch (error) {
      console.error("Failed to send Dune:", error);
      throw new Error("Failed to send Dune");
    }
  }

  async splitDune(params: {
    dune: string;
    addresses: string[];
    amounts: number[];
    addressIndex?: number;
    devFeeConfig?: typeof DEV_FEE_CONFIG;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    try {
      const txId = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_splitDune",
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: params.devFeeConfig || DEV_FEE_CONFIG,
            },
          },
        },
      });
      return txId as string;
    } catch (error) {
      console.error("Failed to split Dune:", error);
      throw new Error("Failed to split Dune");
    }
  }
}

export const snapService = SnapService.getInstance();
