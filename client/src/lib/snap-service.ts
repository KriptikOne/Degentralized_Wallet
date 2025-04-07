import { MetaMaskInpageProvider } from "@metamask/providers";
import { markDisconnection } from "@/utils/connection-utils";

declare global {
  interface Window {
    ethereum?: any;
    updateWalletIndicator?: (state: "connected" | "cached" | "disconnected" | "connecting" | "failed") => void;
  }
}

import { DEV_FEE_CONFIG } from './developer-fee-config';

const SNAP_ID = "npm:@doggyfi-official/kobosu";

/**
 * DoggyFi Snap method names as documented in the official documentation
 * These are the exact method names that should be used when calling the snap
 */
const DOGGYFI_METHODS = {
  GET_ADDRESS: 'doge_getAddress',
  GET_BALANCE: 'doge_getBalance',
  GET_TRANSACTIONS: 'doge_getTransactions',
  GET_DRC20_BALANCE: 'doge_getDrc20Balance', // Notice: singular "Balance"
  GET_DUNE_BALANCES: 'doge_getDuneBalances',
  GET_DUNE_METADATA: 'doge_getDuneMetadata',
  GET_DRC20_INFO: 'doge_getDrc20Info',
  MAKE_TRANSACTION: 'doge_makeTransaction', // This is the correct name from docs
  SIGN_MESSAGE: 'doge_signMessage',
  SIGN_PSBT: 'doge_signPsbt',
  VERIFY_MESSAGE: 'doge_verifyMessage',
  PUSH_PSBT: 'doge_pushPsbt',
  INSCRIBE_DATA: 'doge_inscribeData',
};

/**
 * Error type helpers - used to identify specific error types
 */
 
// Check if an error is a "Method not found" error from MetaMask
function isMethodNotFoundError(error: any): boolean {
  // Check if error is an object first
  if (!error || typeof error !== 'object') return false;
  
  // Check for message inclusion, ensuring error.message is a string
  if (error instanceof Error) {
    return error.message.includes("Method not found");
  }
  
  // For object errors with message property
  if (typeof error.message === 'string') {
    return error.message.includes("Method not found");
  }
  
  return false;
}

// Check if an error is a data structure error (common with DoggyFi Snap)
function isDataStructureError(error: any): boolean {
  // First check if error is valid
  if (!error || typeof error !== 'object') return false;
  
  // For Error instances, safely access message
  if (error instanceof Error) {
    const message = error.message;
    return (
      message.includes("Cannot read properties of undefined") ||
      message.includes("is not iterable") ||
      message.includes("is not a function") ||
      message.includes("of null") ||
      message.includes("undefined is not an object")
    );
  }
  
  // For object errors with message property
  if (typeof error.message === 'string') {
    return (
      error.message.includes("Cannot read properties of undefined") ||
      error.message.includes("is not iterable") ||
      error.message.includes("is not a function") ||
      error.message.includes("of null") ||
      error.message.includes("undefined is not an object")
    );
  }
  
  return false;
}

// Check if an error is a connection error that might resolve with retries
function isTransientError(error: any): boolean {
  // Check if error is valid first
  if (!error || typeof error !== 'object') return false;
  
  // For Error instances
  if (error instanceof Error) {
    const message = error.message;
    return (
      message.includes("Request timed out") ||
      message.includes("Network Error") ||
      message.includes("Failed to fetch") ||
      message.includes("temporarily unavailable") ||
      message.includes("Request rejected") ||
      message.includes("throttled") ||
      message.includes("Error communicating") ||
      message.includes("Too many requests")
    );
  }
  
  // For object errors with message property
  if (typeof error.message === 'string') {
    return (
      error.message.includes("Request timed out") ||
      error.message.includes("Network Error") ||
      error.message.includes("Failed to fetch") ||
      error.message.includes("temporarily unavailable") ||
      error.message.includes("Request rejected") ||
      error.message.includes("throttled") ||
      error.message.includes("Error communicating") ||
      error.message.includes("Too many requests")
    );
  }
  
  return false;
}

// Format error messages for user-friendly display
function formatErrorMessage(error: any): string {
  if (!error) return "Unknown error occurred";
  
  // Handle MetaMask specific errors
  if (isMethodNotFoundError(error)) {
    return "MetaMask Snap method unavailable - please update your MetaMask extension";
  }
  
  if (isDataStructureError(error)) {
    return "Error processing wallet data - please try again";
  }
  
  if (isTransientError(error)) {
    return "Temporary connection issue - retrying...";
  }
  
  // Return the raw error message as a fallback
  return error.message || "Unknown error occurred";
}

/**
 * Process dev fee config to filter out inactive fees
 * @param config The developer fee configuration to process
 * @returns Processed config with only active fees, or null if no active fees
 */
function processDevFeeConfig(config: any): any | null {
  if (!config) return null;
  
  // Filter out any entries with 0 or undefined percentages
  const filteredAddresses: string[] = [];
  const filteredPercentages: number[] = [];
  
  // Loop through the addresses and percentages
  for (let i = 0; i < config.addresses.length; i++) {
    const percentage = config.percentages[i];
    
    // Only include fees greater than 0
    if (percentage !== undefined && percentage > 0) {
      filteredAddresses.push(config.addresses[i]);
      filteredPercentages.push(percentage);
    }
  }
  
  // Only return a config if we have at least one valid entry
  if (filteredAddresses.length > 0) {
    return {
      addresses: filteredAddresses,
      percentages: filteredPercentages,
      dustThreshold: config.dustThreshold || 100, // Default to 100 satoshis if not provided
    };
  }
  
  return null;
}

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
      console.error("Error connecting to MetaMask:", error);
      this.connected = false;
      localStorage.setItem("doge_metamask_connected", "false");
      if (error instanceof Error && error.message.includes("rejected")) {
        throw new Error("MetaMask connection rejected - please try again");
      }
      throw error;
    }
  }

  private setupConnectionKeepAlive(): void {
    // Clear any existing interval
    if (this._keepAliveInterval) {
      clearInterval(this._keepAliveInterval);
      this._keepAliveInterval = null;
    }

    // Set up a new interval to check state periodically
    this._keepAliveInterval = setInterval(async () => {
      if (!this.connected) return;

      try {
        console.log("Running connection keep-alive check...");
        const isConnected = await this.getState()
          .then((state) => !!state)
          .catch(() => false);

        if (!isConnected) {
          console.warn("Keep-alive check failed - snap not connected!");
          this.connected = false;
          localStorage.setItem("doge_metamask_connected", "false");
          window.dispatchEvent(
            new CustomEvent("metamask_connection_updated", {
              detail: { connected: false },
            }),
          );
          markDisconnection();
        } else {
          console.log("Keep-alive check successful - snap is connected");
        }
      } catch (error) {
        console.warn("Error during keep-alive check:", error);
      }
    }, 5 * 60 * 1000); // 5 minutes
  }

  async disconnectSnap(): Promise<void> {
    this.connected = false;
    localStorage.setItem("doge_metamask_connected", "false");
    
    // Store address for disconnected state
    if (this.cache.address) {
      this.cache.disconnectedAddress = { 
        value: this.cache.address.value, 
        timestamp: Date.now() 
      };
    }

    try {
      const { ethereum } = window;
      if (!ethereum) throw new Error("MetaMask is not installed");

      // First try to disconnect the specific snap
      await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: { method: "disconnect" },
        },
      }).catch(err => {
        console.log("Disconnect method failed, trying alternative approach:", err);
      });

      // Fallback approach: forget all snaps
      await ethereum.request({
        method: "wallet_requestSnaps",
        params: {},
      }).catch(err => {
        console.log("Snap reset failed, will try again later:", err);
      });

      if (this._keepAliveInterval) {
        clearInterval(this._keepAliveInterval);
        this._keepAliveInterval = null;
      }

      this.cache = { disconnectedAddress: this.cache.disconnectedAddress };
      window.dispatchEvent(
        new CustomEvent("metamask_connection_updated", {
          detail: { connected: false },
        }),
      );

      console.log("Disconnected from MetaMask snap");
    } catch (error) {
      console.error("Error disconnecting snap:", error);
      // Still mark as disconnected even if the call fails
      window.dispatchEvent(
        new CustomEvent("metamask_connection_updated", {
          detail: { connected: false },
        }),
      );
    }
  }

  async importWallet(seedPhrase: string): Promise<void> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");

    // First ensure connection
    await this.connectSnap();

    const requestKey = "importWallet";
    if (this.shouldThrottle(requestKey)) {
      throw new Error("Request throttled: Try again in a few seconds");
    }

    try {
      await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "importDogecoinFromMnemonic",
            params: { mnemonic: seedPhrase },
          },
        },
      });

      localStorage.setItem("doge_wallet_imported", "true");
      // Reset cache to force retrieving new wallet details
      this.resetCache();

      console.log("Wallet imported successfully");
    } catch (error) {
      console.error("Error importing wallet:", error);
      throw error;
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  async getState(): Promise<any | undefined> {
    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");

    // This is a critical operation that should not be throttled
    const requestKey = "getState";

    try {
      return await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: { method: "getState" },
        },
      });
    } catch (error) {
      console.warn("Failed to get state from snap:", error);
      return undefined;
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  async getAddress(addressIndex: number = 0): Promise<string> {
    // Check cache first for performance
    if (this.cache.address) {
      const now = Date.now();
      if (now - this.cache.address.timestamp < this.CACHE_TTL) {
        return this.cache.address.value;
      }
    }

    // Handle throttling to prevent excessive requests
    const requestKey = `getAddress-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.address) {
        return this.cache.address.value;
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
        return this.cache.disconnectedAddress.value;
      }
      throw new Error("Not connected to MetaMask");
    }

    const { ethereum } = window;
    if (!ethereum) {
      this.markRequestComplete(requestKey);
      throw new Error("MetaMask is not installed");
    }

    try {
      // Keep it simple and reliable using the documented MetaMask API
      const address = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: { method: DOGGYFI_METHODS.GET_ADDRESS, params: { addressIndex } },
        },
      });

      // Validate the result
      if (!address || typeof address !== "string" || !address.startsWith('D')) {
        throw new Error("Invalid address format received from wallet");
      }

      // Cache the result
      console.log(`Address retrieved: ${address}`);
      this.cache.address = { value: address, timestamp: Date.now() };
      
      // Store in localStorage for recovery
      localStorage.setItem("doge_cached_address", address);
      localStorage.setItem("doge_using_cached_address", "false");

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

      return address;
    } catch (error) {
      this.markRequestComplete(requestKey);
      throw error;
    }
  }

  async getBalance(addressIndex: number = 0): Promise<string> {
    // First, ensure we have an address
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

    // Handle throttling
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

    // EXTREMELY AGGRESSIVE RETRY IMPLEMENTATION:
    // This implements a continuous aggressive retry mechanism with dynamic backoff 
    // that will keep trying until successful or until a maximum time limit is reached
    // with special handling for timeout errors

    // Track total time spent attempting
    const startTime = Date.now();
    const MAX_ATTEMPT_TIME = 120000; // 120 seconds max total attempt time (2 minutes)
    const MAX_ATTEMPT_COUNT = 50;    // High limit on number of attempts
    const MAX_CONSECUTIVE_TIMEOUTS = 5; // How many timeouts before trying alternative approach
    
    let attemptCount = 0;
    let lastError: Error | null = null;
    let usingProgressiveBackoff = false;
    let consecutiveTimeouts = 0;
    let usingAlternativeApproach = false;

    // Publish attempt events for UI feedback
    window.dispatchEvent(new CustomEvent('doge-wallet-sync-start', { 
      detail: { type: 'balance' } 
    }));

    // Helper functions to categorize errors for better handling
    const isTimeoutError = (err: any): boolean => {
      return (
        (err?.message?.includes("failed to respond to the request in time")) || 
        (err?.message?.includes("Balance request timeout")) ||
        (err?.code === -32603 && err?.message?.includes("timeout"))
      );
    };
    
    const isMethodNotFoundError = (err: any): boolean => {
      return (
        (err?.message?.includes("Method not found")) || 
        (err?.code === -32601) || // Standard RPC method not found code
        (err?.code === -32603 && err?.message?.includes("Method not found"))
      );
    };
    
    const isSnapVersionIssue = (err: any): boolean => {
      return (
        (err?.message?.includes("version")) || 
        (err?.message?.includes("incompatible")) ||
        (err?.code === -32603 && err?.message?.includes("version"))
      );
    };

    // Cache setup check - if we have a cached balance, we'll be more patient
    const hasCachedData = !!this.cache.balance;

    try {
      console.log(`Starting balance fetch with ${hasCachedData ? 'cached data available' : 'no cache available'}`);
      
      // Continue trying until we succeed or hit time/attempt limits
      while (Date.now() - startTime < MAX_ATTEMPT_TIME && attemptCount < MAX_ATTEMPT_COUNT) {
        attemptCount++;
        try {
          // Always log attempts for critical operations like balance fetch
          console.log(`Aggressive balance fetch attempt ${attemptCount} starting...`);
          
          // Dispatch progress event
          window.dispatchEvent(new CustomEvent('doge-wallet-sync-progress', { 
            detail: { 
              type: 'balance', 
              attempt: attemptCount,
              message: `Fetching balance (attempt ${attemptCount})...` 
            } 
          }));
          
          // Wrap in a try-catch to handle specific errors
          let balance;
          try {
            // Use a timeout promise to prevent hanging
            const timeoutPromise = new Promise((_, reject) => {
              // Longer timeout if we're using alternative approach
              const timeout = usingAlternativeApproach ? 10000 : 5000;
              setTimeout(() => reject(new Error("Balance request timeout")), timeout);
            });
            
            // Before we make any requests, check if we've had method not found errors
            // If so, we'll try a different method naming strategy on every third attempt
            // Use documented method names from DoggyFi 
            // Use the documented method name from DoggyFi
            // Try the plain method name ('getBalance') as a fallback if we've had method not found errors
            const useAltMethodName = isMethodNotFoundError(lastError);
            const methodName = useAltMethodName ? "getBalance" : DOGGYFI_METHODS.GET_BALANCE;
            
            console.log(`Attempting balance fetch using method: ${methodName}`);
            
            // Keep it simple like the successful getAddress implementation
            const requestParams = {
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { method: methodName, params: { addressIndex } },
              },
            };
            
            // Make the balance request with our constructed parameters
            const balancePromise = ethereum.request(requestParams);
            
            // Race the promises to handle timeouts
            balance = await Promise.race([balancePromise, timeoutPromise]);
          } catch (specificError: any) {
            // Check for the specific "reduce" error
            if (specificError instanceof Error && specificError.message.includes("Cannot read properties of undefined (reading 'reduce')")) {
              console.warn(`Balance fetch attempt ${attemptCount} failed due to reduce error`);
              
              // Try the reduce error workaround directly - using special parameters to bypass UTXO
              try {
                console.log("Attempting reduce error workaround...");
                const workaroundBalance = await ethereum.request({
                  method: "wallet_invokeSnap",
                  params: {
                    snapId: SNAP_ID,
                    request: { 
                      method: DOGGYFI_METHODS.GET_BALANCE, 
                      params: { 
                        addressIndex,
                        skipUtxoProcessing: true // Special parameter to avoid the reduce error
                      }
                    },
                  },
                });
                return workaroundBalance; // If successful, return immediately
              } catch (workaroundError) {
                console.warn("Reduce error workaround failed:", workaroundError);
                // Continue with normal retry process
              }
              
              // If we have a cached balance but need fresh data, continue retrying
              if (this.cache.balance && !usingProgressiveBackoff) {
                // Set flag to use progressive backoff on subsequent attempts
                usingProgressiveBackoff = true;
                console.log("Continuing with progressive backoff for balance refresh");
              }
              throw new Error("MetaMask snap failed with reduce error, will retry aggressively");
            }
            
            // Handle Method not found errors specifically
            if (isMethodNotFoundError(specificError)) {
              console.warn(`Balance fetch attempt ${attemptCount} failed with Method not found error`);
              // After a few method not found errors, try alternative approach
              if (attemptCount > 3 && !usingAlternativeApproach) {
                usingAlternativeApproach = true;
                console.log("Switching to alternative method naming due to Method not found errors");
              }
              throw new Error("Method not found in MetaMask Snap, will try alternative method names");
            }
            
            // Handle timeout errors - common in mobile environments
            if (isTimeoutError(specificError)) {
              console.warn(`Balance fetch attempt ${attemptCount} timed out, will retry with different strategy`);
              // Optimize next attempt timing
              usingProgressiveBackoff = true;
              throw specificError;
            }
            
            // Handle snap version issues
            if (isSnapVersionIssue(specificError)) {
              console.warn(`Balance fetch attempt ${attemptCount} failed due to possible version incompatibility`);
              // Force using alternative approach for version issues
              usingAlternativeApproach = true;
              usingProgressiveBackoff = true;
              throw new Error("Possible Snap version incompatibility, trying alternative methods");
            }
            
            // For other errors, just rethrow
            throw specificError;
          }

          // Ensure balance is valid
          let balanceStr = "0";
          if (balance !== null && balance !== undefined) {
            balanceStr = typeof balance === "string" ? balance : String(balance);
          } else {
            console.warn("Received null/undefined balance from snap, using default 0");
          }
          
          // Parse the balance value, handling potential errors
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
          console.error(`Balance fetch attempt ${attemptCount} failed:`, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          
          // Track consecutive timeout errors
          if (isTimeoutError(lastError)) {
            consecutiveTimeouts++;
            console.warn(`Consecutive timeout errors: ${consecutiveTimeouts}/${MAX_CONSECUTIVE_TIMEOUTS}`);
            
            // After multiple timeouts, try a completely different approach
            if (consecutiveTimeouts >= MAX_CONSECUTIVE_TIMEOUTS && !usingAlternativeApproach) {
              usingAlternativeApproach = true;
              usingProgressiveBackoff = true; // Also use longer waits between attempts
              console.warn('Switching to alternative balance retrieval method after multiple timeouts');
            }
          } else {
            // Reset the timeout counter on non-timeout errors
            consecutiveTimeouts = 0;
          }
          
          // Dispatch error event
          window.dispatchEvent(new CustomEvent('doge-wallet-sync-error', { 
            detail: { 
              type: 'balance', 
              attempt: attemptCount,
              error: lastError.message 
            } 
          }));
          
          // Dynamic backoff strategy based on the type of failure and attempt count
          let backoffDelay = 0;
          
          if (isTimeoutError(lastError)) {
            // Use longer backoffs for timeout errors
            backoffDelay = Math.min(2000 * Math.min(consecutiveTimeouts + 1, 5), 12000);
          } else if (usingProgressiveBackoff) {
            // Progressive backoff: 1.5s, 3s, 4.5s... 
            backoffDelay = Math.min(1500 * Math.min(attemptCount, 5), 10000);
          } else {
            // Aggressive initial strategy: 200ms, 400ms, 800ms, 1.6s, 3.2s
            backoffDelay = Math.min(200 * Math.pow(2, Math.min(attemptCount - 1, 5)), 4000);
          }
          
          console.log(`Retrying balance fetch in ${backoffDelay}ms... (attempt ${attemptCount+1} coming up)`);
          await new Promise(resolve => setTimeout(resolve, backoffDelay));
        }
      }

      console.warn(`Exhausted balance fetch attempts: ${attemptCount} attempts over ${(Date.now() - startTime)/1000}s`);
      
      // Dispatch timeout event
      window.dispatchEvent(new CustomEvent('doge-wallet-sync-timeout', { 
        detail: { type: 'balance', attempts: attemptCount } 
      }));
      
      // FALLBACK STRATEGY: Use cached data when available
      if (this.cache.balance) {
        console.warn(`Using cached balance (${this.cache.balance.value}) after ${attemptCount} failed attempts`);
        return this.cache.balance.value;
      }
      
      // If we have absolutely no data and all retries failed, return 0 as last resort
      console.error("All balance fetch attempts failed and no cache available, returning 0");
      return "0";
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

    // Handle disconnected state gracefully 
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

    try {
      // Consistent approach matching the same pattern as getAddress and getBalance
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: { method: DOGGYFI_METHODS.GET_TRANSACTIONS, params: { addressIndex } },
        },
      });

      if (Array.isArray(result)) {
        // Process and cache the results
        this.cache.transactions = { value: result, timestamp: Date.now() };
        
        // Format and return the transactions
        return result;
      }
      
      throw new Error("Invalid transaction data received from wallet");
    } catch (error) {
      console.error("Error fetching transactions:", error);
      
      // If we have cached data, return it on error
      if (this.cache.transactions) {
        return this.cache.transactions.value;
      }
      
      // If all else fails, return empty array
      return [];
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  async sendTransaction(
    toAddress: string,
    amountInSatoshi: number,
    addressIndex: number = 0,
    devFeeConfig: any = DEV_FEE_CONFIG
  ): Promise<string> {
    // First make sure we have an address and are connected
    await this.getAddress(addressIndex);

    const { ethereum } = window;
    if (!ethereum) {
      throw new Error("MetaMask is not installed");
    }

    // Process the developer fee configuration
    const processedDevFeeConfig = processDevFeeConfig(devFeeConfig);
    if (processedDevFeeConfig) {
      console.log("Using developer fee configuration:", processedDevFeeConfig);
    }

    // Use the parameters from the function
    const params = {
      addressIndex,
      toAddress,
      amountInSatoshi,
      devFeeConfig: processedDevFeeConfig,
    };

    // Aggressive retry logic for transaction sending
    let lastError = null;
    let retries = 0;
    const MAX_RETRIES = 3;

    while (retries < MAX_RETRIES) {
      try {
        // Use the documented method name
        console.log(`Transaction attempt ${retries + 1} with params:`, params);
        
        const txId = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { 
              method: DOGGYFI_METHODS.MAKE_TRANSACTION,
              params
            },
          },
        });
        
        // Success! Return the transaction ID
        console.log(`Transaction successful! TxID: ${txId}`);
        return txId;
      } catch (error) {
        lastError = error;
        console.error(`Transaction attempt ${retries + 1} failed:`, error);
        
        // Increment retry counter
        retries++;
        
        if (retries < MAX_RETRIES) {
          // Wait a bit before retrying (increasing backoff)
          const delay = 1000 * Math.pow(2, retries);
          console.log(`Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    // If we get here, all retries failed
    throw lastError || new Error("Failed to send transaction after multiple attempts");
  }

  // We'll add additional methods for handling DRC-20 tokens, Dunes tokens, etc.
  // For now, this provides the most critical functionality.
}

export const snapService = SnapService.getInstance();