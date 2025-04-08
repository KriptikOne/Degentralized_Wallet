import { SNAP_ID } from "./snap-constants";
import { DEV_FEE_CONFIG } from "./developer-fee-config";
import { markDisconnection } from "../utils/connection-utils";

/**
 * Helper to check if an error is a Method Not Found error
 */
function isMethodNotFoundError(error: any): boolean {
  return (
    (error?.message?.includes("Method not found")) || 
    (error?.code === -32601) || // Standard RPC method not found code
    (error?.code === -32603 && error?.message?.includes("Method not found"))
  );
}

/**
 * Process dev fee config to filter out inactive fees
 * @param config The developer fee configuration to process
 * @returns Processed config with only active fees, or null if no active fees
 */
function processDevFeeConfig(config: any): any | null {
  if (!config) return null;
  
  // Filter active fees only
  const activeFeesOnly = config.fees.filter((fee: any) => fee.active);
  
  // Return null if no active fees
  if (!activeFeesOnly || activeFeesOnly.length === 0) {
    return null;
  }
  
  // Return processed config with active fees only
  return {
    ...config,
    fees: activeFeesOnly
  };
}

export class SnapService {
  private static instance: SnapService;
  private cache: {
    address?: { value: string; timestamp: number };
    disconnectedAddress?: { value: string; timestamp: number };
    balance?: { value: string; timestamp: number };
    drc20Tokens?: { value: any[]; timestamp: number };
    duneBalances?: { value: any; timestamp: number };
    transactions?: { value: any[]; timestamp: number };
    [key: string]: any;
  } = {};
  private readonly CACHE_TTL = 5 * 60 * 1000; // Cache TTL in milliseconds (5 minutes)
  private lastRequestTimes: { [key: string]: number } = {};
  private readonly THROTTLE_INTERVAL = 5 * 1000; // 5 seconds between similar requests
  private readonly CONNECTION_THROTTLE_INTERVAL = 2000; // 2 seconds for connection-related requests
  private readonly INITIAL_CONNECTION_THROTTLE = 500; // Much shorter for very first connection
  private activeRequests: { [key: string]: boolean } = {};
  private connected: boolean = false;
  private _keepAliveInterval: any = null;

  private constructor() {
    // Initialize connection status from localStorage
    this.connected = localStorage.getItem("doge_metamask_connected") === "true";
    
    // Set up disconnection listener
    window.addEventListener("metamaskDisconnected", () => {
      console.log("MetaMask disconnected event received");
      this.connected = false;
      localStorage.setItem("doge_metamask_connected", "false");
      this.cache = { 
        address: this.cache.address 
      };
    });
  }

  private shouldThrottle(requestType: string): boolean {
    const now = Date.now();
    const lastRequest = this.lastRequestTimes[requestType];
    
    // If a request of this type is already active, throttle
    if (this.activeRequests[requestType]) {
      return true;
    }
    
    // Check if we've made this request too recently
    if (lastRequest) {
      // Use different throttle intervals based on request type
      const interval = requestType.startsWith("connect") 
        ? this.CONNECTION_THROTTLE_INTERVAL 
        : this.THROTTLE_INTERVAL;
        
      if (now - lastRequest < interval) {
        console.log(`Request ${requestType} throttled (in reconnection cooldown)`);
        return true;
      }
    }
    
    // Mark this request as active and record timestamp
    this.activeRequests[requestType] = true;
    this.lastRequestTimes[requestType] = now;
    return false;
  }

  private markRequestComplete(requestType: string): void {
    this.activeRequests[requestType] = false;
  }

  resetCache(keepAddress: boolean = true): void {
    if (keepAddress) {
      const address = this.cache.address;
      const disconnectedAddress = this.cache.disconnectedAddress;
      this.cache = { address, disconnectedAddress };
    } else {
      this.cache = {};
    }
  }

  /**
   * Set the cached address directly
   * This bypasses normal service methods and is used for direct updates
   * @param address The Dogecoin address to cache
   */
  setCachedAddress(address: string): void {
    if (address && typeof address === 'string' && address.startsWith('D')) {
      this.cache.address = { value: address, timestamp: Date.now() };
      localStorage.setItem("doge_cached_address", address);
    }
  }

  /**
   * Set the cached balance directly
   * This bypasses normal service methods and is used for direct updates
   * @param balance The Dogecoin balance to cache
   */
  setCachedBalance(balance: string): void {
    if (balance && (typeof balance === 'string' || typeof balance === 'number')) {
      const balanceStr = balance.toString();
      this.cache.balance = { value: balanceStr, timestamp: Date.now() };
    }
  }

  /**
   * Get the cached address
   * @returns The cached Dogecoin address, or undefined if not in cache
   */
  getCachedAddress(): string | undefined {
    return this.cache.address?.value;
  }

  /**
   * Get the cached balance
   * @returns The cached Dogecoin balance, or undefined if not in cache
   */
  getCachedBalance(): number | undefined {
    if (!this.cache.balance) return undefined;
    const balance = parseFloat(this.cache.balance.value);
    return isNaN(balance) ? undefined : balance;
  }

  /**
   * Get cached DRC-20 tokens
   * @returns The cached DRC-20 tokens, or undefined if not in cache
   */
  getCachedDrc20Tokens(): any[] | undefined {
    return this.cache.drc20Tokens?.value;
  }

  /**
   * Get cached Dune balances
   * @returns The cached Dune balances, or undefined if not in cache
   */
  getCachedDuneBalances(): any | undefined {
    return this.cache.duneBalances?.value;
  }

  /**
   * Get cached transactions
   * @returns The cached transactions, or undefined if not in cache
   */
  getCachedTransactions(): any[] | undefined {
    return this.cache.transactions?.value;
  }

  static getInstance(): SnapService {
    if (!SnapService.instance) {
      SnapService.instance = new SnapService();
    }
    return SnapService.instance;
  }

  async connectSnap(): Promise<void> {
    // VERY SIMPLE CONNECTION APPROACH - Exactly per DoggyFi documentation
    const storedConnection =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (this.connected && storedConnection) {
      console.log("Already connected to MetaMask");
      return;
    }

    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");

    try {
      console.log("Using SIMPLE APPROACH based on DoggyFi documentation");
      
      // Step 1: Request standard Ethereum account access first
      console.log("Step 1: Connecting to standard Ethereum accounts");
      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });
      
      if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
        throw new Error("MetaMask access denied - please approve the connection request");
      }
      console.log(`Connected to Ethereum account: ${accounts[0]}`);
      
      // Step 2: Request the Dogecoin snap specifically
      console.log("Step 2: Installing Dogecoin snap...");
      await ethereum.request({
        method: "wallet_requestSnaps",
        params: {
          [SNAP_ID]: {}, // Empty object means latest version
        },
      });
      
      // Step 3: Mark as connected and set up event listeners
      this.connected = true;
      localStorage.setItem("doge_metamask_connected", "true");
      this.setupConnectionKeepAlive();
      window.dispatchEvent(new CustomEvent("metamaskConnected"));
      console.log("Dogecoin snap connected successfully!");
      
      // Step 4: Get the Dogecoin address - use getAddress as specified in docs
      try {
        console.log("Step 3: Fetching Dogecoin address using method 'doge_getAddress'");
        const address = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_getAddress", // Must be prefixed with doge_
              params: { addressIndex: 0 } 
            },
          },
        });
        
        if (address && typeof address === 'string' && address.startsWith('D')) {
          console.log(`Dogecoin address retrieved: ${address}`);
          this.cache.address = { value: address, timestamp: Date.now() };
          localStorage.setItem("doge_cached_address", address);
          
          // Notify the UI of successful full connection with address
          window.dispatchEvent(new CustomEvent("wallet_ready", {
            detail: { address }
          }));
        } else {
          console.warn(`Invalid address format received: ${address}`);
          
          // Try prefixed version if original didn't work
          try {
            console.log("Trying prefixed method 'doge_getAddress'");
            const prefixedAddress = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_getAddress", 
                  params: { addressIndex: 0 } 
                },
              },
            });
            
            if (prefixedAddress && typeof prefixedAddress === 'string' && prefixedAddress.startsWith('D')) {
              console.log(`Dogecoin address retrieved via prefixed method: ${prefixedAddress}`);
              this.cache.address = { value: prefixedAddress, timestamp: Date.now() };
              localStorage.setItem("doge_cached_address", prefixedAddress);
              
              window.dispatchEvent(new CustomEvent("wallet_ready", {
                detail: { address: prefixedAddress }
              }));
            } else {
              throw new Error("Invalid address format received from both methods");
            }
          } catch (prefixAddressErr) {
            console.warn("Prefixed address method also failed:", prefixAddressErr);
            throw new Error("Both address retrieval methods failed");
          }
        }
      } catch (addressErr) {
        console.warn("Failed to fetch Dogecoin address:", addressErr);
        // Even without address, we're still connected to the snap
      }
      
      // Step 5: Fetch initial balance to complete setup
      try {
        console.log("Step 4: Fetching Dogecoin balance using documented method 'getBalance'");
        const balance = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_getBalance", // Must prefix all methods with doge_
              params: { addressIndex: 0 } 
            },
          },
        });
        
        if (balance) {
          console.log(`Dogecoin balance retrieved: ${balance}`);
          this.cache.balance = { value: balance.toString(), timestamp: Date.now() };
          
          // Additional notification that full wallet data is ready
          window.dispatchEvent(new CustomEvent("wallet_data_ready", {
            detail: { 
              address: this.cache.address?.value,
              balance
            }
          }));
        }
      } catch (balanceErr) {
        console.warn("Documented balance method failed:", balanceErr);
        
        // Try prefixed version
        try {
          console.log("Trying prefixed method 'doge_getBalance'");
          const prefixedBalance = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_getBalance", 
                params: { addressIndex: 0 } 
              },
            },
          });
          
          if (prefixedBalance) {
            console.log(`Dogecoin balance retrieved via prefixed method: ${prefixedBalance}`);
            this.cache.balance = { value: prefixedBalance.toString(), timestamp: Date.now() };
            
            window.dispatchEvent(new CustomEvent("wallet_data_ready", {
              detail: { 
                address: this.cache.address?.value,
                balance: prefixedBalance
              }
            }));
          }
        } catch (prefixBalanceErr) {
          console.warn("Prefixed balance method also failed:", prefixBalanceErr);
          // Not critical, connection is still established
        }
      }
      
    } catch (error) {
      console.error("Failed to connect snap:", error);
      this.connected = false;
      
      // If we failed, clear any flags indicating connection
      localStorage.removeItem("doge_metamask_connected");
      
      // Standard error handling with clearer messages
      if (error instanceof Error) {
        if (error.message.includes("User rejected the request")) {
          throw new Error(
            "Connection cancelled - please approve MetaMask access to continue",
          );
        } else if (error.message.includes("snap not found")) {
          throw new Error(
            "Dogecoin snap not found - please install the latest version of MetaMask Flask",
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
      }
    }, 50000);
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
                params: { snapId: SNAP_ID, request: { method: "doge_disconnect" } },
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
        params: { snapId: SNAP_ID, request: { method: "doge_getState" } },
      });
      return state;
    } catch (error) {
      console.warn("Error getting snap state:", error);
      return undefined;
    }
  }

  async getAddress(addressIndex: number = 0): Promise<string> {
    // Use cached address if available for better performance
    if (this.cache.address) {
      const now = Date.now();
      if (now - this.cache.address.timestamp < this.CACHE_TTL) {
        console.log(`Using cached address: ${this.cache.address.value.substring(0, 8)}...`);
        return this.cache.address.value;
      }
    }
    
    // Also check localStorage for cached address
    const localStorageAddress = localStorage.getItem("doge_cached_address");
    if (localStorageAddress && localStorageAddress.startsWith('D')) {
      if (!this.cache.address || this.cache.address.value !== localStorageAddress) {
        this.cache.address = {
          value: localStorageAddress,
          timestamp: Date.now(),
        };
      }
      console.log(`Using cached address from storage: ${localStorageAddress.substring(0, 8)}...`);
      return localStorageAddress;
    }
    
    // If not connected, throw error or try to connect first
    const isExplicitlyConnected = localStorage.getItem("doge_metamask_connected") === "true";
    if (!isExplicitlyConnected && !this.connected) {
      if (this.cache.address) {
        console.log(`Not connected, using cached address: ${this.cache.address.value.substring(0, 8)}...`);
        return this.cache.address.value;
      }
      
      try {
        // Try to connect first
        await this.connectSnap();
      } catch (connErr) {
        console.error("Failed to connect before getting address:", connErr);
        throw new Error("Not connected to MetaMask");
      }
    }
    
    // Throttling to prevent too many requests
    const requestKey = `getAddress-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.address) {
        console.log(`Throttled address request - using cached data`);
        return this.cache.address.value;
      }
      throw new Error("Request throttled");
    }
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      // First, ensure we're connected to MetaMask
      console.log("Requesting address using documented method 'getAddress'...");
      
      // Use the getAddress method exactly as documented by DoggyFi
      try {
        const address = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_getAddress", // Must prefix all methods with doge_
              params: { addressIndex } 
            },
          },
        });
        
        if (typeof address === "string" && address.startsWith("D")) {
          console.log(`Address retrieved via documented method: ${address.substring(0, 8)}...`);
          this.cache.address = { value: address, timestamp: Date.now() };
          localStorage.setItem("doge_cached_address", address);
          localStorage.setItem("doge_metamask_connected", "true");
          this.connected = true;
          this.markRequestComplete(requestKey);
          return address;
        }
        
        console.warn(`Invalid address format received from documented method: ${address}`);
        throw new Error("Invalid address format received");
      } catch (docError) {
        console.warn("Documented address method failed:", docError);
        
        // Try prefixed version
        try {
          console.log("Trying prefixed method 'doge_getAddress'");
          const address = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_getAddress", 
                params: { addressIndex } 
              },
            },
          });
          
          if (typeof address === "string" && address.startsWith("D")) {
            console.log(`Address retrieved via prefixed method: ${address.substring(0, 8)}...`);
            this.cache.address = { value: address, timestamp: Date.now() };
            localStorage.setItem("doge_cached_address", address);
            localStorage.setItem("doge_metamask_connected", "true");
            this.connected = true;
            this.markRequestComplete(requestKey);
            return address;
          }
          
          console.warn(`Invalid address format received from prefixed method: ${address}`);
          throw new Error("Invalid address format received from prefixed method");
        } catch (prefixError) {
          console.error("Prefixed address method also failed:", prefixError);
          throw new Error("All address retrieval methods failed");
        }
      }
    } catch (error) {
      console.error("Failed to get address:", error);
      this.markRequestComplete(requestKey);
      
      // If we have a cached address, return it as fallback
      if (this.cache.address) {
        console.warn("Using stale cached address after failed refresh");
        return this.cache.address.value;
      }
      
      // Otherwise, throw the error
      throw error instanceof Error ? error : new Error("Failed to get address");
    }
  }

  async getBalance(addressIndex: number = 0): Promise<string> {
    // Use cached balance if available for better performance
    if (this.cache.balance) {
      const now = Date.now();
      if (now - this.cache.balance.timestamp < this.CACHE_TTL) {
        return this.cache.balance.value;
      }
    }
    
    // Throttle balance requests to avoid rate limits
    const requestKey = `getBalance-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.balance) {
        return this.cache.balance.value;
      }
      // If being throttled but no cache, return 0 balance instead of error
      console.log("Balance request throttled with no cache, returning 0");
      return "0";
    }

    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      try {
        // First try to get the address to ensure we're connected
        const address = this.getCachedAddress() || await this.getAddress(addressIndex);
        if (!address) {
          throw new Error("No valid Dogecoin address available");
        }
      
        console.log("Starting balance fetch...");
        
        // FIX FOR "REDUCE" ERROR - Use special parameter to provide empty UTXOs array
        try {
          console.log("Using getBalance with empty UTXOs array to prevent reduce error");
          const balance = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_getBalance", 
                params: { 
                  addressIndex,
                  utxos: []  // Add empty UTXOs to prevent reduce error
                }
              },
            },
          });
          
          if (balance) {
            const balanceStr = balance.toString();
            console.log(`Balance retrieved: ${balanceStr} DOGE`);
            this.cache.balance = { value: balanceStr, timestamp: Date.now() };
            this.markRequestComplete(requestKey);
            return balanceStr;
          }
        } catch (mainError) {
          console.warn("Direct balance fetch failed:", mainError);
          
          // Second approach - try a different method, "getDogecoinBalance" as used in some MetaMask snap docs
          try {
            console.log("Trying alternative method: getDogecoinBalance");
            const balance = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_getDogecoinBalance", 
                  params: { addressIndex }
                },
              },
            });
            
            if (balance) {
              const balanceStr = balance.toString();
              console.log(`Balance retrieved via alternative method: ${balanceStr} DOGE`);
              this.cache.balance = { value: balanceStr, timestamp: Date.now() };
              this.markRequestComplete(requestKey);
              return balanceStr;
            }
          } catch (altError) {
            console.warn("Alternative method also failed:", altError);
          }
          
          // Third approach - try to get state directly
          try {
            console.log("Method 3: Trying to get balance from snap state");
            const state = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_getState"
                },
              },
            });
            
            if (state && state.wallet && state.wallet.balance) {
              const balanceStr = state.wallet.balance.toString();
              console.log(`Balance retrieved from state: ${balanceStr} DOGE`);
              this.cache.balance = { value: balanceStr, timestamp: Date.now() };
              this.markRequestComplete(requestKey);
              return balanceStr;
            } else {
              console.log("Method 3: Snap state not found");
            }
          } catch (stateError) {
            console.warn("State method failed:", stateError);
          }
          
          // Last resort - try doge_getBalance with an unspents array
          try {
            console.log("Final attempt: doge_getBalance with unspents array");
            const balance = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_getBalance", 
                  params: { 
                    addressIndex,
                    unspents: []  // Try "unspents" instead of "utxos"
                  }
                },
              },
            });
            
            if (balance) {
              const balanceStr = balance.toString();
              console.log(`Balance retrieved via last resort method: ${balanceStr} DOGE`);
              this.cache.balance = { value: balanceStr, timestamp: Date.now() };
              this.markRequestComplete(requestKey);
              return balanceStr;
            }
          } catch (lastError) {
            console.warn("Final attempt also failed:", lastError);
          }
        }
        
        // If all methods fail, return 0
        console.warn("All balance methods failed, returning 0");
        this.cache.balance = { value: "0", timestamp: Date.now() };
        this.markRequestComplete(requestKey);
        return "0";
      } catch (outerError) {
        console.error("Balance fetch outer error:", outerError);
        // If address lookup or other setup fails, return 0
        this.cache.balance = { value: "0", timestamp: Date.now() };
        this.markRequestComplete(requestKey);
        return "0";
      }
    } catch (error) {
      console.error("Failed to get balance:", error);
      this.markRequestComplete(requestKey);
      
      // If we have a cached balance, return it as fallback
      if (this.cache.balance) {
        return this.cache.balance.value;
      }
      
      // Return 0 balance instead of error for better user experience
      return "0";
    }
  }

  async getTransactions(addressIndex: number = 0): Promise<any[]> {
    // Use cached transactions if available (with longer TTL since they change less frequently)
    if (this.cache.transactions) {
      const now = Date.now();
      if (now - this.cache.transactions.timestamp < this.CACHE_TTL * 3) {
        return this.cache.transactions.value;
      }
    }
    
    // Throttle transaction requests as they're more expensive
    const requestKey = `getTransactions-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.transactions) {
        return this.cache.transactions.value;
      }
      throw new Error("Request throttled");
    }

    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      // Try multiple approaches for transactions due to iterable error
      console.log("Transaction fetch: Starting with multiple method attempts");
      
      // APPROACH 1: Try getUTXOs to get raw transaction list directly
      try {
        console.log("Approach 1: Trying 'getUTXOs' method");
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
        
        if (Array.isArray(utxos)) {
          // Basic conversion to a transaction-like format
          const transactions = utxos.map((utxo: any) => ({
            txid: utxo.txid || utxo.hash,
            amount: utxo.value || utxo.amount,
            confirmations: utxo.confirmations || 0,
            timestamp: utxo.timestamp || Date.now(),
            type: 'received'
          }));
          
          this.cache.transactions = { 
            value: transactions, 
            timestamp: Date.now() 
          };
          console.log(`Retrieved ${transactions.length} transactions (from UTXOs)`);
          this.markRequestComplete(requestKey);
          return transactions;
        }
      } catch (utxoError) {
        console.warn("UTXO method failed:", utxoError);
      }
      
      // APPROACH 2: Try original documented method
      try {
        console.log("Approach 2: Using documented 'getTransactions' method");
        const transactions = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_getTransactions", 
              params: { 
                addressIndex,
                unspents: [],  // Add empty array as proper empty array object
                utxos: []      // Try both parameter names to be safe
              }
            },
          },
        });
        
        if (Array.isArray(transactions)) {
          this.cache.transactions = { 
            value: transactions, 
            timestamp: Date.now() 
          };
          console.log(`Retrieved ${transactions.length} transactions`);
          this.markRequestComplete(requestKey);
          return transactions;
        }
      } catch (standardError) {
        console.warn("Standard method failed:", standardError);
      }
      
      // APPROACH 3: Try doge_ prefixed method as last resort
      try {
        console.log("Approach 3: Trying 'doge_getTransactionHistory' method");
        const transactions = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_getTransactionHistory", 
              params: { addressIndex }
            },
          },
        });
        
        if (Array.isArray(transactions)) {
          this.cache.transactions = { 
            value: transactions, 
            timestamp: Date.now() 
          };
          console.log(`Retrieved ${transactions.length} transactions with history method`);
          this.markRequestComplete(requestKey);
          return transactions;
        }
      } catch (historyError) {
        console.warn("History method failed:", historyError);
      }
      
      this.markRequestComplete(requestKey);
      
      // If we have cached transactions, return them as fallback
      if (this.cache.transactions) {
        return this.cache.transactions.value;
      }
      
      // If all else fails, return empty array
      console.warn("All transaction fetch methods failed, returning empty array");
      return [];
    } catch (error) {
      console.error("Failed to get transactions:", error);
      this.markRequestComplete(requestKey);
      
      // If we have cached transactions, return them as fallback
      if (this.cache.transactions) {
        return this.cache.transactions.value;
      }
      
      // If all else fails, return empty array
      return [];
    }
  }

  /**
   * Get Dune token balances for the connected account
   * @returns The Dune token balances or an empty array if not available
   */
  async getDuneBalancesForAccount(): Promise<any[]> {
    // Since we don't have a direct method to get Dune balances in the current snap version,
    // we're returning an empty array for now
    try {
      const address = this.getCachedAddress();
      if (!address) {
        throw new Error("No address available");
      }
      
      // For now, return an empty array since this functionality depends on specific Dune API access
      console.warn("Dune balances not implemented in current version");
      return [];
    } catch (error) {
      console.error("Failed to get Dune balances:", error);
      return [];
    }
  }

  async makeTransaction(params: { 
    addressIndex?: number; 
    toAddress: string; 
    amountInSatoshi: number; 
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    
    // Process developer fees if enabled
    const processedDevFeeConfig = DEV_FEE_CONFIG ? processDevFeeConfig(DEV_FEE_CONFIG) : null;
    
    // Print fee info for debugging
    if (processedDevFeeConfig) {
      console.log("Applying developer fees:", processedDevFeeConfig);
    } else {
      console.log("No active developer fees configured");
    }
    
    // Prepare transaction parameters as per DoggyFi documentation
    const txParams = {
      addressIndex: params.addressIndex || 0,
      toAddress: params.toAddress,
      amountInSatoshi: params.amountInSatoshi,
      devFeeConfig: processedDevFeeConfig
    };
    
    try {
      // Use makeTransaction EXACTLY as per DoggyFi documentation
      console.log("Making transaction using documented method 'makeTransaction'");
      try {
        const txId = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: "doge_makeTransaction", // Must prefix all methods with doge_
              params: txParams
            },
          },
        });
        
        console.log(`Transaction sent with ID: ${txId}`);
        
        // Force refresh transactions after a short delay
        setTimeout(() => {
          this.getTransactions(params.addressIndex || 0).catch(e => 
            console.warn("Failed to refresh transactions after send:", e)
          );
        }, 3000);
        
        return txId as string;
      } catch (docError) {
        console.error("Documented transaction method failed:", docError);
        
        // Try with doge_ prefix if the documented method fails
        try {
          console.log("Trying prefixed method 'doge_makeTransaction'");
          const txId = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_makeTransaction", 
                params: txParams
              },
            },
          });
          
          console.log(`Transaction sent with ID via prefixed method: ${txId}`);
          return txId as string;
        } catch (prefixError) {
          console.error("Prefixed method also failed:", prefixError);
          throw prefixError;
        }
      }
    } catch (error) {
      console.error("All transaction methods failed:", error);
      throw error;
    }
  }
}

export const snapService = SnapService.getInstance();