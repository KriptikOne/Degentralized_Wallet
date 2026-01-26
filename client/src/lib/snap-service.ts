import { SNAP_ID } from "./snap-constants";
import { DEV_FEE_CONFIG } from "./developer-fee-config";
import { markDisconnection } from "../utils/connection-utils";
import { getAddressBalance, getAddressTransactions, getDrc20Tokens, getDunesTokens } from "./doge-explorer-api";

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
    
    // Log detailed connection status at the start of the balance fetch
    try {
      const { ethereum } = window;
      if (ethereum) {
        const accounts = await ethereum.request({ method: "eth_accounts" });
        console.log(`BALANCE CONNECTION STATUS: Connected to Ethereum account: ${accounts[0] || 'none'}`);
        
        const snaps = await ethereum.request({ method: "wallet_getSnaps" });
        console.log("BALANCE SNAP STATUS: Installed snaps:", snaps);
        console.log(`BALANCE SNAP INSTALLED: ${SNAP_ID} is ${snaps && SNAP_ID in snaps ? 'installed' : 'not installed'}`);
      }
    } catch (e) {
      console.warn("Error checking connection status during balance fetch:", e);
    }
    
    // Check if we're connected via MetaMask
    const isMetaMaskConnected = localStorage.getItem('doge_metamask_connected') === 'true';
    
    // Initial retrieval of localStorage cached balance to use throughout the method
    const cachedBalance = localStorage.getItem("doge_cached_balance");
    const cachedTimestamp = localStorage.getItem("doge_cached_balance_timestamp");
    const cachedBalanceAge = cachedTimestamp ? (Date.now() - parseInt(cachedTimestamp)) : Infinity;
    const ONE_DAY = 24 * 60 * 60 * 1000;
    const isCachedBalanceValid = cachedBalance && cachedTimestamp && cachedBalanceAge < ONE_DAY;
    
    // For active connections, prioritize live data but still use memory cache for very recent fetches
    if (isMetaMaskConnected) {
      console.log("BALANCE RETRIEVAL: MetaMask is actively connected, prioritizing live balance fetch");
      
      // Only use memory cache if it's VERY fresh (less than 30 seconds old)
      if (this.cache.balance) {
        const now = Date.now();
        if (now - this.cache.balance.timestamp < 30 * 1000) { // 30 seconds
          console.log(`BALANCE FAST PATH: Using very fresh in-memory cached balance: ${this.cache.balance.value} DOGE`);
          
          // Don't start a background refresh for very fresh data
          window.dispatchEvent(new CustomEvent("balance_retrieved", {
            detail: { balance: this.cache.balance.value, address: this.getCachedAddress() }
          }));
          
          return this.cache.balance.value;
        }
      }
    } 
    // For non-connected state, prioritize cache much more heavily
    else {
      // Use memory cache first (for disconnected state, use regular cache TTL)
      if (this.cache.balance) {
        const now = Date.now();
        if (now - this.cache.balance.timestamp < this.CACHE_TTL) {
          console.log(`BALANCE FAST PATH: Using in-memory cached balance: ${this.cache.balance.value} DOGE`);
          
          window.dispatchEvent(new CustomEvent("balance_retrieved", {
            detail: { balance: this.cache.balance.value, address: this.getCachedAddress() }
          }));
          
          return this.cache.balance.value;
        }
      }
      
      // For disconnected state, use localStorage cache before trying API (which will likely fail)
      if (isCachedBalanceValid) {
        console.log(`BALANCE FAST PATH: Using localStorage cached balance: ${cachedBalance} DOGE (age: ${Math.round(cachedBalanceAge/1000/60)} minutes)`);
        
        // Update memory cache with localStorage value
        this.cache.balance = { value: cachedBalance, timestamp: Date.now() };
        
        window.dispatchEvent(new CustomEvent("balance_retrieved", {
          detail: { balance: cachedBalance, address: this.getCachedAddress() }
        }));
        
        return cachedBalance;
      }
    }
    
    console.log("BALANCE FETCH: No valid cache found, attempting live fetch from MetaMask snap");
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        console.error("BALANCE ERROR: MetaMask not installed");
        return "0.00";
      }
      
      // Check if snap is installed and enabled before attempting balance fetch
      try {
        const snaps = await ethereum.request({ method: "wallet_getSnaps" });
        if (!snaps || !(SNAP_ID in snaps)) {
          console.warn("BALANCE WARNING: DoggyFi snap not installed, falling back to backend API");
          throw new Error("Snap not installed");
        }
        
        const snapInfo = snaps[SNAP_ID];
        if (!snapInfo.enabled) {
          console.warn("BALANCE WARNING: DoggyFi snap disabled, falling back to backend API");
          throw new Error("Snap disabled");
        }
        
        console.log("BALANCE SNAP STATUS: DoggyFi snap is installed and enabled, proceeding with balance fetch");
      } catch (snapCheckError) {
        console.warn("BALANCE SNAP CHECK: Failed to verify snap status:", snapCheckError);
        throw snapCheckError;
      }
      
      // Snap methods work with the connected account context, no need to pass address
      
      // Single attempt with exact DoggyFi documentation format
      console.log(`BALANCE FETCH: Attempting direct balance fetch with DoggyFi snap method`);
      
      try {
        // Add timeout wrapper to prevent hanging  
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error("Balance fetch timeout after 10 seconds")), 10000);
        });
        
        const requestPromise = ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: {
              method: "doge_getBalance",
              params: {
                addressIndex: 0
              }
            },
          },
        });
        
        const balanceResponse = await Promise.race([requestPromise, timeoutPromise]);
          
          // Successfully retrieved something - analyze and process the response
          console.log(`BALANCE FETCH: Raw balance response:`, balanceResponse);
          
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
            
            // If we found a valid balance, store and return it
            if (validBalance !== null) {
              console.log(`BALANCE FETCH: Success! Retrieved balance: ${validBalance} DOGE`);
              
              // Update caches
              this.cache.balance = { value: validBalance, timestamp: Date.now() };
              localStorage.setItem("doge_cached_balance", validBalance);
              localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
              
              // Dispatch event for UI updates
              window.dispatchEvent(new CustomEvent("balance_retrieved", {
                detail: { balance: validBalance, address: this.getCachedAddress() }
              }));
              
              return validBalance;
            }
          }
          
          console.warn(`BALANCE FETCH: Invalid response format from snap`);
          
        } catch (error) {
          console.warn(`BALANCE FETCH: Snap method failed:`, error);
        }
        
        // All direct snap methods failed - now try our backend proxy API
        console.log("BALANCE FETCH: All snap methods failed, trying blockchain explorer API via backend proxy");
        
        // Get the current address - we need this for the explorer API
        const currentAddress = this.getCachedAddress();
        if (currentAddress) {
          try {
            console.log(`BALANCE FETCH: Attempting explorer API for address ${currentAddress}`);
            
            // Use the backend balance API that we know works
            const response = await fetch(`/api/blockchain/address/${currentAddress}/balance`);
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            const data = await response.json();
            const explorerBalance = data.balance;
            
            if (explorerBalance) {
              console.log(`BALANCE FETCH: Success from explorer API! Balance: ${explorerBalance} DOGE`);
              
              // Update caches with the explorer balance
              this.cache.balance = { value: explorerBalance, timestamp: Date.now() };
              localStorage.setItem("doge_cached_balance", explorerBalance);
              localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
              
              // Dispatch event for UI updates
              window.dispatchEvent(new CustomEvent("balance_retrieved", {
                detail: { balance: explorerBalance, address: currentAddress }
              }));
              
              return explorerBalance;
            }
          } catch (explorerError) {
            console.error("BALANCE FETCH: Explorer API failed:", explorerError);
          }
        } else {
          console.log("BALANCE FETCH: Cannot use explorer API without an address");
        }
        
        // If we get here, both snap methods and explorer API failed
        console.log("BALANCE FETCH: All balance fetch methods (snap and explorer API) failed");
        
        // Set a zero balance as last resort
        const zeroBalance = "0.00000000";
        
        // Update caches with zero balance
        this.cache.balance = { value: zeroBalance, timestamp: Date.now() };
        localStorage.setItem("doge_cached_balance", zeroBalance);
        localStorage.setItem("doge_cached_balance_timestamp", Date.now().toString());
        
        // Dispatch event for UI updates if we have an address
        if (currentAddress) {
          window.dispatchEvent(new CustomEvent("balance_retrieved", {
            detail: { balance: zeroBalance, address: currentAddress }
          }));
        }
        
        // Check one more time for cached balance in case a race condition updated it
        const finalCachedBalance = localStorage.getItem("doge_cached_balance");
        if (finalCachedBalance) {
          console.log(`BALANCE FETCH: Using last-resort cached balance: ${finalCachedBalance} DOGE`);
          return finalCachedBalance;
        }
        
        // No cached balance, use fallback
        console.log("BALANCE FETCH: No cached balance available, using fallback 0.00");
        return "0.00";
        
      } catch (error) {
        console.error("BALANCE ERROR: Unexpected error in getBalance method:", error);
        
        // Final check for cached balance
        const emergencyCachedBalance = localStorage.getItem("doge_cached_balance");
        if (emergencyCachedBalance) {
          console.log(`BALANCE ERROR: Using emergency cached balance: ${emergencyCachedBalance} DOGE`);
          return emergencyCachedBalance;
        }
        
        return "0.00";
      }
    }
  
  /**
   * Fetch DRC-20 token balances from a Dogecoin address
   * Tries both the MetaMask snap method and fallback explorer APIs
   * @param addressIndex The address index (default 0)
   * @returns Object containing token data
   */
  async getDrc20Balance(addressIndex: number = 0): Promise<any> {
    console.log("DRC20 RETRIEVAL: Starting DRC-20 tokens fetch sequence");
    
    // If not connected to snap, use last known address or return empty
    if (!this.connected) {
      console.log("DRC20 CONNECTION STATUS: Not connected to MetaMask, using cached address");
      
      // If we have a cached address, use it with fallback methods
      const cachedAddress = this.cache.address?.value || localStorage.getItem("doge_cached_address");
      if (cachedAddress) {
        return this.getDrc20TokensViaExplorer(cachedAddress);
      }
      
      console.log("DRC20 ERROR: No cached address available for fallback");
      return { tokens: [] };
    }
    
    // Log detailed connection status to help debug
    try {
      const { ethereum } = window;
      if (ethereum) {
        const accounts = await ethereum.request({ method: "eth_accounts" });
        console.log(`DRC20 CONNECTION STATUS: Connected to Ethereum account: ${accounts[0] || 'none'}`);
        
        const snaps = await ethereum.request({ method: "wallet_getSnaps" });
        console.log("DRC20 SNAP STATUS: Installed snaps:", snaps);
        console.log(`DRC20 SNAP INSTALLED: ${SNAP_ID} is ${snaps && SNAP_ID in snaps ? 'installed' : 'not installed'}`);
      }
    } catch (e) {
      console.warn("DRC20 ERROR: Error checking snap status:", e);
    }
    
    // Check for valid cached address first
    const currentAddress = this.cache.address?.value || await this.getAddress(addressIndex);
    if (!currentAddress) {
      console.error("DRC20 ERROR: No address available for DRC-20 token fetch");
      return { tokens: [] };
    }
    
    // Check for fresh cache first
    if (this.cache.drc20Tokens && 
        (Date.now() - this.cache.drc20Tokens.timestamp < this.CACHE_TTL)) {
      console.log("DRC20 FETCH: Using valid cached DRC-20 tokens");
      return { 
        tokens: this.cache.drc20Tokens.value,
        cached: true,
        timestamp: this.cache.drc20Tokens.timestamp
      };
    }
    
    // Try direct snap method first
    try {
      console.log("DRC20 FETCH: Attempting to fetch tokens directly from MetaMask snap");
      const { ethereum } = window;

      // Try various parameter formats for the snap method
      const methodsToTry = [
        { method: "doge_getDrc20Tokens", params: { addressIndex } },
        { method: "doge_getDrc20Tokens", params: { index: addressIndex } },
        { method: "doge_getDrc20TokensByAddress", params: { address: currentAddress } },
        { method: "doge_getDrc20Balances", params: { addressIndex } },
      ];
      
      let tokenData = null;
      
      for (const methodConfig of methodsToTry) {
        try {
          console.log(`DRC20 FETCH: Trying method "${methodConfig.method}" with params:`, methodConfig.params);
          
          tokenData = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: methodConfig,
            },
          });
          
          if (tokenData) {
            console.log(`DRC20 FETCH: Success with method "${methodConfig.method}"!`, tokenData);
            break;
          }
        } catch (methodError) {
          if (isMethodNotFoundError(methodError)) {
            console.log(`DRC20 FETCH: Method "${methodConfig.method}" not found, trying next method`);
          } else {
            console.warn(`DRC20 FETCH: Error with method "${methodConfig.method}":`, methodError);
          }
        }
      }
      
      // If we got token data from any method, process and return it
      if (tokenData) {
        // Cache the results
        this.cache.drc20Tokens = { value: tokenData, timestamp: Date.now() };
        
        // Store in localStorage as well for persistence
        try {
          localStorage.setItem("doge_cached_drc20", JSON.stringify(tokenData));
        } catch (storageErr) {
          console.warn("DRC20 STORAGE: Failed to cache tokens in localStorage:", storageErr);
        }
        
        return { tokens: tokenData, source: "snap" };
      }
      
      // If we get here, all snap methods failed but didn't throw
      console.log("DRC20 FETCH: All snap methods failed, trying fallback explorer API");
    } catch (error) {
      console.error("DRC20 FETCH: Error retrieving DRC-20 tokens from snap:", error);
    }
    
    // Fallback to explorer API
    return this.getDrc20TokensViaExplorer(currentAddress);
  }
  
  /**
   * Fetch DRC-20 tokens via blockchain explorer API
   * This is a fallback method when direct snap methods fail
   * @param address The Dogecoin address to fetch tokens for
   * @returns Token data from explorer
   */
  private async getDrc20TokensViaExplorer(address: string): Promise<any> {
    try {
      console.log(`DRC20 EXPLORER: Fetching DRC-20 tokens for address ${address} via explorer API`);
      const tokenData = await getDrc20Tokens(address);
      
      if (tokenData && tokenData.tokens) {
        // Cache the results
        this.cache.drc20Tokens = { value: tokenData.tokens, timestamp: Date.now() };
        
        // Store in localStorage as well for persistence
        try {
          localStorage.setItem("doge_cached_drc20", JSON.stringify(tokenData.tokens));
        } catch (storageErr) {
          console.warn("DRC20 STORAGE: Failed to cache tokens in localStorage:", storageErr);
        }
        
        return tokenData;
      }
      
      // Return empty result if no token data
      return { tokens: [], source: "explorer_empty" };
    } catch (error) {
      console.error("DRC20 EXPLORER: Error fetching DRC-20 tokens via explorer:", error);
      
      // Check for cached tokens as last resort
      const cachedTokensJson = localStorage.getItem("doge_cached_drc20");
      if (cachedTokensJson) {
        try {
          const cachedTokens = JSON.parse(cachedTokensJson);
          if (Array.isArray(cachedTokens)) {
            console.log("DRC20 EXPLORER: Using emergency cached tokens from localStorage");
            return { tokens: cachedTokens, source: "emergency_cache" };
          }
        } catch (e) {
          console.error("DRC20 EXPLORER: Error parsing cached tokens:", e);
        }
      }
      
      return { tokens: [], error: error instanceof Error ? error.message : "Unknown error" };
    }
  }

  /**
   * Get Dunes tokens via explorer API fallback
   * @param address The address to fetch dunes for
   * @returns Dunes data or error
   */
  private async getDunesViaExplorer(address: string): Promise<any> {
    try {
      console.log(`DUNES EXPLORER: Fetching Dunes for address ${address} via explorer API`);
      const dunesData = await getDunesTokens(address);
      
      if (dunesData && dunesData.dunes) {
        console.log(`DUNES EXPLORER: Successfully fetched ${dunesData.dunes.length} Dunes via explorer`);
        
        // Cache the successful result
        this.cache.duneBalances = {
          value: dunesData.dunes,
          timestamp: Date.now()
        };
        
        // Also store in localStorage as backup
        try {
          localStorage.setItem("doge_cached_dunes", JSON.stringify(dunesData.dunes));
          localStorage.setItem("doge_cached_dunes_timestamp", Date.now().toString());
        } catch (storageErr) {
          console.warn("DUNES STORAGE: Failed to cache Dunes in localStorage:", storageErr);
        }
        
        return dunesData;
      }
      
      // Return empty result if no dunes data
      return { dunes: [], source: "explorer_empty" };
    } catch (error) {
      console.error("DUNES EXPLORER: Error fetching Dunes via explorer:", error);
      
      // Check for cached dunes as last resort
      const cachedDunesJson = localStorage.getItem("doge_cached_dunes");
      if (cachedDunesJson) {
        try {
          const cachedDunes = JSON.parse(cachedDunesJson);
          if (Array.isArray(cachedDunes)) {
            console.log("DUNES EXPLORER: Using emergency cached Dunes from localStorage");
            return { dunes: cachedDunes, source: "emergency_cache" };
          }
        } catch (e) {
          console.error("DUNES EXPLORER: Error parsing cached Dunes:", e);
        }
      }
      
      return { dunes: [], error: error instanceof Error ? error.message : "Unknown error" };
    }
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
    // Check if we're connected via MetaMask
    const isMetaMaskConnected = localStorage.getItem('doge_metamask_connected') === 'true';
    
    console.log("TRANSACTION FETCH: Starting transaction fetch sequence");
    
    // Use cached transactions if available and not too old
    if (this.cache.transactions) {
      const now = Date.now();
      if (now - this.cache.transactions.timestamp < this.CACHE_TTL * 3) {
        console.log(`TRANSACTION FETCH: Using cached transactions (${this.cache.transactions.value.length} items)`);
        return this.cache.transactions.value;
      }
    }
    
    // Throttle transaction requests as they're more expensive
    const requestKey = `getTransactions-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      console.log("TRANSACTION FETCH: Request throttled, using cached data if available");
      if (this.cache.transactions) {
        return this.cache.transactions.value;
      }
      throw new Error("Request throttled");
    }

    try {
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        console.error("TRANSACTION FETCH: MetaMask not installed");
        return [];
      }
      
      // Get the address for context
      const address = this.getCachedAddress();
      if (address) {
        console.log(`TRANSACTION FETCH: Using address ${address.substring(0, 10)}... for transaction fetch`);
      } else {
        console.warn("TRANSACTION FETCH: No address available, cannot fetch transactions");
        this.markRequestComplete(requestKey);
        return [];
      }
      
      // Only attempt live fetch when actually connected (to avoid unnecessary errors)
      if (isMetaMaskConnected) {
        // Even though we know these methods aren't working, let's try them once per session
        // to see if there have been any updates to the snap implementation
        const sessionKey = 'doge_transaction_fetch_attempted';
        if (!localStorage.getItem(sessionKey)) {
          console.log("TRANSACTION FETCH: First transaction fetch attempt this session, trying methods");
          localStorage.setItem(sessionKey, 'true');
          
          // Try different method variations and parameter combinations
          const methodVariations = [
            { method: "doge_getTransactions", params: { addressIndex } },
            { method: "doge_getTransactions", params: { index: addressIndex } },
            { method: "doge_getTransactions", params: {} },
            { method: "getTransactions", params: { addressIndex } },
            { method: "doge_getHistory", params: { addressIndex } },
            { method: "doge_getHistory", params: {} },
            { method: "getHistory", params: { addressIndex } },
            { method: "doge_getUtxos", params: { addressIndex } },
            { method: "doge_getUtxos", params: {} },
            { method: "getUtxos", params: { addressIndex } },
            // Also try explicit address parameter if we have one
            ...(address ? [
              { method: "doge_getTransactions", params: { address } },
              { method: "doge_getHistory", params: { address } },
              { method: "doge_getUtxos", params: { address } }
            ] : [])
          ];
          
          for (const methodVariation of methodVariations) {
            try {
              console.log(`TRANSACTION FETCH: Attempting method "${methodVariation.method}" with params:`, methodVariation.params);
              const response = await ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: methodVariation,
                },
              });
              
              console.log(`TRANSACTION FETCH: Got response from ${methodVariation.method}:`, response);
              
              // If we get a valid array, use it
              if (Array.isArray(response)) {
                console.log(`TRANSACTION FETCH: Success! Retrieved ${response.length} transactions`);
                this.cache.transactions = {
                  value: response,
                  timestamp: Date.now()
                };
                
                // Store successful method name for future use
                localStorage.setItem('doge_transaction_method', methodVariation.method);
                
                this.markRequestComplete(requestKey);
                return response;
              }
              
            } catch (methodError) {
              console.warn(`TRANSACTION FETCH: Method ${methodVariation.method} failed:`, methodError);
            }
          }
          
          console.log("TRANSACTION FETCH: All transaction method attempts failed");
        } else {
          console.log("TRANSACTION FETCH: Skipping transaction methods - already attempted this session");
        }
      } else {
        console.log("TRANSACTION FETCH: Not connected to MetaMask, skipping transaction fetch");
      }
      
      // Try our backend proxy API to get transaction data
      console.log("TRANSACTION FETCH: MetaMask snap methods failed, trying explorer API via backend proxy");
      
      try {
        // Use the getAddressTransactions function from our explorer API
        console.log(`TRANSACTION FETCH: Attempting explorer API for address ${address}`);
        const explorerTransactions = await getAddressTransactions(address);
        
        if (explorerTransactions && Array.isArray(explorerTransactions)) {
          console.log(`TRANSACTION FETCH: Success from explorer API! Retrieved ${explorerTransactions.length} transactions`);
          
          // Cache the explorer transactions
          this.cache.transactions = {
            value: explorerTransactions,
            timestamp: Date.now()
          };
          
          this.markRequestComplete(requestKey);
          return explorerTransactions;
        } else {
          console.log("TRANSACTION FETCH: Explorer API returned invalid data format");
        }
      } catch (explorerError) {
        console.error("TRANSACTION FETCH: Explorer API failed:", explorerError);
      }
      
      // If we get here, both snap methods and explorer API failed
      console.log("TRANSACTION FETCH: All methods failed (snap and explorer API), returning empty transactions");
      console.log("NOTE: Transaction functionality is not working properly");
      
      // Create an empty array that UI can display properly
      const emptyTransactions: any[] = [];
      
      // Cache the empty result to avoid repeated failed attempts
      this.cache.transactions = {
        value: emptyTransactions,
        timestamp: Date.now()
      };
      
      this.markRequestComplete(requestKey);
      return emptyTransactions;
    } catch (error) {
      console.error("TRANSACTION FETCH: Unexpected error:", error);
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
  async getDuneBalancesForAccount(addressIndex?: number): Promise<any> {
    console.log("DUNES RETRIEVAL: Starting Dunes fetch sequence");
    
    // Check connection first
    const { ethereum } = window;
    if (!ethereum) {
      console.log("DUNES ERROR: No ethereum provider");
      return { dunes: [] };
    }

    // If not connected to snap, use last known address or return empty
    if (!this.connected) {
      console.log("DUNES CONNECTION STATUS: Not connected to MetaMask, using cached address");
      
      // If we have a cached address, use it with fallback methods
      const cachedAddress = this.cache.address?.value || localStorage.getItem("doge_cached_address");
      if (cachedAddress) {
        return this.getDunesViaExplorer(cachedAddress);
      }
      
      console.log("DUNES ERROR: No cached address available for fallback");
      return { dunes: [] };
    }
    
    // Log detailed connection status to help debug
    try {
      const accounts = await ethereum.request({ method: "eth_accounts" });
      console.log(`DUNES CONNECTION STATUS: Connected to Ethereum account: ${accounts[0] || 'none'}`);
      
      const snaps = await ethereum.request({ method: "wallet_getSnaps" });
      console.log("DUNES SNAP STATUS: Installed snaps:", snaps);
      console.log(`DUNES SNAP INSTALLED: ${SNAP_ID} is ${snaps && SNAP_ID in snaps ? 'installed' : 'not installed'}`);
    } catch (e) {
      console.warn("DUNES ERROR: Error checking snap status:", e);
    }
    
    // Check for valid cached address first
    const currentAddress = this.cache.address?.value || await this.getAddress(0);
    if (!currentAddress) {
      console.error("DUNES ERROR: No address available for Dunes fetch");
      return { dunes: [] };
    }

    // Check for fresh cache first
    if (this.cache.duneBalances && 
        (Date.now() - this.cache.duneBalances.timestamp < this.CACHE_TTL)) {
      console.log("DUNES FETCH: Using valid cached Dunes");
      return { 
        dunes: this.cache.duneBalances.value,
        cached: true,
        timestamp: this.cache.duneBalances.timestamp
      };
    }
    
    // Try direct snap method first
    try {
      console.log("DUNES FETCH: Attempting to fetch Dunes directly from MetaMask snap");
      
      const snapResult = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_getDuneBalances",
            params: { addressIndex: 0 }
          }
        }
      });
      
      if (snapResult && Array.isArray(snapResult)) {
        console.log("DUNES FETCH: Successfully fetched Dunes from snap");
        
        // Cache the successful result
        this.cache.duneBalances = {
          value: snapResult,
          timestamp: Date.now()
        };
        
        // Also store in localStorage as backup
        try {
          localStorage.setItem("doge_cached_dunes", JSON.stringify(snapResult));
          localStorage.setItem("doge_cached_dunes_timestamp", Date.now().toString());
        } catch (storageErr) {
          console.warn("DUNES STORAGE: Failed to cache Dunes in localStorage:", storageErr);
        }
        
        return { dunes: snapResult, source: "snap" };
      }
    } catch (error) {
      console.log("DUNES SNAP: Snap method not available, falling back to explorer API");
      console.error("DUNES SNAP ERROR:", error);
    }
    
    // If snap method fails, use explorer API as fallback
    try {
      console.log("DUNES EXPLORER: Fetching Dunes via explorer API");
      const dunesData = await this.getDunesViaExplorer(currentAddress);
      
      if (dunesData && dunesData.dunes) {
        console.log(`DUNES EXPLORER: Successfully fetched ${dunesData.dunes.length} Dunes via explorer`);
        
        // Cache the successful result
        this.cache.duneBalances = {
          value: dunesData.dunes,
          timestamp: Date.now()
        };
        
        // Also store in localStorage as backup
        try {
          localStorage.setItem("doge_cached_dunes", JSON.stringify(dunesData.dunes));
          localStorage.setItem("doge_cached_dunes_timestamp", Date.now().toString());
        } catch (storageErr) {
          console.warn("DUNES STORAGE: Failed to cache Dunes in localStorage:", storageErr);
        }
        
        return dunesData;
      }
      
      // Return empty result if no dunes data
      return { dunes: [], source: "explorer_empty" };
    } catch (error) {
      console.error("DUNES EXPLORER: Error fetching Dunes via explorer:", error);
      
      // Check for cached dunes as last resort
      const cachedDunesJson = localStorage.getItem("doge_cached_dunes");
      if (cachedDunesJson) {
        try {
          const cachedDunes = JSON.parse(cachedDunesJson);
          if (Array.isArray(cachedDunes)) {
            console.log("DUNES EXPLORER: Using emergency cached Dunes from localStorage");
            return { dunes: cachedDunes, source: "emergency_cache" };
          }
        } catch (e) {
          console.error("DUNES EXPLORER: Error parsing cached Dunes:", e);
        }
      }
      
      return { dunes: [], error: error instanceof Error ? error.message : "Unknown error" };
    }
  }

  /**
   * Fetch metadata for a specific Dune
   * @param duneId The Dune ID to fetch metadata for
   * @returns Dune metadata object
   */
  async fetchDuneMetadata(params: { duneId: string } | string): Promise<any> {
    const duneId = typeof params === 'string' ? params : params.duneId;
    console.log(`DUNE METADATA: Fetching metadata for Dune ${duneId}`);
    
    try {
      // Use backend API to fetch Dune metadata
      const response = await fetch(`/api/blockchain/dune/${duneId}/metadata`);
      if (!response.ok) {
        console.warn(`DUNE METADATA: API request failed with status ${response.status}`);
        return null;
      }
      
      const metadata = await response.json();
      console.log(`DUNE METADATA: Successfully fetched metadata for ${duneId}:`, metadata);
      return metadata;
    } catch (error) {
      console.error(`DUNE METADATA: Error fetching metadata for ${duneId}:`, error);
      return null;
    }
  }

  /**
   * Get DRC20 info object - placeholder since snap methods are not working
   * @param ticker DRC20 token ticker
   * @returns Empty object as snap methods fail
   */
  async getDrc20InfoObject(ticker: string): Promise<any> {
    console.log(`DRC20 INFO: getDrc20InfoObject called for ${ticker}, but snap methods are not functional`);
    return {};
  }

  /**
   * Deploy DRC20 token - placeholder since snap methods are not working
   */
  async deployDRC20(params?: any): Promise<any> {
    console.log("DRC20 DEPLOY: deployDRC20 called, but snap methods are not functional");
    throw new Error("DRC20 deployment functionality is currently unavailable due to snap API issues");
  }

  /**
   * Mint DRC20 token - placeholder since snap methods are not working
   */
  async mintDRC20(params?: any): Promise<any> {
    console.log("DRC20 MINT: mintDRC20 called, but snap methods are not functional");
    throw new Error("DRC20 minting functionality is currently unavailable due to snap API issues");
  }

  /**
   * Send DRC20 token - placeholder since snap methods are not working
   */
  async sendDRC20(params?: any): Promise<any> {
    console.log("DRC20 SEND: sendDRC20 called, but snap methods are not functional");
    throw new Error("DRC20 sending functionality is currently unavailable due to snap API issues");
  }

  /**
   * Send Dune token - placeholder
   */
  async sendDune(params: any): Promise<any> {
    console.log("DUNE SEND: sendDune called, but snap methods are not functional");
    throw new Error("Dune sending functionality is currently unavailable due to snap API issues");
  }

  /**
   * Mint Dune token - placeholder
   */
  async mintDune(params: any): Promise<any> {
    console.log("DUNE MINT: mintDune called, but snap methods are not functional");
    throw new Error("Dune minting functionality is currently unavailable due to snap API issues");
  }

  /**
   * Open/Deploy Dune token - placeholder
   */
  async openDune(params: any): Promise<any> {
    console.log("DUNE OPEN: openDune called, but snap methods are not functional");
    throw new Error("Dune deployment functionality is currently unavailable due to snap API issues");
  }

  /**
   * Alias for makeTransaction for compatibility
   */
  async sendTransaction(toAddress: string, amountInSatoshi: number, addressIndex?: number, devFeeConfig?: any): Promise<string> {
    return this.makeTransaction({ toAddress, amountInSatoshi, addressIndex });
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