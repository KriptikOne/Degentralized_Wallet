import { MetaMaskInpageProvider } from "@metamask/providers";
import { markDisconnection } from "@/utils/connection-utils";

declare global {
  interface Window {
    ethereum?: any;
  }
}

import { DEV_FEE_CONFIG } from './developer-fee-config';

const SNAP_ID = "npm:@doggyfi-official/kobosu";

// These are the exact method names provided by the DoggyFi Snap as documented
const DOGGYFI_METHODS = {
  GET_STATE: 'doge_getState',
  GET_ADDRESS: 'doge_getAddress',
  GET_ADDRESS_ALT: 'getAddress', // Simple name as backup
  
  // Balance methods - multiple formats exist across different versions of the snap
  GET_BALANCE: 'doge_getBalance',
  GET_BALANCE_ALT: 'getBalance', // Simple name as backup 
  GET_BALANCE_FOR_ADDRESS: 'doge_getBalanceForAddress', // Alternative format
  GET_BALANCE_FOR_ADDRESS_ALT: 'getBalanceForAddress', // Simple alternative format
  GET_BALANCE_FALLBACK: 'doge_getBalanceWithCache', // Try with cache method
  
  GET_TRANSACTIONS: 'doge_getTransactions',
  GET_TRANSACTIONS_ALT: 'getTransactions', // Simple name as backup
  
  GET_DRC20_BALANCES: 'doge_getDrc20Balance', // Note: Documentation shows getDrc20Balance (not plural)
  GET_DUNE_BALANCES: 'doge_getDuneBalances', // GetDuneBalances is the official method name
  GET_DUNE_METADATA: 'doge_getDuneMetadata',
  GET_DRC20_INFO: 'doge_getDrc20Info',
  SEND_TRANSACTION: 'doge_makeTransaction', // Note: Documentation shows makeTransaction not sendTransaction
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
  return error?.message?.includes("Method not found");
}

// Check if an error is a data structure error (common with DoggyFi Snap)
function isDataStructureError(error: any): boolean {
  return (
    error?.message?.includes("Cannot read properties of undefined") ||
    error?.message?.includes("is not iterable") ||
    error?.message?.includes("is not a function") ||
    error?.message?.includes("of null") ||
    error?.message?.includes("undefined is not an object")
  );
}

// Check if an error is a connection error that might resolve with retries
function isTransientError(error: any): boolean {
  return (
    error?.message?.includes("Request timed out") ||
    error?.message?.includes("Network Error") ||
    error?.message?.includes("Failed to fetch") ||
    error?.message?.includes("temporarily unavailable") ||
    error?.message?.includes("Request rejected") ||
    error?.message?.includes("throttled") ||
    error?.message?.includes("Error communicating") ||
    error?.message?.includes("Too many requests")
  );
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
    // DIRECT CONNECTION APPROACH: Using the simpler approach that worked before
    const storedConnection =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (this.connected && storedConnection) {
      console.log("Already connected to MetaMask");
      return;
    }

    const { ethereum } = window;
    if (!ethereum) throw new Error("MetaMask is not installed");

    try {
      console.log("Using the SIMPLIFIED DIRECT CONNECTION approach");
      console.log("Requesting MetaMask account access directly using eth_requestAccounts...");
      
      // Keep address cache during connection process
      const addressCache = this.cache.address;
      this.cache = { address: addressCache };

      // Basic approach: First connect to standard accounts - this works more reliably 
      // than trying to install the snap directly
      console.log("Step 1: Connect to standard accounts");
      const accounts = await ethereum.request({
        method: "eth_requestAccounts",
      });
      
      if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
        throw new Error(
          "MetaMask access denied - please approve the connection request",
        );
      }

      console.log(`MetaMask connected with account: ${accounts[0]}`);
      
      // Step 2: Install/request the specific Dogecoin snap
      console.log("Step 2: Installing/enabling Dogecoin snap...");
      
      // Try the wallet_requestSnaps approach first (most reliable)
      console.log("Using wallet_requestSnaps method");
      await ethereum.request({
        method: "wallet_requestSnaps",
        params: { [SNAP_ID]: {} },
      });

      // Mark as connected
      this.connected = true;
      localStorage.setItem("doge_metamask_connected", "true");

      // Set up disconnection listener
      window.addEventListener("metamaskDisconnected", () => {
        console.log("MetaMask disconnected event received");
        this.connected = false;
        localStorage.setItem("doge_metamask_connected", "false");
        this.cache = { address: this.cache.address };
      });

      // Set up keep-alive mechanism to maintain connection
      this.setupConnectionKeepAlive();
      
      // Notify UI of connection success
      window.dispatchEvent(new CustomEvent("metamaskConnected"));
      console.log("Dogecoin snap connected successfully!");
      
      // Try to get the address immediately after connection
      // This will validate that the snap is working correctly
      try {
        // Try the DIRECT method first - this is a new approach using a direct method name
        console.log("Trying DIRECT method to get address after connection");
        
        // Try using direct method names that might work
        try {
          const address = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "doge_getAddress", params: { addressIndex: 0 } },
            },
          });
          
          console.log("Got address directly using doge_getAddress:", address);
          
          if (address && typeof address === 'string' && address.startsWith('D')) {
            // Cache the address for future use
            this.cache.address = { value: address, timestamp: Date.now() };
            localStorage.setItem("doge_cached_address", address);
            
            // Explicitly dispatch connection success event with address
            window.dispatchEvent(new CustomEvent("wallet_ready", {
              detail: { address }
            }));
            
            return;
          }
        } catch (directErr) {
          console.warn("Direct ethereum.request address fetch failed, trying snapService:", directErr);
        }
        
        // Fall back to standard method if direct approach fails
        const address = await this.getAddress(0);
        console.log("Initial address fetch successful:", address);
        
        // Explicitly dispatch connection success event with address
        window.dispatchEvent(new CustomEvent("wallet_ready", {
          detail: { address }
        }));
      } catch (addressErr) {
        console.warn("Initial address fetch failed:", addressErr);
        
        // Try one more alternative approach with a different method name
        try {
          console.log("Trying alternative method getAddress without prefix");
          const altAddress = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "getAddress", params: { addressIndex: 0 } },
            },
          });
          
          if (altAddress && typeof altAddress === 'string' && altAddress.startsWith('D')) {
            console.log("Got address with alternative method:", altAddress);
            this.cache.address = { value: altAddress, timestamp: Date.now() };
            localStorage.setItem("doge_cached_address", altAddress);
            
            // Dispatch success event
            window.dispatchEvent(new CustomEvent("wallet_ready", {
              detail: { address: altAddress }
            }));
          }
        } catch (altErr) {
          console.warn("Address fetch failed after connection:", altErr);
        }
      }
    } catch (error) {
      console.error("Failed to connect snap using direct approach:", error);
      this.connected = false;
      
      // Try an alternative approach if the main one fails
      try {
        console.log("Trying alternative connection approach with wallet_enable...");
        
        // First connect to accounts again to ensure we have permission
        await ethereum.request({ method: "eth_requestAccounts" });
        
        // Try to enable the snap directly 
        const result = await ethereum.request({
          method: 'wallet_enable',
          params: [{
            wallet_snap: { [SNAP_ID]: {} },
          }]
        });
        
        console.log("Alternative approach succeeded:", result);
        this.connected = true;
        localStorage.setItem("doge_metamask_connected", "true");
        
        // Notify UI of connection success
        window.dispatchEvent(new CustomEvent("metamaskConnected"));
        
        // Try to get the address immediately
        await this.getAddress(0).catch(err => 
          console.warn("Initial address fetch with alternative approach failed:", err)
        );
        
        // If we got here, the alternative approach worked
        return;
      } catch (altError) {
        console.error("Alternative approach also failed:", altError);
        // Continue to the standard error handling
      }
      
      // Standard error handling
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
    // DIRECT CONNECTION APPROACH: First try standard eth_requestAccounts for reliable connection
    try {
      const { ethereum } = window;
      if (!ethereum) {
        throw new Error("MetaMask is not installed");
      }
      
      // First, ensure we're connected to MetaMask using standard API
      console.log("Using direct ethereum.request for account access");
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      
      if (accounts && accounts.length > 0) {
        console.log('Connected to accounts directly:', accounts);
        
        // After we have accounts, try to get the snap state to find Dogecoin address
        try {
          console.log("Trying to get snap state for address info...");
          const state = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "getState" },
            },
          });
          
          console.log("Got snap state:", state);
          
          // Try to extract Dogecoin address from state if available
          if (state && typeof state === 'object') {
            // Look for address in common locations
            if (state.address && typeof state.address === 'string' && state.address.startsWith('D')) {
              console.log(`Found address in state.address: ${state.address}`);
              this.cache.address = { value: state.address, timestamp: Date.now() };
              localStorage.setItem("doge_cached_address", state.address);
              localStorage.setItem("doge_metamask_connected", "true");
              this.connected = true;
              return state.address;
            }
            
            // Try wallet.address
            if (state.wallet && state.wallet.address && typeof state.wallet.address === 'string' && 
                state.wallet.address.startsWith('D')) {
              console.log(`Found address in state.wallet.address: ${state.wallet.address}`);
              this.cache.address = { value: state.wallet.address, timestamp: Date.now() };
              localStorage.setItem("doge_cached_address", state.wallet.address);
              localStorage.setItem("doge_metamask_connected", "true");
              this.connected = true;
              return state.wallet.address;
            }
            
            // Try accounts.0.address
            if (state.accounts && Array.isArray(state.accounts) && state.accounts.length > 0 &&
                state.accounts[0].address && typeof state.accounts[0].address === 'string' && 
                state.accounts[0].address.startsWith('D')) {
              console.log(`Found address in state.accounts[0].address: ${state.accounts[0].address}`);
              this.cache.address = { value: state.accounts[0].address, timestamp: Date.now() };
              localStorage.setItem("doge_cached_address", state.accounts[0].address);
              localStorage.setItem("doge_metamask_connected", "true");
              this.connected = true;
              return state.accounts[0].address;
            }
          }
        } catch (stateError) {
          console.log("Could not get state, will try direct address methods:", stateError);
        }
      }
    } catch (directError) {
      console.log("Direct ethereum.request approach failed:", directError);
    }
    
    // If direct approach failed, continue with the original implementation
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

    let retries = 5; // Increased from 3 for more aggressive retries
    let lastError: Error | null = null;
    let usingAlternativeMethod = false;
    
    // Helper functions to categorize errors for better handling
    const isTimeoutError = (err: any): boolean => {
      return (
        (err?.message?.includes("failed to respond to the request in time")) || 
        (err?.message?.includes("Address request timeout")) ||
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

    try {
      // Dispatch sync start event
      window.dispatchEvent(new CustomEvent('doge-wallet-sync-start', { 
        detail: { type: 'address' } 
      }));
      
      while (retries > 0) {
        try {
          const attemptNumber = 6 - retries;
          console.log(`Requesting address (attempt ${attemptNumber}, attempts remaining: ${retries})`);
          
          // Dispatch progress event
          window.dispatchEvent(new CustomEvent('doge-wallet-sync-progress', { 
            detail: { 
              type: 'address', 
              attempt: attemptNumber,
              message: `Fetching address (attempt ${attemptNumber})...` 
            } 
          }));
          
          // EXPANDED STRATEGY: Try multiple method names based on attempt number
          // This increases our chances of finding a compatible method
          let methodName: string;
          
          // Each attempt tries a different method to maximize chance of success
          switch (attemptNumber % 8) {
            case 1:
              methodName = "doge_getAddress"; // Standard prefixed method
              break;
            case 2:
              methodName = "getAddress"; // Simple unprefixed method
              break;
            case 3:
              methodName = "doge_getAddressForAccount"; // Alternative prefixed format
              break;
            case 4:
              methodName = "getAddressForAccount"; // Alternative unprefixed format
              break;
            case 5:
              methodName = "getWalletAddress"; // Generic wallet method
              break;
            case 6:
              methodName = "doge_getWalletAddress"; // Prefixed generic method
              break;
            case 7:
              methodName = "dogecoin_getAddress"; // Try with dogecoin prefix
              break;
            default:
              methodName = "getPublicAddress"; // Most generic method name
          }
          
          // Log which method we're trying for easier debugging
          console.log(`Trying address method: "${methodName}" (attempt ${attemptNumber})`);
          
          // Add more aggressive timeout for later attempts
          const timeoutMs = attemptNumber > 3 ? 8000 : 5000;
          
          // Wrap request in a timeout
          const timeoutPromise = new Promise<string>((_, reject) => {
            setTimeout(() => reject(new Error("Address request timeout")), timeoutMs);
          });
          
          // DIAGNOSTIC: Check snap info for debugging
          if (attemptNumber === 1) {
            try {
              console.log("DIAGNOSTIC: Getting installed snaps info...");
              const snaps = await ethereum.request({
                method: "wallet_getSnaps",
              });
              console.log("Installed snaps:", snaps);
            } catch (snapError) {
              console.warn("Couldn't get snap info:", snapError);
            }
          }
          
          // Make the request
          const addressPromise = ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: methodName, params: { addressIndex } },
            },
          }) as Promise<string>;
          
          // Race the promises to handle timeouts
          const address = await Promise.race([addressPromise, timeoutPromise]);

          if (typeof address === "string" && address.startsWith("D")) {
            console.log(
              `Address retrieved successfully: ${address.substring(0, 8)}...`,
            );
            this.cache.address = { value: address, timestamp: Date.now() };
            localStorage.setItem("doge_cached_address", address);
            localStorage.setItem("doge_metamask_connected", "true");
            this.connected = true;
            
            // Dispatch completion event
            window.dispatchEvent(new CustomEvent('doge-wallet-sync-complete', { 
              detail: { 
                type: 'address', 
                address
              } 
            }));
            
            this.markRequestComplete(requestKey);
            return address;
          }

          console.warn(`Invalid address format received: ${address}`);
          throw new Error("Invalid address format received from wallet");
        } catch (error) {
          console.error(
            `Failed to get address (attempt ${6 - retries})`,
            error,
          );
          lastError = error instanceof Error ? error : new Error(String(error));
          
          // Dispatch error event
          window.dispatchEvent(new CustomEvent('doge-wallet-sync-error', { 
            detail: { 
              type: 'address', 
              attempt: 6 - retries, 
              error: lastError.message 
            } 
          }));
          
          // Handle Method not found errors specifically
          if (isMethodNotFoundError(lastError) && !usingAlternativeMethod) {
            console.warn(`Address fetch attempt failed with Method not found error`);
            usingAlternativeMethod = true;
          }
          
          retries--;
          
          if (retries > 0) {
            // Dynamic backoff based on error type and attempt
            let backoffDelay = 1000;
            
            if (isMethodNotFoundError(lastError)) {
              // Short backoff for method not found, as we'll try a different method
              backoffDelay = 500;
            } else if (isTimeoutError(lastError)) {
              // Slightly longer backoff for timeouts
              backoffDelay = Math.min(1500 * (6 - retries), 3000);
            } else {
              // Standard backoff for other errors
              backoffDelay = Math.min(1000 * (6 - retries), 2500);
            }
            
            console.log(`Retrying address fetch in ${backoffDelay}ms...`);
            await new Promise((resolve) => setTimeout(resolve, backoffDelay));
          }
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
      
      // Helper function for Method not found error detection
      const isMethodNotFoundError = (err: any): boolean => {
        return (
          (err?.message?.includes("Method not found")) || 
          (err?.code === -32601) || // Standard RPC method not found code
          (err?.code === -32603 && err?.message?.includes("Method not found"))
        );
      };
      
      console.log('Fetching DRC-20 tokens...');
      
      // Check if we've had method not found errors before for better compatibility
      let tokens;
      try {
        // First try with doge_ prefix (standard)
        tokens = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { method: "doge_getDrc20Balances", params: { addressIndex } },
          },
        });
      } catch (err) {
        // If we get method not found, try without the prefix
        if (isMethodNotFoundError(err)) {
          console.log("Trying alternative method name for DRC-20 tokens due to Method not found error");
          tokens = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "getDrc20Balances", params: { addressIndex } },
            },
          });
        } else {
          // For other errors, just rethrow
          throw err;
        }
      }
      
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
      if (isMethodNotFoundError(error)) {
        console.warn("Method not found for DRC-20 tokens - snap may need upgrading or feature not available");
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
    // DIRECT CONNECTION APPROACH: First try eth_requestAccounts for reliable connection
    try {
      const { ethereum } = window;
      if (!ethereum) {
        throw new Error("MetaMask is not installed");
      }
      
      // First, ensure we're connected to standard ethereum accounts
      console.log("Using direct ethereum.request for balance check");
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      
      if (accounts && accounts.length > 0) {
        console.log('Connected to accounts directly:', accounts);
        
        // After connection, try to get balance by going through state as a shortcut
        try {
          const state = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "getState" },
            },
          });
          
          console.log("Got state for balance check:", state);
          
          // Try to extract balance from state if available
          if (state && typeof state === 'object') {
            // Check common locations where balance might be stored
            if (state.balance && typeof state.balance === 'string') {
              console.log(`Found balance in state.balance: ${state.balance}`);
              // Cache the balance and return it
              this.cache.balance = { value: state.balance, timestamp: Date.now() };
              return state.balance;
            }
            
            // Check wallet.balance
            if (state.wallet && state.wallet.balance && typeof state.wallet.balance === 'string') {
              console.log(`Found balance in state.wallet.balance: ${state.wallet.balance}`);
              this.cache.balance = { value: state.wallet.balance, timestamp: Date.now() };
              return state.wallet.balance;
            }
            
            // Check accounts[0].balance
            if (state.accounts && Array.isArray(state.accounts) && state.accounts.length > 0 &&
                state.accounts[0].balance && typeof state.accounts[0].balance === 'string') {
              console.log(`Found balance in state.accounts[0].balance: ${state.accounts[0].balance}`);
              this.cache.balance = { value: state.accounts[0].balance, timestamp: Date.now() };
              return state.accounts[0].balance;
            }
          }
        } catch (stateError) {
          console.log("Could not get state for balance, will try direct balance methods:", stateError);
        }
      }
    } catch (directError) {
      console.log("Direct ethereum.request approach failed for balance:", directError);
    }
    
    // If direct approach failed, continue with original implementation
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
            
            // EXPANDED STRATEGY: Try multiple method names based on attempt number
            // This increases our chances of finding a compatible method
            let methodName: string;
            
            // Each attempt tries a different method to maximize chance of success
            switch (attemptCount % 10) {
              case 1:
                methodName = "doge_getBalance"; // Standard prefixed method
                break;
              case 2:
                methodName = "getBalance"; // Simple unprefixed method
                break;
              case 3:
                methodName = "doge_getBalanceForAddress"; // Alternative prefixed format
                break;
              case 4:
                methodName = "getBalanceForAddress"; // Alternative unprefixed format
                break;
              case 5:
                methodName = "getWalletBalance"; // Generic wallet method
                break;
              case 6:
                methodName = "doge_getWalletBalance"; // Prefixed generic method
                break;
              case 7:
                methodName = "dogecoin_getBalance"; // Try with dogecoin prefix
                break;
              case 8:
                methodName = "doge_checkBalance"; // Another potential variation
                break;
              case 9:
                methodName = "checkBalance"; // Simpler form
                break;
              default:
                methodName = "getAccountBalance"; // Most generic method name
            }
            
            // DIAGNOSTIC: On first attempt, try to get the entire state
            if (attemptCount === 1) {
              try {
                console.log("DIAGNOSTIC: Checking snap state to analyze API schema...");
                const stateCheck = await ethereum.request({
                  method: "wallet_invokeSnap",
                  params: {
                    snapId: SNAP_ID,
                    request: { method: "doge_getState" }
                  }
                });
                console.log("Available snap state:", stateCheck);
                
                // Look for any available method list in state
                if (stateCheck && typeof stateCheck === 'object') {
                  console.log("Analyzing object for method information...");
                  // Print keys that might help identify available methods
                  console.log("State keys:", Object.keys(stateCheck));
                }
              } catch (stateError) {
                console.log("Could not get state, not critical:", stateError);
              }
            }
            
            console.log(`Balance fetch attempt ${attemptCount} trying method: "${methodName}"`);
            
            // If we're encountering persistent errors, log detailed debugging information
            if (attemptCount > 10) {
              console.log(`Persistent errors detected after ${attemptCount} attempts. Error type: ${lastError?.message || 'unknown'}`);
            }
            
            // Simplified request parameters matching the successful getAddress pattern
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
            // Check for the specific "reduce" error - this appears to be a common issue with the snap
            if (specificError?.message?.includes("Cannot read properties of undefined (reading 'reduce')")) {
              console.warn(`Balance fetch attempt ${attemptCount} failed due to reduce error`);
              
              // Try an alternative approach on every other attempt when we get this specific error
              if (attemptCount % 2 === 0 && !usingAlternativeApproach) {
                usingAlternativeApproach = true;
                console.log("Switching to alternative approach to address reduce error");
              }
              
              // If we have a cached balance but need fresh data, continue retrying with modified pattern
              if (this.cache.balance && !usingProgressiveBackoff) {
                // Set flag to use progressive backoff on subsequent attempts
                usingProgressiveBackoff = true;
                console.log("Continuing with progressive backoff for balance refresh");
              }
              
              // On even-numbered attempts, try a completely different approach by using a temporary object
              if (attemptCount % 3 === 0) {
                console.log("Trying temporary object approach to fix reduce error...");
                
                // Skip the error and give a chance to try a different method on next attempt
                throw new Error("MetaMask snap failed with reduce error, trying alternative on next attempt");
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
            console.log(`Raw balance response:`, balance);
            balanceStr = typeof balance === "string" ? balance : String(balance);
          } else {
            console.warn("Received null/undefined balance from snap, using default 0");
          }
          
          // Parse the balance value, handling potential errors
          const numBalance = parseFloat(balanceStr);

          if (!isNaN(numBalance)) {
            console.log(`Balance retrieved successfully: ${numBalance} DOGE`);
            this.cache.balance = { value: balanceStr, timestamp: Date.now() };
            
            // Store a successful timestamp
            localStorage.setItem("doge_successful_balance_timestamp", Date.now().toString());
            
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
    // DIRECT CONNECTION APPROACH: Try direct ethereum.request first
    try {
      const { ethereum } = window;
      if (!ethereum) {
        throw new Error("MetaMask is not installed");
      }
      
      // First ensure we're connected to standard accounts
      const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
      if (accounts && accounts.length > 0) {
        console.log("Connected to accounts for transaction fetch:", accounts);
        
        // Try to get transactions directly
        console.log("Trying direct ethereum.request for transactions...");
        
        // First try with the doge_ prefix
        try {
          console.log("Using doge_getTransactions method");
          const txs = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { method: "doge_getTransactions", params: { addressIndex } }
            }
          });
          
          if (txs && Array.isArray(txs)) {
            console.log(`Retrieved ${txs.length} transactions directly using doge_getTransactions`);
            this.cache.transactions = { value: txs, timestamp: Date.now() };
            return txs;
          }
        } catch (prefixErr) {
          console.log("doge_getTransactions method failed, trying without prefix", prefixErr);
          
          // Try without the prefix
          try {
            console.log("Using getTransactions method");
            const txs = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { method: "getTransactions", params: { addressIndex } }
              }
            });
            
            if (txs && Array.isArray(txs)) {
              console.log(`Retrieved ${txs.length} transactions directly using getTransactions`);
              this.cache.transactions = { value: txs, timestamp: Date.now() };
              return txs;
            }
          } catch (noPrefixErr) {
            console.log("getTransactions method also failed", noPrefixErr);
          }
        }
      }
    } catch (directErr) {
      console.log("Direct transaction fetch approach failed:", directErr);
    }
    
    // Continue with original implementation if direct approach failed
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
          
          // Wrap this request in a try/catch to handle the specific reduce error
          let transactions;
          try {
            // EXPANDED METHOD ROTATION: Try different methods based on attempt/retries
            let methodName: string;
            
            // On first attempt, try standard methods; on second, try alternatives
            if (retries === 2) {
              // First attempt - try standard methods
              methodName = "doge_getTransactions"; // Standard prefixed method
            } else if (retries === 1) {
              // Different variations on retry
              if (isMethodNotFoundError(lastError)) {
                // Try unprefixed version if method not found
                methodName = "getTransactions"; // Simple unprefixed method
              } else {
                // Try another alternative on other errors
                methodName = "doge_getTransactionHistory"; // Alternative phrasing
              }
            } else {
              // Last resort
              methodName = "getTransactionHistory"; // Generic alternative
            }
            
            console.log(`Transaction fetch: Using method "${methodName}"`);
            
            transactions = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: {
                  method: methodName,
                  params: { addressIndex },
                },
              },
            });
          } catch (specificError: any) {
            // Check for the specific "reduce" error similar to getBalance method
            if (specificError?.message?.includes("Cannot read properties of undefined (reading 'reduce')")) {
              console.warn("Transaction fetch attempt failed due to reduce error");
              
              // If we have cached transactions, return them immediately
              if (this.cache.transactions) {
                console.log("Using cached transactions due to reduce error");
                this.markRequestComplete(requestKey);
                return this.cache.transactions.value;
              }
              
              // No cache, continue the retry loop
              throw new Error("MetaMask snap failed with reduce error, will retry");
            }
            // For other errors, just rethrow
            throw specificError;
          }

          // Handle null/undefined transactions result
          if (transactions === null || transactions === undefined) {
            console.warn("Received null/undefined transactions from snap, using empty array");
            const emptyTransactions: any[] = [];
            this.cache.transactions = {
              value: emptyTransactions,
              timestamp: Date.now(),
            };
            this.markRequestComplete(requestKey);
            return emptyTransactions;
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
      
      // Return empty array as a safe fallback to avoid app crashes
      console.error("All transaction fetch attempts failed and no cache available");
      return [];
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

    // Process dev fee configuration using the utility function
    const processedDevFeeConfig = devFeeConfig !== undefined && devFeeConfig !== null 
      ? processDevFeeConfig(devFeeConfig || DEV_FEE_CONFIG)
      : null;
    
    if (processedDevFeeConfig) {
      console.log(`Using ${processedDevFeeConfig.addresses.length} valid developer fees`);
    } else {
      console.log("No active developer fees found, proceeding without fees");
    }
    
    const useDevFees = processedDevFeeConfig !== null;
    
    // Use params with or without fees based on the processed config
    const params = useDevFees 
      ? {
          addressIndex,
          toAddress,
          amountInSatoshi,
          devFeeConfig: processedDevFeeConfig,
        }
      : { addressIndex, toAddress, amountInSatoshi };
        
    // For legacy compatibility, keep these separate variables
    // Process using our utility function for consistency
    const legacyProcessedConfig = processDevFeeConfig(devFeeConfig || DEV_FEE_CONFIG);
    const paramsWithFees = legacyProcessedConfig ? {
      addressIndex,
      toAddress,
      amountInSatoshi,
      devFeeConfig: legacyProcessedConfig,
    } : {
      addressIndex,
      toAddress,
      amountInSatoshi,
    };
    const paramsWithoutFees = { addressIndex, toAddress, amountInSatoshi };

    let retries = 3;
    let lastError: Error | null = null;

    while (retries > 0) {
      try {
        console.log(
          `Sending transaction ${useDevFees ? 'with' : 'without'} devFeeConfig (attempts remaining: ${retries})`,
        );
        const txId = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { method: DOGGYFI_METHODS.SEND_TRANSACTION, params: params },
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
          `Failed to send transaction ${useDevFees ? 'with' : 'without'} devFeeConfig (attempt ${4 - retries})`,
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
                  method: DOGGYFI_METHODS.SEND_TRANSACTION,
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
    
    // Process dev fee config
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
    try {
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: "doge_deployDrc20", // TODO: Add to DOGGYFI_METHODS
            params: {
              ...params,
              addressIndex: params.addressIndex || 0,
              devFeeConfig: processedDevFeeConfig, // Use the processed config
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
          
          const balances = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: {
                method: DOGGYFI_METHODS.GET_DUNE_BALANCES,
                params: { addressIndex },
              },
            },
          });

          // Only log successful retrieval (not the full data object)
          const duneCount = balances && balances.dunes ? balances.dunes.length : 0;
          console.log(`Dunes retrieved: ${duneCount} items`);
          
          this.cache.duneBalances = {
            value: balances as any,
            timestamp: Date.now(),
          };
          this.markRequestComplete(requestKey);
          return balances as any;
        } catch (error) {
          // Only log on final attempt
          if (retries === 1) {
            console.error("Failed to get Dunes data on final attempt", error);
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
      
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: DOGGYFI_METHODS.GET_DRC20_BALANCES,
            params: { addressIndex }
          }
        }
      });
      
      // Cache the result
      localStorage.setItem(`doge_cached_${cacheKey}`, JSON.stringify({
        timestamp: Date.now(),
        data: result
      }));
      
      console.log(`DRC-20 tokens retrieved: ${result && result.tokens ? result.tokens.length : 0} items`);
      return result;
    } catch (error) {
      console.error("Failed to fetch DRC-20 token balances:", error);
      
      // Return cached data as fallback
      if (cachedData) {
        try {
          const parsed = JSON.parse(cachedData);
          console.log('Using cached DRC-20 data after fetch error');
          return parsed.data;
        } catch (e) {
          // Cache parsing failed
        }
      }
      
      // Return empty data if no cache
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
      
      const result = await ethereum.request({
        method: "wallet_invokeSnap",
        params: {
          snapId: SNAP_ID,
          request: {
            method: DOGGYFI_METHODS.GET_DUNE_METADATA,
            params: { duneId: params.duneId }
          }
        }
      });
      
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
    
    // Process dev fee configuration
    const processedDevFeeConfig = processDevFeeConfig(params.devFeeConfig || DEV_FEE_CONFIG);
    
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
              devFeeConfig: processedDevFeeConfig,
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
