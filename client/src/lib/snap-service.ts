import { MetaMaskInpageProvider } from "@metamask/providers";
import { markDisconnection } from "@/utils/connection-utils";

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
  private readonly THROTTLE_INTERVAL = 3 * 1000; // 3 seconds between similar requests (reduced from 5s)
  private readonly CONNECTION_THROTTLE_INTERVAL = 1000; // 1 second for connection-related requests (reduced from 2s)
  private readonly INITIAL_CONNECTION_THROTTLE = 100; // Very short for first connection (reduced from 500ms)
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
                params: { snapId: SNAP_ID, request: { method: "disconnect" } },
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
          const address = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "doge_getAddress", params: { addressIndex } },
            },
          });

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
      const tokens = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: { method: "doge_getDrc20Balances", params: { addressIndex } },
        },
      });
      
      // Cache the result
      this.cache.drc20Tokens = { value: tokens || [], timestamp: Date.now() };
      
      // Log success or empty result
      if (tokens && Array.isArray(tokens) && tokens.length > 0) {
        console.log(`DRC-20 tokens retrieved: ${tokens.length} tokens`);
      } else {
        console.log('No DRC-20 tokens found in wallet');
      }
      
      return tokens || [];
    } catch (error) {
      console.error('Error fetching DRC-20 tokens:', error);
      
      // If method not found, it likely means no tokens or MetaMask Snap needs upgrade
      if (error instanceof Error && error.message.includes('Method not found')) {
        // Create empty cache to prevent repeated failed calls
        this.cache.drc20Tokens = { value: [], timestamp: Date.now() };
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
    // Use the original implementation for now
    return this.getDrc20Info(params.ticker);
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
          request: { method: "doge_getDuneBalances", params: { addressIndex } },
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
      
      // If method not found, it likely means no dunes or MetaMask Snap needs upgrade
      if (error instanceof Error && error.message.includes('Method not found')) {
        // Create empty cache to prevent repeated failed calls
        const emptyResult = { dunes: [] };
        this.cache.duneBalances = { value: emptyResult, timestamp: Date.now() };
        return emptyResult;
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
      
      // If method not found, return empty metadata
      if (error instanceof Error && error.message.includes('Method not found')) {
        // Initialize cache if needed
        if (!this.cache.duneMetadata) {
          this.cache.duneMetadata = {};
        }
        
        // Create empty cache to prevent repeated failed calls
        const emptyMetadata = {};
        this.cache.duneMetadata[duneId] = { value: emptyMetadata, timestamp: Date.now() };
        return emptyMetadata;
      }
      
      throw error;
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  async getBalance(addressIndex: number = 0): Promise<string> {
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

    // PERFORMANCE OPTIMIZATION: More aggressive retry strategy with shorter backoff
    let retries = 5; // Increased from 3 to 5
    let lastError: Error | null = null;
    let attemptNumber = 1;

    try {
      while (retries > 0) {
        try {
          // Log every attempt for better debugging
          console.log(`Attempting to fetch balance (attempt ${attemptNumber}/5)...`);
          console.log(`Requesting wallet balance...`);
          
          // Set a timeout to avoid hanging indefinitely
          const balancePromise = ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "doge_getBalance", params: { addressIndex } },
            },
          });
          
          // Wrap in a race with a timeout
          const balance = await Promise.race([
            balancePromise,
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error('Balance request timed out after 10s')), 10000)
            )
          ]);

          console.log('Direct balance fetch successful:', balance);
          
          const balanceStr =
            typeof balance === "string" ? balance : String(balance);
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
          
          // Log detailed error information for easy debugging
          console.log(`Direct balance fetch failed: `, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          attemptNumber++;
          
          // Backup balance retrieval with shorter timeout if we've already retried a few times
          if (retries > 0 && retries <= 3) {
            try {
              // Try a delayed fetch with shorter timeout as backup
              console.log('Attempting delayed balance fetch...');
              await new Promise(resolve => setTimeout(resolve, 300)); // Brief pause
              
              const delayedBalancePromise = ethereum.request({
                method: "wallet_invokeSnap",
                params: {
                  snapId: SNAP_ID,
                  request: { method: "doge_getBalance", params: { addressIndex } },
                },
              });
              
              // Shorter timeout for desperate attempts
              const delayedBalance = await Promise.race([
                delayedBalancePromise,
                new Promise((_, reject) => 
                  setTimeout(() => reject(new Error('Delayed balance request timed out')), 6000)
                )
              ]);
              
              if (delayedBalance) {
                console.log('Delayed balance fetch successful:', delayedBalance);
                const balanceStr = typeof delayedBalance === "string" 
                  ? delayedBalance 
                  : String(delayedBalance);
                
                const numBalance = parseFloat(balanceStr);
                if (!isNaN(numBalance)) {
                  this.cache.balance = { value: balanceStr, timestamp: Date.now() };
                  if (window.updateWalletIndicator) window.updateWalletIndicator("connected");
                  this.markRequestComplete(requestKey);
                  return balanceStr;
                }
              }
            } catch (delayedError) {
              console.log('Delayed balance fetch failed: ', delayedError);
            }
          }
          
          if (retries > 0) {
            // Use shorter backoff during initial attempts, longer for later ones
            const backoffDelay = 500 * Math.pow(1.5, 5 - retries); // Much more aggressive backoff
            console.log(`Balance fetch attempt ${attemptNumber-1} failed: `, error);
            await new Promise((resolve) => setTimeout(resolve, backoffDelay));
          }
        }
      }

      // All attempts failed, try our best to recover
      console.warn("All 5 balance fetch attempts failed, using cached balance");
      
      // First, try to use cached balance if available
      if (this.cache.balance) {
        return this.cache.balance.value;
      }
      
      // If no cached balance, try to return a placeholder until we can get a real one
      // This prevents UI from breaking completely
      const placeholderBalance = "0"; // Safe placeholder that won't break UI
      this.cache.balance = { value: placeholderBalance, timestamp: Date.now() - (this.CACHE_TTL / 2) }; // Set shorter cache TTL
      
      // Try one last desperate attempt to get balance in background (non-blocking)
      setTimeout(() => {
        this.getBalance(addressIndex).catch(() => {
          console.log('Background balance fetch failed as well');
        });
      }, 3000);
      
      return placeholderBalance; // Return placeholder to prevent UI breakage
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

    // Use a timer-limited transaction fetching approach
    // More retries but with better timeout limits
    let retries = 3; // Increased from 2 to 3
    let lastError: Error | null = null;
    let attemptNumber = 1;

    try {
      while (retries > 0) {
        try {
          console.log(`Requesting transaction history...`);
          
          // Set a timeout to avoid hanging indefinitely on transaction requests
          const txPromise = ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: {
                method: "doge_getTransactions",
                params: { addressIndex },
              },
            },
          });
          
          // Wrap with a timeout - different for first attempt and retry attempts
          const timeoutDuration = retries === 3 ? 15000 : 8000; // First try gets longer timeout
          
          // Race with a timeout
          const transactions = await Promise.race([
            txPromise,
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error(`Transaction fetch timed out after ${timeoutDuration/1000}s`)), timeoutDuration)
            )
          ]);

          if (Array.isArray(transactions)) {
            console.log(`✅ Transactions retrieved: ${transactions.length} items`);
            this.cache.transactions = {
              value: transactions as any[],
              timestamp: Date.now(),
            };
            this.markRequestComplete(requestKey);
            
            // Dispatch event to notify transaction update
            window.dispatchEvent(
              new CustomEvent("transactions_updated", {
                detail: { transactions },
              })
            );
            
            return transactions as any[];
          }

          throw new Error("Invalid transactions format received from wallet");
        } catch (error) {
          // Only log errors on final attempt
          if (retries === 1) {
            console.error("Failed to get transactions on final attempt", error);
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

      console.warn("All transaction fetch attempts failed, trying recovery options");
      
      // Always use cached data if available
      if (this.cache.transactions) {
        console.log("Using previous cached transactions as fallback");
        return this.cache.transactions.value;
      }
      
      // If no cache is available, return empty array rather than throwing
      // This prevents UI from breaking when transactions can't be fetched
      console.warn("No cached transactions available, using empty array as fallback");
      const emptyTransactions: any[] = [];
      this.cache.transactions = { 
        value: emptyTransactions, 
        timestamp: Date.now() - (this.CACHE_TTL / 2) // Set shorter cache life
      };
      
      // Try one more background fetch in 3 seconds (non-blocking)
      setTimeout(() => {
        this.getTransactions(addressIndex).catch(() => {
          console.log('Background transaction fetch failed as well');
        });
      }, 3000);
      
      return emptyTransactions;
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
        const txId = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { method: "doge_makeTransaction", params: paramsWithFees },
          },
        });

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
    console.log('🧪 getDuneBalancesForAccount called with addressIndex:', addressIndex);
    
    // Use cached Dunes data whenever possible
    if (this.cache.duneBalances) {
      const now = Date.now();
      // Use a much longer cache time for Dunes - they don't change that often
      if (now - this.cache.duneBalances.timestamp < this.CACHE_TTL * 2) {
        console.log('🔄 Using cached Dunes data');
        return this.cache.duneBalances.value;
      }
    }

    // Handle throttling
    const requestKey = `getDuneBalances-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      console.log('⏱️ Dunes data request is being throttled');
      if (this.cache.duneBalances) {
        // Return cached data when throttled
        console.log('🔄 Using cached Dunes data (throttled request)');
        return this.cache.duneBalances.value;
      } else {
        console.log('📊 No cached Dunes data available for throttled request');
      }
    }

    try {
      // Handle disconnected state efficiently
      const isExplicitlyConnected =
        localStorage.getItem("doge_metamask_connected") === "true";
      if (!isExplicitlyConnected && !this.connected) {
        console.log('🔌 Not connected to MetaMask, skipping Dunes fetch');
        this.markRequestComplete(requestKey);
        return this.cache.duneBalances
          ? this.cache.duneBalances.value
          : { dunes: [] };
      }

      const { ethereum } = window;
      if (!ethereum) {
        console.error('❌ MetaMask is not installed or accessible');
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }

      // Try both methods with preference for the plural version
      try {
        console.log('📤 Attempting with doge_getDuneBalances method first...');
        
        const balances = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: {
              method: "doge_getDuneBalances",
              params: { addressIndex },
            },
          },
        });
        
        // Only log successful retrieval (not the full data object)
        const duneCount = balances && balances.dunes ? balances.dunes.length : 0;
        console.log(`✅ Dunes retrieved via plural method: ${duneCount} items`);
        
        this.cache.duneBalances = {
          value: balances as any,
          timestamp: Date.now(),
        };
        
        this.markRequestComplete(requestKey);
        return balances as any;
      } catch (pluralMethodError) {
        console.log('⚠️ Method doge_getDuneBalances failed:', pluralMethodError);
        console.log('🔄 Falling back to doge_getDuneBalance (singular) method...');
        
        try {
          // Try singular method as fallback
          const balances = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: {
                method: "doge_getDuneBalance",
                params: { addressIndex },
              },
            },
          });
          
          // Only log successful retrieval
          const duneCount = balances && balances.dunes ? balances.dunes.length : 0;
          console.log(`✅ Dunes retrieved via singular method: ${duneCount} items`);
          
          this.cache.duneBalances = {
            value: balances as any,
            timestamp: Date.now(),
          };
          
          this.markRequestComplete(requestKey);
          return balances as any;
        } catch (singularMethodError) {
          console.log('⚠️ Singular method also failed:', singularMethodError);
          
          // Check if the error indicates no Dunes methods are available
          if ((pluralMethodError instanceof Error && pluralMethodError.message.includes("Method not found")) ||
              (singularMethodError instanceof Error && singularMethodError.message.includes("Method not found"))) {
            console.log('📌 No Dunes support in wallet (methods not found)');
            this.markRequestComplete(requestKey);
            return { dunes: [] };
          }
          
          // Use cached data as fallback if available
          if (this.cache.duneBalances) {
            console.log('🔄 Using cached Dunes data after fetch errors');
            return this.cache.duneBalances.value;
          }
          
          // If we get here, both methods failed and no cache is available
          console.error('❌ All Dunes fetch methods failed and no cache available');
          throw singularMethodError;
        }
      }
    } catch (error) {
      console.error("❌ Error fetching Dunes:", error);
      
      // Use cached data if available
      if (this.cache.duneBalances) {
        console.log('🔄 Using cached Dunes data after general error');
        return this.cache.duneBalances.value;
      }
      
      // Return empty data when cache is not available
      console.log('📊 Returning empty Dunes array after error');
      return { dunes: [] };
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  /**
   * Get DRC-20 token balance information for the current wallet
   * Enhanced with timeout protection and more aggressive retries
   * @param addressIndex Optional address index (defaults to 0)
   * @returns Promise resolving to DRC-20 balance information
   */
  async getDrc20Balance(addressIndex: number = 0): Promise<any> {
    // Cache handling for DRC-20 balances - higher TTL than regular balances
    const cacheKey = 'drc20Balance';
    const cacheTTL = this.CACHE_TTL * 2; // Longer cache time for tokens
    
    console.log('🧪 getDrc20Balance called with addressIndex:', addressIndex);
    
    // Check for cache first - prioritize cached data for speed
    const cachedData = localStorage.getItem(`doge_cached_${cacheKey}`);
    if (cachedData) {
      try {
        const parsed = JSON.parse(cachedData);
        const now = Date.now();
        if (parsed && parsed.timestamp && (now - parsed.timestamp < cacheTTL)) {
          console.log('🔄 Using cached DRC-20 balance data');
          return parsed.data;
        } else {
          console.log('⏰ Cached DRC-20 data expired, fetching fresh data');
        }
      } catch (e) {
        console.warn('⚠️ Error parsing cached DRC-20 data:', e);
      }
    }
    
    // Handle throttling
    const requestKey = `getDrc20Balance-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      console.log('⏱️ DRC-20 balance request is being throttled');
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log('🔄 Using cached DRC-20 data (throttled request)');
          return parsed.data;
        } catch (e) {
          console.warn('⚠️ Cache parsing failed for throttled request:', e);
          // Cache parsing failed, continue with request
        }
      }
      // No valid cache and throttled, return empty data
      console.log('📊 No valid cache and request throttled, returning empty token list');
      return { tokens: [] };
    }
    
    try {
      const { ethereum } = window;
      if (!ethereum) {
        console.error('❌ MetaMask is not installed or accessible');
        this.markRequestComplete(requestKey);
        throw new Error("MetaMask is not installed");
      }
      
      console.log('🚀 Fetching DRC-20 token balances via MetaMask snap...');
      
      // Enhanced retry logic with timeouts
      let retries = 3;
      let attemptNumber = 1;
      
      while (retries > 0) {
        try {
          console.log(`📤 Attempting DRC-20 fetch (attempt ${attemptNumber}/3)`);
          
          // Set a timeout to avoid hanging indefinitely
          const pluralPromise = ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: {
                method: "doge_getDrc20Balances",
                params: { addressIndex }
              }
            }
          });
          
          // Race with a timeout - longer for first attempt, shorter for retries
          const timeoutDuration = retries === 3 ? 12000 : 8000;
          
          console.log(`Using ${timeoutDuration/1000}s timeout for this attempt`);
          
          const result = await Promise.race([
            pluralPromise,
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error(`DRC-20 fetch timed out after ${timeoutDuration/1000}s`)), 
              timeoutDuration)
            )
          ]);
          
          console.log('📥 DRC-20 Balances response (plural method):', result);
          
          // Cache the result
          localStorage.setItem(`doge_cached_${cacheKey}`, JSON.stringify({
            timestamp: Date.now(),
            data: result
          }));
          
          // Dispatch event to signal tokens updated
          window.dispatchEvent(
            new CustomEvent("drc20_tokens_updated", {
              detail: { tokens: result.tokens || [] }
            })
          );
          
          console.log(`✅ DRC-20 tokens retrieved via plural method: ${result && result.tokens ? result.tokens.length : 0} items`);
          this.markRequestComplete(requestKey);
          
          return result;
        } catch (methodError) {
          console.log('⚠️ Method doge_getDrc20Balances failed:', methodError);
          console.log('🔄 Falling back to doge_getDrc20Balance (singular) method...');
          
          try {
            // Try the singular version as fallback
            const result = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: {
                  method: "doge_getDrc20Balance",
                  params: { addressIndex }
                }
              }
            });
            
            console.log('📥 DRC-20 Balance response (singular method):', result);
            
            // Cache the result
            localStorage.setItem(`doge_cached_${cacheKey}`, JSON.stringify({
              timestamp: Date.now(),
              data: result
            }));
            
            console.log(`✅ DRC-20 tokens retrieved via singular method: ${result && result.tokens ? result.tokens.length : 0} items`);
            return result;
          } catch (singularError) {
            console.log('⚠️ Singular method also failed:', singularError);
            
            // Check if we've tried all attempts
            retries--;
            attemptNumber++;
            
            if (retries > 0) {
              const backoffDelay = 1000 * Math.pow(1.5, 3 - retries);
              console.log(`Retrying DRC-20 fetch in ${backoffDelay/1000}s...`);
              await new Promise(resolve => setTimeout(resolve, backoffDelay));
            } else {
              throw new Error('All DRC-20 fetch methods failed');
            }
          }
        }
      }
      
      // If we reach here, all retries failed
      throw new Error('Failed to fetch DRC-20 tokens after all attempts');
    } catch (error) {
      console.error("❌ Failed to fetch DRC-20 token balances:", error);
      
      // Return cached data as fallback
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log('🔄 Using cached DRC-20 data after fetch error');
          return parsed.data;
        } catch (e) {
          console.warn('⚠️ Cache parsing failed after fetch error:', e);
          // Cache parsing failed
        }
      }
      
      // Return empty data if no cache
      console.log('📊 No cache available after fetch error, returning empty token list');
      return { tokens: [] };
    } finally {
      this.markRequestComplete(requestKey);
    }
  }
  
  /**
   * Get detailed metadata for a specific Dune token - enhanced implementation
   * This is the implementation of the fetchDuneMetadata function 
   * @param duneIdObj Object containing duneId parameter
   * @returns Promise resolving to Dune metadata
   */
  async fetchDuneMetadata(duneIdObj: { duneId: string }): Promise<any> {
    // Call our existing getDuneMetadata method with the right parameter format
    try {
      return await this.getDuneMetadata(duneIdObj.duneId);
    } catch (error) {
      console.error(`❌ Error in fetchDuneMetadata for dune ${duneIdObj.duneId}:`, error);
      
      // Return basic error info 
      return { duneId: duneIdObj.duneId, error: 'Failed to fetch metadata' };
    }
  }
  
  /**
   * Get information about a specific DRC-20 token
   * @param params Object containing ticker parameter
   * @returns Promise resolving to DRC-20 token information
   */
  // This method is a wrapper for compatibility with existing code
  async getDrc20InfoObject(params: { ticker: string }): Promise<any> {
    return this.getDrc20Info(params.ticker);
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
