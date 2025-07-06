import { SNAP_ID } from "./snap-constants";
import { DEV_FEE_CONFIG } from "./developer-fee-config";
import { markDisconnection } from "../utils/connection-utils";
import { getAddressBalance, getAddressTransactions, getDrc20Tokens } from "./doge-explorer-api";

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
    // VERY SIMPLE CONNECTION APPROACH - Exactly as described in DoggyFi documentation
    const storedConnection =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (this.connected && storedConnection) {
      console.log("Already connected to MetaMask");
      
      // Add detailed connection status logging
      try {
        const { ethereum } = window;
        if (ethereum) {
          const accounts = await ethereum.request({ method: "eth_accounts" });
          console.log(`CONNECTION STATUS: Connected to Ethereum account: ${accounts[0] || 'none'}`);
          
          const snaps = await ethereum.request({ method: "wallet_getSnaps" });
          console.log("SNAP STATUS: Installed snaps:", snaps);
          console.log(`SNAP INSTALLED: ${SNAP_ID} is ${snaps && SNAP_ID in snaps ? 'installed' : 'not installed'}`);
        }
      } catch (e) {
        console.warn("Error checking detailed connection status:", e);
      }
      
      return;
    }

    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");

    try {
      console.log("Using EXACT approach from DoggyFi documentation");

      // Following documentation exactly:
      // const sdk = getSdk();
      // await sdk.connect();
      // const provider = sdk.getProvider()!;
      // await provider.request({
      //   method: "wallet_requestSnaps",
      //   params: {
      //     [snapOrigin]: {
      //       version: "0.1.10", // or whatever the current / latest version is
      //     },
      //   },
      // });

      // Translating the above pattern to our direct approach:
      
      // Step 1: Connect to MetaMask ("sdk.connect()" equivalent)
      console.log("Step 1: Connecting to MetaMask (sdk.connect equivalent)");
      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });
      
      if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
        throw new Error("MetaMask access denied - please approve the connection request");
      }
      console.log(`Connected to Ethereum account: ${accounts[0]}`);
      
      // Step 2: Request the Dogecoin snap with exact version format 
      // (exactly as in the documentation example)
      console.log("Step 2: Installing Dogecoin snap with exact version format...");
      await ethereum.request({
        method: "wallet_requestSnaps",
        params: {
          [SNAP_ID]: {
            version: "latest", // Using 'latest' since we don't pin a specific version
          },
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
        
        // Get detailed connection status
        try {
          const accounts = await ethereum.request({ method: "eth_accounts" });
          console.log(`KEEP ALIVE: Connected to Ethereum account: ${accounts[0] || 'none'}`);
        } catch (e) {
          console.warn("Error checking account in keep-alive:", e);
        }
        
        // Check snap installation status
        const snaps: any = await ethereum.request({
          method: "wallet_getSnaps",
        });
        
        console.log("KEEP ALIVE: Installed snaps:", snaps);
        console.log(`KEEP ALIVE: ${SNAP_ID} is ${snaps && SNAP_ID in snaps ? 'installed' : 'not installed'}`);
        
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
    console.log("BALANCE RETRIEVAL: Starting balance fetch sequence");
    
    // Get address for context
    const address = this.getCachedAddress() || await this.getAddress(addressIndex);
    if (!address) {
      console.error("BALANCE ERROR: No address available for balance fetch");
      return "0.00";
    }
    
    console.log(`BALANCE FETCH: Using address ${address.substring(0, 10)}... for balance fetch`);
    
    // Check cache first
    if (this.cache.balance) {
      const now = Date.now();
      const cacheAge = now - this.cache.balance.timestamp;
      
      // Use fresh cache (less than 1 minute)
      if (cacheAge < 60 * 1000) {
        console.log(`BALANCE FAST PATH: Using cached balance: ${this.cache.balance.value} DOGE`);
        return this.cache.balance.value;
      }
    }
    
    // Step 1: Try MetaMask Snap (priority method)
    console.log("BALANCE FETCH: Step 1 - Attempting MetaMask DoggyFi snap methods");
    const snapBalance = await this.getBalanceFromSnap(addressIndex);
    if (snapBalance) {
      this.cache.balance = { value: snapBalance, timestamp: Date.now() };
      localStorage.setItem("doge_cached_balance", snapBalance);
      localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
      
      window.dispatchEvent(new CustomEvent("balance_retrieved", {
        detail: { balance: snapBalance, address }
      }));
      
      return snapBalance;
    }
    
    // Step 2: Try dogeord.io API (primary fallback)
    console.log("BALANCE FETCH: Step 2 - Attempting dogeord.io API");
    const dogeordBalance = await this.getBalanceFromDogeord(address);
    if (dogeordBalance) {
      this.cache.balance = { value: dogeordBalance, timestamp: Date.now() };
      localStorage.setItem("doge_cached_balance", dogeordBalance);
      localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
      
      window.dispatchEvent(new CustomEvent("balance_retrieved", {
        detail: { balance: dogeordBalance, address }
      }));
      
      return dogeordBalance;
    }
    
    // Step 3: Try other explorer APIs (extreme fallback)
    console.log("BALANCE FETCH: Step 3 - Attempting extreme fallback APIs");
    const fallbackBalance = await this.getBalanceFromFallbackAPIs(address);
    if (fallbackBalance) {
      this.cache.balance = { value: fallbackBalance, timestamp: Date.now() };
      localStorage.setItem("doge_cached_balance", fallbackBalance);
      localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
      
      window.dispatchEvent(new CustomEvent("balance_retrieved", {
        detail: { balance: fallbackBalance, address }
      }));
      
      return fallbackBalance;
    }
    
    // Return cached balance if all live methods fail
    const cachedBalance = localStorage.getItem("doge_cached_balance");
    if (cachedBalance) {
      console.log(`BALANCE FETCH: All methods failed, using cached balance: ${cachedBalance} DOGE`);
      return cachedBalance;
    }
    
    console.log("BALANCE FETCH: All methods failed, returning zero balance");
    return "0.00000000";
  }

  /**
   * Get balance from MetaMask DoggyFi snap
   */
  private async getBalanceFromSnap(addressIndex: number = 0): Promise<string | null> {
    try {
      const { ethereum } = window;
      if (!ethereum) return null;
      
      // Check if snap is installed
      const snaps = await ethereum.request({ method: "wallet_getSnaps" });
      if (!snaps || !(SNAP_ID in snaps)) {
        console.log("SNAP BALANCE: DoggyFi snap not installed");
        return null;
      }
      
      console.log("SNAP BALANCE: Calling doge_getBalance");
      const response = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_getBalance",
            params: { addressIndex }
          }
        }
      });
      
      console.log("SNAP BALANCE: Raw response:", response);
      
      // Process response based on DoggyFi snap patterns
      if (response && typeof response === 'object') {
        // Check for balance property
        if ('balance' in response) {
          const balance = parseFloat(response.balance);
          if (!isNaN(balance)) {
            console.log(`SNAP BALANCE: Success! Retrieved balance: ${balance} DOGE`);
            return balance.toFixed(8);
          }
        }
        
        // Check for confirmed balance
        if ('confirmed' in response) {
          const balance = parseFloat(response.confirmed);
          if (!isNaN(balance)) {
            console.log(`SNAP BALANCE: Success! Retrieved confirmed balance: ${balance} DOGE`);
            return balance.toFixed(8);
          }
        }
      } else if (typeof response === 'string' || typeof response === 'number') {
        const balance = parseFloat(response.toString());
        if (!isNaN(balance)) {
          console.log(`SNAP BALANCE: Success! Retrieved balance: ${balance} DOGE`);
          return balance.toFixed(8);
        }
      }
      
      console.warn("SNAP BALANCE: Invalid response format:", response);
      return null;
    } catch (error) {
      console.warn("SNAP BALANCE: Failed:", error);
      return null;
    }
  }

  /**
   * Get balance from dogeord.io API (primary fallback)
   */
  private async getBalanceFromDogeord(address: string): Promise<string | null> {
    try {
      console.log("DOGEORD BALANCE: Fetching from dogeord.io");
      const url = `https://unspent.dogeord.io/api/v1/address/unspent/${address}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn("DOGEORD BALANCE: HTTP error:", response.status);
        return null;
      }
      
      const data = await response.json();
      console.log("DOGEORD BALANCE: Raw response:", data);
      
      if (data && data.unspent_outputs && Array.isArray(data.unspent_outputs)) {
        // Calculate total balance from unspent outputs
        let totalSatoshis = 0;
        for (const utxo of data.unspent_outputs) {
          if (utxo.value && !isNaN(parseFloat(utxo.value))) {
            totalSatoshis += parseFloat(utxo.value);
          }
        }
        
        // Convert satoshis to DOGE (1 DOGE = 100,000,000 satoshis)
        const balance = (totalSatoshis / 100000000).toFixed(8);
        console.log(`DOGEORD BALANCE: Success! Calculated balance: ${balance} DOGE`);
        return balance;
      }
      
      console.warn("DOGEORD BALANCE: Invalid response format");
      return null;
    } catch (error) {
      console.warn("DOGEORD BALANCE: Failed:", error);
      return null;
    }
  }

  /**
   * Get balance from extreme fallback APIs
   */
  private async getBalanceFromFallbackAPIs(address: string): Promise<string | null> {
    const fallbackAPIs = [
      {
        name: "ordifind",
        url: `https://api.ordifind.com/dogecoin/address/${address}/balance`,
        parser: (data: any) => {
          if (data && typeof data.balance === 'number') {
            return (data.balance / 100000000).toFixed(8);
          }
          return null;
        }
      },
      {
        name: "blockcypher",
        url: `https://api.blockcypher.com/v1/doge/main/addrs/${address}/balance`,
        parser: (data: any) => {
          if (data && typeof data.balance === 'number') {
            return (data.balance / 100000000).toFixed(8);
          }
          return null;
        }
      }
    ];
    
    for (const api of fallbackAPIs) {
      try {
        console.log(`FALLBACK BALANCE: Trying ${api.name}`);
        const response = await fetch(api.url);
        
        if (!response.ok) {
          console.warn(`FALLBACK BALANCE: ${api.name} HTTP error:`, response.status);
          continue;
        }
        
        const data = await response.json();
        const balance = api.parser(data);
        
        if (balance) {
          console.log(`FALLBACK BALANCE: Success from ${api.name}! Balance: ${balance} DOGE`);
          return balance;
        }
        
        console.warn(`FALLBACK BALANCE: ${api.name} invalid format:`, data);
      } catch (error) {
        console.warn(`FALLBACK BALANCE: ${api.name} failed:`, error);
      }
    }
    
    return null;
  }
  
  /**
   * Fetch DRC-20 token balances from a Dogecoin address
   * Priority: MetaMask snap -> dogeord.io -> ordifind/blockcypher/wonky (extreme fallback)
   * @param addressIndex The address index (default 0)
   * @returns Object containing token data
   */
  async getDrc20Balance(addressIndex: number = 0): Promise<any> {
    console.log("DRC20 RETRIEVAL: Starting DRC-20 tokens fetch sequence");
    
    // Get address for context
    const address = this.getCachedAddress() || await this.getAddress(addressIndex);
    if (!address) {
      console.error("DRC20 ERROR: No address available for DRC-20 token fetch");
      return { tokens: [] };
    }
    
    console.log(`DRC20 FETCH: Using address ${address.substring(0, 10)}... for token fetch`);
    
    // Check cache first
    if (this.cache.drc20Tokens) {
      const now = Date.now();
      const cacheAge = now - this.cache.drc20Tokens.timestamp;
      
      // Use fresh cache (less than 5 minutes for token data)
      if (cacheAge < 5 * 60 * 1000) {
        console.log(`DRC20 FAST PATH: Using cached tokens (${this.cache.drc20Tokens.value.length} tokens)`);
        return { 
          tokens: this.cache.drc20Tokens.value,
          cached: true,
          timestamp: this.cache.drc20Tokens.timestamp
        };
      }
    }
    
    // Step 1: Try MetaMask Snap (priority method)
    console.log("DRC20 FETCH: Step 1 - Attempting MetaMask DoggyFi snap methods");
    const snapTokens = await this.getDrc20TokensFromSnap(addressIndex);
    if (snapTokens) {
      this.cache.drc20Tokens = { value: snapTokens, timestamp: Date.now() };
      localStorage.setItem("doge_cached_drc20", JSON.stringify(snapTokens));
      return { tokens: snapTokens, source: "snap" };
    }
    
    // Step 2: Try dogeord.io API (primary fallback)
    console.log("DRC20 FETCH: Step 2 - Attempting dogeord.io API");
    const dogeordTokens = await this.getDrc20TokensFromDogeord(address);
    if (dogeordTokens) {
      this.cache.drc20Tokens = { value: dogeordTokens, timestamp: Date.now() };
      localStorage.setItem("doge_cached_drc20", JSON.stringify(dogeordTokens));
      return { tokens: dogeordTokens, source: "dogeord" };
    }
    
    // Step 3: Try other explorer APIs (extreme fallback)
    console.log("DRC20 FETCH: Step 3 - Attempting extreme fallback APIs");
    const fallbackTokens = await this.getDrc20TokensFromFallbackAPIs(address);
    if (fallbackTokens) {
      this.cache.drc20Tokens = { value: fallbackTokens, timestamp: Date.now() };
      localStorage.setItem("doge_cached_drc20", JSON.stringify(fallbackTokens));
      return { tokens: fallbackTokens, source: "fallback" };
    }
    
    // Return cached tokens if all live methods fail
    const cachedTokensJson = localStorage.getItem("doge_cached_drc20");
    if (cachedTokensJson) {
      try {
        const cachedTokens = JSON.parse(cachedTokensJson);
        if (Array.isArray(cachedTokens)) {
          console.log("DRC20 FETCH: All methods failed, using cached tokens");
          return { tokens: cachedTokens, source: "cache" };
        }
      } catch (e) {
        console.error("DRC20 FETCH: Error parsing cached tokens:", e);
      }
    }
    
    console.log("DRC20 FETCH: All methods failed, returning empty array");
    return { tokens: [] };
  }

  /**
   * Get DRC-20 tokens from MetaMask DoggyFi snap
   */
  private async getDrc20TokensFromSnap(addressIndex: number = 0): Promise<any[] | null> {
    try {
      const { ethereum } = window;
      if (!ethereum) return null;
      
      // Check if snap is installed
      const snaps = await ethereum.request({ method: "wallet_getSnaps" });
      if (!snaps || !(SNAP_ID in snaps)) {
        console.log("SNAP DRC20: DoggyFi snap not installed");
        return null;
      }
      
      console.log("SNAP DRC20: Calling doge_getDrc20Tokens");
      const response = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_getDrc20Tokens",
            params: { addressIndex }
          }
        }
      });
      
      console.log("SNAP DRC20: Raw response:", response);
      
      // Process response based on DoggyFi snap patterns
      if (response && typeof response === 'object') {
        // Check for data property (common pattern)
        if ('data' in response && typeof response.data === 'object') {
          // Convert object format to array format
          const tokens = [];
          for (const [ticker, tokenInfo] of Object.entries(response.data)) {
            if (typeof tokenInfo === 'object' && tokenInfo !== null) {
              tokens.push({
                ticker,
                ...tokenInfo
              });
            }
          }
          
          if (tokens.length > 0) {
            console.log(`SNAP DRC20: Success! Retrieved ${tokens.length} tokens`);
            return tokens;
          }
        }
        
        // Check if response is directly an array
        if (Array.isArray(response)) {
          console.log(`SNAP DRC20: Success! Retrieved ${response.length} tokens`);
          return response;
        }
        
        // Check for tokens property
        if ('tokens' in response && Array.isArray(response.tokens)) {
          console.log(`SNAP DRC20: Success! Retrieved ${response.tokens.length} tokens`);
          return response.tokens;
        }
      }
      
      console.warn("SNAP DRC20: Invalid response format:", response);
      return null;
    } catch (error) {
      console.warn("SNAP DRC20: Failed:", error);
      return null;
    }
  }

  /**
   * Get DRC-20 tokens from dogeord.io API (primary fallback)
   */
  private async getDrc20TokensFromDogeord(address: string): Promise<any[] | null> {
    try {
      console.log("DOGEORD DRC20: Fetching from dogeord.io");
      const url = `https://unspent.dogeord.io/api/v1/address/drc20/${address}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn("DOGEORD DRC20: HTTP error:", response.status);
        return null;
      }
      
      const data = await response.json();
      console.log("DOGEORD DRC20: Raw response:", data);
      
      if (data && Array.isArray(data.tokens)) {
        console.log(`DOGEORD DRC20: Success! Retrieved ${data.tokens.length} tokens`);
        return data.tokens;
      } else if (Array.isArray(data)) {
        console.log(`DOGEORD DRC20: Success! Retrieved ${data.length} tokens`);
        return data;
      }
      
      console.warn("DOGEORD DRC20: Invalid response format");
      return null;
    } catch (error) {
      console.warn("DOGEORD DRC20: Failed:", error);
      return null;
    }
  }

  /**
   * Get DRC-20 tokens from extreme fallback APIs
   */
  private async getDrc20TokensFromFallbackAPIs(address: string): Promise<any[] | null> {
    const fallbackAPIs = [
      {
        name: "ordifind",
        url: `https://api.ordifind.com/dogecoin/address/${address}/drc20`,
        parser: (data: any) => {
          if (data && Array.isArray(data.tokens)) {
            return data.tokens;
          } else if (Array.isArray(data)) {
            return data;
          }
          return null;
        }
      }
    ];
    
    for (const api of fallbackAPIs) {
      try {
        console.log(`FALLBACK DRC20: Trying ${api.name}`);
        const response = await fetch(api.url);
        
        if (!response.ok) {
          console.warn(`FALLBACK DRC20: ${api.name} HTTP error:`, response.status);
          continue;
        }
        
        const data = await response.json();
        const tokens = api.parser(data);
        
        if (tokens && Array.isArray(tokens)) {
          console.log(`FALLBACK DRC20: Success from ${api.name}! Retrieved ${tokens.length} tokens`);
          return tokens;
        }
        
        console.warn(`FALLBACK DRC20: ${api.name} invalid format:`, data);
      } catch (error) {
        console.warn(`FALLBACK DRC20: ${api.name} failed:`, error);
      }
    }
    
    return null;
  }

  private async refreshBalanceInBackground(addressIndex: number = 0): Promise<void> {
    // Don't await this - it runs in the background
    setTimeout(async () => {
      console.log("BACKGROUND REFRESH: Starting balance refresh in background");
      
      // Log detailed connection status at the start of the background refresh
      try {
        const { ethereum } = window;
        if (!ethereum) {
          console.log("BACKGROUND REFRESH: MetaMask not available, skipping balance refresh");
          return;
        }
        
        // Check connection status
        try {
          const accounts = await ethereum.request({ method: "eth_accounts" });
          console.log(`BACKGROUND CONNECTION STATUS: Connected to Ethereum account: ${accounts[0] || 'none'}`);
          
          const snaps = await ethereum.request({ method: "wallet_getSnaps" });
          console.log("BACKGROUND SNAP STATUS: Installed snaps:", snaps);
          console.log(`BACKGROUND SNAP INSTALLED: ${SNAP_ID} is ${snaps && SNAP_ID in snaps ? 'installed' : 'not installed'}`);
        } catch (statusError) {
          console.warn("Error checking connection status in background refresh:", statusError);
        }
        
        try {
          console.log("BACKGROUND REFRESH: Attempting balance refresh with doge_getBalance");
          const balanceResponse = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_getBalance", 
                params: { addressIndex } 
              },
            },
          });
          
          if (balanceResponse !== undefined && balanceResponse !== null) {
            let validBalance = null;
            
            // Process different response formats
            if (typeof balanceResponse === 'string') {
              const numericBalance = parseFloat(balanceResponse);
              if (!isNaN(numericBalance)) {
                validBalance = numericBalance.toFixed(8);
              }
            }
            else if (typeof balanceResponse === 'number') {
              validBalance = balanceResponse.toFixed(8);
            }
            else if (typeof balanceResponse === 'object' && balanceResponse !== null) {
              if ('balance' in balanceResponse) {
                const numericBalance = parseFloat(balanceResponse.balance);
                if (!isNaN(numericBalance)) {
                  validBalance = numericBalance.toFixed(8);
                }
              }
            }
            
            if (validBalance !== null) {
              console.log(`BACKGROUND REFRESH: Updated balance: ${validBalance} DOGE`);
              
              // Update caches without returning (since this is background)
              this.cache.balance = { value: validBalance, timestamp: Date.now() };
              localStorage.setItem("doge_cached_balance", validBalance);
              localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
              
              // Dispatch event for UI updates
              window.dispatchEvent(new CustomEvent("balance_retrieved", {
                detail: { balance: validBalance, address: this.getCachedAddress() }
              }));
              
              console.log("BACKGROUND REFRESH: Successfully refreshed balance in background");
            }
          }
        } catch (error) {
          console.log("BACKGROUND REFRESH: Balance refresh via snap failed:", error);
          console.log("BACKGROUND REFRESH: Trying explorer API as fallback");
          
          // Get current address if available
          const address = this.getCachedAddress();
          
          if (address) {
            try {
              // Try the explorer API as a fallback
              const explorerBalance = await getAddressBalance(address);
              
              if (explorerBalance) {
                console.log(`BACKGROUND REFRESH: Success from explorer API! Balance: ${explorerBalance} DOGE`);
                
                // Update caches with explorer balance
                this.cache.balance = { value: explorerBalance, timestamp: Date.now() };
                localStorage.setItem("doge_cached_balance", explorerBalance);
                localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
                
                // Dispatch event for UI updates
                window.dispatchEvent(new CustomEvent("balance_retrieved", {
                  detail: { balance: explorerBalance, address: address }
                }));
                
                return; // Exit early on success
              }
            } catch (explorerError) {
              console.error("BACKGROUND REFRESH: Explorer API also failed:", explorerError);
            }
          }
          
          // If we get here, both snap methods and explorer API failed
          console.log("BACKGROUND REFRESH: All balance methods failed, setting balance to zero");
          
          // Set zero balance as last resort
          const zeroBalance = "0.00000000";
          
          // Update caches without returning (since this is background)
          this.cache.balance = { value: zeroBalance, timestamp: Date.now() };
          localStorage.setItem("doge_cached_balance", zeroBalance);
          localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
          
          // Dispatch event for UI updates if we have an address
          if (address) {
            window.dispatchEvent(new CustomEvent("balance_retrieved", {
              detail: { balance: zeroBalance, address: address }
            }));
          }
        }
      } catch (err) {
        console.log("BACKGROUND REFRESH: Unexpected error in background refresh:", err);
      }
    }, 3000); // Wait 3 seconds before trying a background refresh
  }

  async getTransactions(addressIndex: number = 0): Promise<any[]> {
    console.log("TRANSACTION FETCH: Starting transaction fetch sequence");
    
    // Get address for context
    const address = this.getCachedAddress() || await this.getAddress(addressIndex);
    if (!address) {
      console.error("TRANSACTION ERROR: No address available for transaction fetch");
      return [];
    }
    
    console.log(`TRANSACTION FETCH: Using address ${address.substring(0, 10)}... for transaction fetch`);
    
    // Check cache first
    if (this.cache.transactions) {
      const now = Date.now();
      const cacheAge = now - this.cache.transactions.timestamp;
      
      // Use fresh cache (less than 10 minutes for transaction data)
      if (cacheAge < 10 * 60 * 1000) {
        console.log(`TRANSACTION FAST PATH: Using cached transactions (${this.cache.transactions.value.length} transactions)`);
        return this.cache.transactions.value;
      }
    }
    
    // Step 1: Try MetaMask Snap (priority method)
    console.log("TRANSACTION FETCH: Step 1 - Attempting MetaMask DoggyFi snap methods");
    const snapTransactions = await this.getTransactionsFromSnap(addressIndex);
    if (snapTransactions) {
      this.cache.transactions = { value: snapTransactions, timestamp: Date.now() };
      localStorage.setItem("doge_cached_transactions", JSON.stringify(snapTransactions));
      return snapTransactions;
    }
    
    // Step 2: Try dogeord.io API (primary fallback)
    console.log("TRANSACTION FETCH: Step 2 - Attempting dogeord.io API");
    const dogeordTransactions = await this.getTransactionsFromDogeord(address);
    if (dogeordTransactions) {
      this.cache.transactions = { value: dogeordTransactions, timestamp: Date.now() };
      localStorage.setItem("doge_cached_transactions", JSON.stringify(dogeordTransactions));
      return dogeordTransactions;
    }
    
    // Step 3: Try other explorer APIs (extreme fallback)
    console.log("TRANSACTION FETCH: Step 3 - Attempting extreme fallback APIs");
    const fallbackTransactions = await this.getTransactionsFromFallbackAPIs(address);
    if (fallbackTransactions) {
      this.cache.transactions = { value: fallbackTransactions, timestamp: Date.now() };
      localStorage.setItem("doge_cached_transactions", JSON.stringify(fallbackTransactions));
      return fallbackTransactions;
    }
    
    // Return cached transactions if all live methods fail
    const cachedTransactionsJson = localStorage.getItem("doge_cached_transactions");
    if (cachedTransactionsJson) {
      try {
        const cachedTransactions = JSON.parse(cachedTransactionsJson);
        if (Array.isArray(cachedTransactions)) {
          console.log("TRANSACTION FETCH: All methods failed, using cached transactions");
          return cachedTransactions;
        }
      } catch (e) {
        console.error("TRANSACTION FETCH: Error parsing cached transactions:", e);
      }
    }
    
    console.log("TRANSACTION FETCH: All methods failed, returning empty array");
    return [];
  }

  /**
   * Get transactions from MetaMask DoggyFi snap
   */
  private async getTransactionsFromSnap(addressIndex: number = 0): Promise<any[] | null> {
    try {
      const { ethereum } = window;
      if (!ethereum) return null;
      
      // Check if snap is installed
      const snaps = await ethereum.request({ method: "wallet_getSnaps" });
      if (!snaps || !(SNAP_ID in snaps)) {
        console.log("SNAP TRANSACTIONS: DoggyFi snap not installed");
        return null;
      }
      
      console.log("SNAP TRANSACTIONS: Calling doge_getTransactions");
      const response = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_getTransactions",
            params: { addressIndex }
          }
        }
      });
      
      console.log("SNAP TRANSACTIONS: Raw response:", response);
      
      // Process response based on DoggyFi snap patterns
      if (response && Array.isArray(response)) {
        console.log(`SNAP TRANSACTIONS: Success! Retrieved ${response.length} transactions`);
        return response;
      } else if (response && typeof response === 'object') {
        // Check for transactions property
        if ('transactions' in response && Array.isArray(response.transactions)) {
          console.log(`SNAP TRANSACTIONS: Success! Retrieved ${response.transactions.length} transactions`);
          return response.transactions;
        }
        
        // Check for data property
        if ('data' in response && Array.isArray(response.data)) {
          console.log(`SNAP TRANSACTIONS: Success! Retrieved ${response.data.length} transactions`);
          return response.data;
        }
      }
      
      console.warn("SNAP TRANSACTIONS: Invalid response format:", response);
      return null;
    } catch (error) {
      console.warn("SNAP TRANSACTIONS: Failed:", error);
      return null;
    }
  }

  /**
   * Get transactions from dogeord.io API (primary fallback)
   */
  private async getTransactionsFromDogeord(address: string): Promise<any[] | null> {
    try {
      console.log("DOGEORD TRANSACTIONS: Fetching from dogeord.io");
      const url = `https://unspent.dogeord.io/api/v1/address/transactions/${address}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn("DOGEORD TRANSACTIONS: HTTP error:", response.status);
        return null;
      }
      
      const data = await response.json();
      console.log("DOGEORD TRANSACTIONS: Raw response:", data);
      
      if (data && Array.isArray(data.transactions)) {
        console.log(`DOGEORD TRANSACTIONS: Success! Retrieved ${data.transactions.length} transactions`);
        return data.transactions;
      } else if (Array.isArray(data)) {
        console.log(`DOGEORD TRANSACTIONS: Success! Retrieved ${data.length} transactions`);
        return data;
      }
      
      console.warn("DOGEORD TRANSACTIONS: Invalid response format");
      return null;
    } catch (error) {
      console.warn("DOGEORD TRANSACTIONS: Failed:", error);
      return null;
    }
  }

  /**
   * Get transactions from extreme fallback APIs
   */
  private async getTransactionsFromFallbackAPIs(address: string): Promise<any[] | null> {
    const fallbackAPIs = [
      {
        name: "ordifind",
        url: `https://api.ordifind.com/dogecoin/address/${address}/transactions`,
        parser: (data: any) => {
          if (data && Array.isArray(data.transactions)) {
            return data.transactions;
          } else if (Array.isArray(data)) {
            return data;
          }
          return null;
        }
      },
      {
        name: "blockcypher",
        url: `https://api.blockcypher.com/v1/doge/main/addrs/${address}/full?limit=50`,
        parser: (data: any) => {
          if (data && Array.isArray(data.txs)) {
            // Transform BlockCypher format to our standard format
            return data.txs.map((tx: any) => ({
              txid: tx.hash,
              confirmations: tx.confirmations || 0,
              value: tx.total || 0,
              time: tx.confirmed ? new Date(tx.confirmed).getTime() / 1000 : Date.now() / 1000,
              block: tx.block_height || null
            }));
          }
          return null;
        }
      }
    ];
    
    for (const api of fallbackAPIs) {
      try {
        console.log(`FALLBACK TRANSACTIONS: Trying ${api.name}`);
        const response = await fetch(api.url);
        
        if (!response.ok) {
          console.warn(`FALLBACK TRANSACTIONS: ${api.name} HTTP error:`, response.status);
          continue;
        }
        
        const data = await response.json();
        const transactions = api.parser(data);
        
        if (transactions && Array.isArray(transactions)) {
          console.log(`FALLBACK TRANSACTIONS: Success from ${api.name}! Retrieved ${transactions.length} transactions`);
          return transactions;
        }
        
        console.warn(`FALLBACK TRANSACTIONS: ${api.name} invalid format:`, data);
      } catch (error) {
        console.warn(`FALLBACK TRANSACTIONS: ${api.name} failed:`, error);
      }
    }
    
    return null;
  }

  /**
   * Get Doginals/NFT inscriptions for the connected account
   * Priority: MetaMask snap -> dogeord.io -> ordifind/blockcypher/wonky (extreme fallback)
   * @returns The inscription/NFT data or an empty array if not available
   */
  async getInscriptions(): Promise<any[]> {
    console.log("INSCRIPTIONS RETRIEVAL: Starting inscriptions fetch sequence");
    
    // Get address for context
    const address = this.getCachedAddress();
    if (!address) {
      console.error("INSCRIPTIONS ERROR: No address available for inscriptions fetch");
      return [];
    }
    
    console.log(`INSCRIPTIONS FETCH: Using address ${address.substring(0, 10)}... for inscriptions fetch`);
    
    // Check cache first (inscriptions are relatively static, so longer cache is OK)
    if (this.cache.inscriptions) {
      const now = Date.now();
      const cacheAge = now - this.cache.inscriptions.timestamp;
      
      // Use fresh cache (less than 15 minutes for inscription data)
      if (cacheAge < 15 * 60 * 1000) {
        console.log(`INSCRIPTIONS FAST PATH: Using cached inscriptions (${this.cache.inscriptions.value.length} inscriptions)`);
        return this.cache.inscriptions.value;
      }
    }
    
    // Step 1: Try MetaMask Snap (priority method)
    console.log("INSCRIPTIONS FETCH: Step 1 - Attempting MetaMask DoggyFi snap methods");
    const snapInscriptions = await this.getInscriptionsFromSnap();
    if (snapInscriptions) {
      this.cache.inscriptions = { value: snapInscriptions, timestamp: Date.now() };
      localStorage.setItem("doge_cached_inscriptions", JSON.stringify(snapInscriptions));
      return snapInscriptions;
    }
    
    // Step 2: Try dogeord.io API (primary fallback)
    console.log("INSCRIPTIONS FETCH: Step 2 - Attempting dogeord.io API");
    const dogeordInscriptions = await this.getInscriptionsFromDogeord(address);
    if (dogeordInscriptions) {
      this.cache.inscriptions = { value: dogeordInscriptions, timestamp: Date.now() };
      localStorage.setItem("doge_cached_inscriptions", JSON.stringify(dogeordInscriptions));
      return dogeordInscriptions;
    }
    
    // Step 3: Try other explorer APIs (extreme fallback)
    console.log("INSCRIPTIONS FETCH: Step 3 - Attempting extreme fallback APIs");
    const fallbackInscriptions = await this.getInscriptionsFromFallbackAPIs(address);
    if (fallbackInscriptions) {
      this.cache.inscriptions = { value: fallbackInscriptions, timestamp: Date.now() };
      localStorage.setItem("doge_cached_inscriptions", JSON.stringify(fallbackInscriptions));
      return fallbackInscriptions;
    }
    
    // Return cached inscriptions if all live methods fail
    const cachedInscriptionsJson = localStorage.getItem("doge_cached_inscriptions");
    if (cachedInscriptionsJson) {
      try {
        const cachedInscriptions = JSON.parse(cachedInscriptionsJson);
        if (Array.isArray(cachedInscriptions)) {
          console.log("INSCRIPTIONS FETCH: All methods failed, using cached inscriptions");
          return cachedInscriptions;
        }
      } catch (e) {
        console.error("INSCRIPTIONS FETCH: Error parsing cached inscriptions:", e);
      }
    }
    
    console.log("INSCRIPTIONS FETCH: All methods failed, returning empty array");
    return [];
  }

  /**
   * Get inscriptions from MetaMask DoggyFi snap
   */
  private async getInscriptionsFromSnap(): Promise<any[] | null> {
    try {
      const { ethereum } = window;
      if (!ethereum) return null;
      
      // Check if snap is installed
      const snaps = await ethereum.request({ method: "wallet_getSnaps" });
      if (!snaps || !(SNAP_ID in snaps)) {
        console.log("SNAP INSCRIPTIONS: DoggyFi snap not installed");
        return null;
      }
      
      console.log("SNAP INSCRIPTIONS: Calling doge_getInscriptions");
      const response = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_getInscriptions",
            params: { addressIndex: 0 }
          }
        }
      });
      
      console.log("SNAP INSCRIPTIONS: Raw response:", response);
      
      // Process response based on DoggyFi snap patterns
      if (response && Array.isArray(response)) {
        console.log(`SNAP INSCRIPTIONS: Success! Retrieved ${response.length} inscriptions`);
        return response;
      } else if (response && typeof response === 'object') {
        // Check for inscriptions property
        if ('inscriptions' in response && Array.isArray(response.inscriptions)) {
          console.log(`SNAP INSCRIPTIONS: Success! Retrieved ${response.inscriptions.length} inscriptions`);
          return response.inscriptions;
        }
        
        // Check for data property
        if ('data' in response && Array.isArray(response.data)) {
          console.log(`SNAP INSCRIPTIONS: Success! Retrieved ${response.data.length} inscriptions`);
          return response.data;
        }
      }
      
      console.warn("SNAP INSCRIPTIONS: Invalid response format:", response);
      return null;
    } catch (error) {
      console.warn("SNAP INSCRIPTIONS: Failed:", error);
      return null;
    }
  }

  /**
   * Get inscriptions from dogeord.io API (primary fallback)
   */
  private async getInscriptionsFromDogeord(address: string): Promise<any[] | null> {
    try {
      console.log("DOGEORD INSCRIPTIONS: Fetching from dogeord.io");
      const url = `https://unspent.dogeord.io/api/v1/address/inscriptions/${address}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn("DOGEORD INSCRIPTIONS: HTTP error:", response.status);
        return null;
      }
      
      const data = await response.json();
      console.log("DOGEORD INSCRIPTIONS: Raw response:", data);
      
      if (data && Array.isArray(data.inscriptions)) {
        console.log(`DOGEORD INSCRIPTIONS: Success! Retrieved ${data.inscriptions.length} inscriptions`);
        return data.inscriptions;
      } else if (Array.isArray(data)) {
        console.log(`DOGEORD INSCRIPTIONS: Success! Retrieved ${data.length} inscriptions`);
        return data;
      }
      
      console.warn("DOGEORD INSCRIPTIONS: Invalid response format");
      return null;
    } catch (error) {
      console.warn("DOGEORD INSCRIPTIONS: Failed:", error);
      return null;
    }
  }

  /**
   * Get inscriptions from extreme fallback APIs
   */
  private async getInscriptionsFromFallbackAPIs(address: string): Promise<any[] | null> {
    const fallbackAPIs = [
      {
        name: "ordifind",
        url: `https://api.ordifind.com/dogecoin/address/${address}/inscriptions`,
        parser: (data: any) => {
          if (data && Array.isArray(data.inscriptions)) {
            return data.inscriptions;
          } else if (Array.isArray(data)) {
            return data;
          }
          return null;
        }
      }
    ];
    
    for (const api of fallbackAPIs) {
      try {
        console.log(`FALLBACK INSCRIPTIONS: Trying ${api.name}`);
        const response = await fetch(api.url);
        
        if (!response.ok) {
          console.warn(`FALLBACK INSCRIPTIONS: ${api.name} HTTP error:`, response.status);
          continue;
        }
        
        const data = await response.json();
        const inscriptions = api.parser(data);
        
        if (inscriptions && Array.isArray(inscriptions)) {
          console.log(`FALLBACK INSCRIPTIONS: Success from ${api.name}! Retrieved ${inscriptions.length} inscriptions`);
          return inscriptions;
        }
        
        console.warn(`FALLBACK INSCRIPTIONS: ${api.name} invalid format:`, data);
      } catch (error) {
        console.warn(`FALLBACK INSCRIPTIONS: ${api.name} failed:`, error);
      }
    }
    
    return null;
  }

  /**
   * Get Dune token balances for the connected account
   * Priority: MetaMask snap -> dogeord.io -> ordifind/blockcypher/wonky (extreme fallback)
   * @returns The Dune token balances or an empty array if not available
   */
  async getDuneBalancesForAccount(): Promise<any[]> {
    console.log("DUNES RETRIEVAL: Starting Dunes tokens fetch sequence");
    
    // Get address for context
    const address = this.getCachedAddress();
    if (!address) {
      console.error("DUNES ERROR: No address available for Dunes fetch");
      return [];
    }
    
    console.log(`DUNES FETCH: Using address ${address.substring(0, 10)}... for Dunes fetch`);
    
    // Check cache first
    if (this.cache.duneBalances) {
      const now = Date.now();
      const cacheAge = now - this.cache.duneBalances.timestamp;
      
      // Use fresh cache (less than 5 minutes for dune data)
      if (cacheAge < 5 * 60 * 1000) {
        console.log(`DUNES FAST PATH: Using cached dunes (${Object.keys(this.cache.duneBalances.value).length} dunes)`);
        return this.convertDuneObjectToArray(this.cache.duneBalances.value);
      }
    }
    
    // Step 1: Try MetaMask Snap (priority method)
    console.log("DUNES FETCH: Step 1 - Attempting MetaMask DoggyFi snap methods");
    const snapDunes = await this.getDunesFromSnap();
    if (snapDunes) {
      this.cache.duneBalances = { value: snapDunes, timestamp: Date.now() };
      localStorage.setItem("doge_cached_dunes", JSON.stringify(snapDunes));
      return this.convertDuneObjectToArray(snapDunes);
    }
    
    // Step 2: Try dogeord.io API (primary fallback)
    console.log("DUNES FETCH: Step 2 - Attempting dogeord.io API");
    const dogeordDunes = await this.getDunesFromDogeord(address);
    if (dogeordDunes) {
      this.cache.duneBalances = { value: dogeordDunes, timestamp: Date.now() };
      localStorage.setItem("doge_cached_dunes", JSON.stringify(dogeordDunes));
      return this.convertDuneObjectToArray(dogeordDunes);
    }
    
    // Step 3: Try other explorer APIs (extreme fallback)
    console.log("DUNES FETCH: Step 3 - Attempting extreme fallback APIs");
    const fallbackDunes = await this.getDunesFromFallbackAPIs(address);
    if (fallbackDunes) {
      this.cache.duneBalances = { value: fallbackDunes, timestamp: Date.now() };
      localStorage.setItem("doge_cached_dunes", JSON.stringify(fallbackDunes));
      return this.convertDuneObjectToArray(fallbackDunes);
    }
    
    // Return cached dunes if all live methods fail
    const cachedDunesJson = localStorage.getItem("doge_cached_dunes");
    if (cachedDunesJson) {
      try {
        const cachedDunes = JSON.parse(cachedDunesJson);
        console.log("DUNES FETCH: All methods failed, using cached dunes");
        return this.convertDuneObjectToArray(cachedDunes);
      } catch (e) {
        console.error("DUNES FETCH: Error parsing cached dunes:", e);
      }
    }
    
    console.log("DUNES FETCH: All methods failed, returning empty array");
    return [];
  }

  /**
   * Get Dunes from MetaMask DoggyFi snap
   */
  private async getDunesFromSnap(): Promise<any | null> {
    try {
      const { ethereum } = window;
      if (!ethereum) return null;
      
      // Check if snap is installed
      const snaps = await ethereum.request({ method: "wallet_getSnaps" });
      if (!snaps || !(SNAP_ID in snaps)) {
        console.log("SNAP DUNES: DoggyFi snap not installed");
        return null;
      }
      
      console.log("SNAP DUNES: Calling doge_getDuneBalances");
      const response = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_getDuneBalances",
            params: { addressIndex: 0 }
          }
        }
      });
      
      console.log("SNAP DUNES: Raw response:", response);
      
      // Process response based on DoggyFi snap patterns
      if (response && typeof response === 'object') {
        // Check for data property (common pattern)
        if ('data' in response && typeof response.data === 'object') {
          console.log(`SNAP DUNES: Success! Retrieved ${Object.keys(response.data).length} dunes`);
          return response.data;
        }
        
        // Check if response is directly an object with dune data
        if (Object.keys(response).length > 0) {
          console.log(`SNAP DUNES: Success! Retrieved ${Object.keys(response).length} dunes`);
          return response;
        }
      }
      
      console.warn("SNAP DUNES: Invalid response format:", response);
      return null;
    } catch (error) {
      console.warn("SNAP DUNES: Failed:", error);
      return null;
    }
  }

  /**
   * Get Dunes from dogeord.io API (primary fallback)
   */
  private async getDunesFromDogeord(address: string): Promise<any | null> {
    try {
      console.log("DOGEORD DUNES: Fetching from dogeord.io");
      const url = `https://unspent.dogeord.io/api/v1/address/dunes/${address}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn("DOGEORD DUNES: HTTP error:", response.status);
        return null;
      }
      
      const data = await response.json();
      console.log("DOGEORD DUNES: Raw response:", data);
      
      if (data && typeof data === 'object') {
        if ('data' in data) {
          console.log(`DOGEORD DUNES: Success! Retrieved ${Object.keys(data.data).length} dunes`);
          return data.data;
        } else if (Object.keys(data).length > 0) {
          console.log(`DOGEORD DUNES: Success! Retrieved ${Object.keys(data).length} dunes`);
          return data;
        }
      }
      
      console.warn("DOGEORD DUNES: Invalid response format");
      return null;
    } catch (error) {
      console.warn("DOGEORD DUNES: Failed:", error);
      return null;
    }
  }

  /**
   * Get Dunes from extreme fallback APIs
   */
  private async getDunesFromFallbackAPIs(address: string): Promise<any | null> {
    const fallbackAPIs = [
      {
        name: "ordifind",
        url: `https://api.ordifind.com/dogecoin/address/${address}/dunes`,
        parser: (data: any) => {
          if (data && typeof data === 'object') {
            if ('data' in data) {
              return data.data;
            } else if (Object.keys(data).length > 0) {
              return data;
            }
          }
          return null;
        }
      }
    ];
    
    for (const api of fallbackAPIs) {
      try {
        console.log(`FALLBACK DUNES: Trying ${api.name}`);
        const response = await fetch(api.url);
        
        if (!response.ok) {
          console.warn(`FALLBACK DUNES: ${api.name} HTTP error:`, response.status);
          continue;
        }
        
        const data = await response.json();
        const dunes = api.parser(data);
        
        if (dunes && typeof dunes === 'object' && Object.keys(dunes).length > 0) {
          console.log(`FALLBACK DUNES: Success from ${api.name}! Retrieved ${Object.keys(dunes).length} dunes`);
          return dunes;
        }
        
        console.warn(`FALLBACK DUNES: ${api.name} invalid format:`, data);
      } catch (error) {
        console.warn(`FALLBACK DUNES: ${api.name} failed:`, error);
      }
    }
    
    return null;
  }

  /**
   * Convert Dune object format to array format for UI consumption
   */
  private convertDuneObjectToArray(duneData: any): any[] {
    if (!duneData || typeof duneData !== 'object') return [];
    
    return Object.entries(duneData).map(([duneName, amount]) => ({
      name: duneName,
      amount: amount,
      displayName: duneName.replace(/([A-Z])/g, ' $1').trim() // Add spaces before capital letters
    }));
  }

  /**
   * Alias for makeTransaction for compatibility
   */
  async sendTransaction(toAddress: string, amountInSatoshi: number): Promise<string> {
    return this.makeTransaction({ toAddress, amountInSatoshi });
  }

  async makeTransaction(params: { 
    addressIndex?: number; 
    toAddress: string; 
    amountInSatoshi: number; 
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");
    
    // Since we know transaction methods are failing like other methods,
    // display an appropriate error to the user
    throw new Error(
      "Transaction functionality is currently unavailable. The Dogecoin snap API has implementation issues. " +
      "You can view your address successfully, but sending transactions is not working in the current version."
    );
    
    // The following code is preserved but will never execute due to the throw above
    // This keeps the implementation ready for when the API is fixed
    /*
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
    */
  }
}

export const snapService = SnapService.getInstance();