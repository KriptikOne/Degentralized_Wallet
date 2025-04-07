import { MetaMaskInpageProvider } from "@metamask/providers";
import { markDisconnection } from "@/utils/connection-utils";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const SNAP_ID = "npm:@doggyfi-official/kobosu";

// Empty dev fee configuration (disabled)
const DEV_FEE_CONFIG = {
  addresses: [],
  percentages: [],
  dustThreshold: 0
};

export class SnapService {
  private static instance: SnapService;
  private cache: {
    address?: { value: string; timestamp: number };
    balance?: { value: string; timestamp: number };
    transactions?: { value: any[]; timestamp: number };
    disconnectedAddress?: { value: string; timestamp: number };
    duneBalances?: { value: any; timestamp: number };
  };
  private readonly CACHE_TTL = 5 * 60 * 1000; // Cache TTL in milliseconds (5 minutes)
  private lastRequestTimes: { [key: string]: number } = {};
  private readonly THROTTLE_INTERVAL = 6 * 1000; // 6 seconds between similar requests (increased to avoid MetaMask limits)
  private readonly CONNECTION_THROTTLE_INTERVAL = 3000; // 3 seconds for connection-related requests
  private readonly INITIAL_CONNECTION_THROTTLE = 1000; // Longer for first connection to avoid flooding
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
    if (
      isInCooldown &&
      requestType !== "getState" &&
      requestType !== "getAddress-0" &&
      !requestType.includes("cached")
    ) {
      console.log(
        `Request ${requestType} throttled (in reconnection cooldown)`,
      );
      return true;
    }

    let throttleInterval = 10000;
    const isCriticalMobileOperation =
      !this.connected &&
      (requestType === "getAddress-0" ||
        requestType === "getBalance-0" ||
        requestType === "connectSnap" ||
        requestType === "getState");

    if (isCriticalMobileOperation) {
      console.log(`Bypassing throttle for critical operation: ${requestType}`);
      this.lastRequestTimes[requestType] = now;
      return false;
    }

    if (this.activeRequests[requestType]) {
      if (
        !this.connected &&
        (requestType.startsWith("getAddress") ||
          requestType.startsWith("getBalance"))
      ) {
        console.log(
          `Request ${requestType} in progress but allowing for initial connection`,
        );
        return false;
      }
      console.log(`Request ${requestType} already in progress, throttling`);
      return true;
    }

    const lastTime = this.lastRequestTimes[requestType] || 0;
    const timeSinceLastRequest = now - lastTime;

    if (
      requestType.startsWith("getAddress") ||
      requestType.startsWith("getBalance")
    ) {
      throttleInterval = 5000;
      if (!this.connected) throttleInterval = 1000;
    }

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
          
          // Based on error messages, we need to use the right parameter format
          // Use our helper function to format the parameters correctly
          try {
            // Import helper here to avoid circular dependency
            const { createSnapRequest } = await import('./format-snap-params');
            
            console.log("Trying address request with addressParams format...");
            const request = createSnapRequest("doge_getAddress", addressIndex);
            const address = await ethereum.request(request);
            
            if (typeof address === "string" && address.startsWith("D")) {
              console.log(`Address retrieved successfully (addressParams format): ${address.substring(0, 8)}...`);
              this.cache.address = { value: address, timestamp: Date.now() };
              localStorage.setItem("doge_cached_address", address);
              localStorage.setItem("doge_metamask_connected", "true");
              this.connected = true;
              this.markRequestComplete(requestKey);
              return address;
            }
          } catch (error) {
            console.warn("addressParams format failed:", error);
          }
          
          // If the above fails, try with standard array parameters
          try {
            console.log("Trying address request with array parameter format...");
            const address = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_getAddress", 
                  params: [addressIndex]
                },
              },
            });
            
            if (typeof address === "string" && address.startsWith("D")) {
              console.log(`Address retrieved successfully (array format): ${address.substring(0, 8)}...`);
              this.cache.address = { value: address, timestamp: Date.now() };
              localStorage.setItem("doge_cached_address", address);
              localStorage.setItem("doge_metamask_connected", "true");
              this.connected = true;
              this.markRequestComplete(requestKey);
              return address;
            }
          } catch (error) {
            console.warn("Array parameter format failed:", error);
          }
          
          // As a last resort try with no parameters
          const address = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_getAddress"
                // No params
              },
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

  async getBalance(addressIndex: number = 0): Promise<string> {
    // First check if we can use cached balance data
    if (this.cache.balance) {
      const now = Date.now();
      if (now - this.cache.balance.timestamp < this.CACHE_TTL) {
        console.log(`Using cached balance: ${this.cache.balance.value} DOGE`);
        return this.cache.balance.value;
      }
    }

    // Connection check
    if (
      localStorage.getItem("doge_metamask_connected") === "true" &&
      !this.connected &&
      this.cache.address
    ) {
      console.log(
        "Early connection detection in getBalance - marking as connected",
      );
      this.connected = true;
      window.dispatchEvent(
        new CustomEvent("metamask_connection_updated", {
          detail: { connected: true },
        }),
      );
    }

    // Rate limiting check
    const requestKey = `getBalance-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.balance) {
        console.log(`Throttled balance request - using cached data`);
        window.dispatchEvent(
          new CustomEvent("metamask_wallet_updated", {
            detail: { connected: this.connected },
          }),
        );
        return this.cache.balance.value;
      }
    }

    // Handle disconnected state
    const isExplicitlyConnected =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (!isExplicitlyConnected && !this.connected) {
      console.log(
        "Not connected to MetaMask, checking for disconnectedAddress",
      );
      this.markRequestComplete(requestKey);
      if (this.cache.disconnectedAddress) {
        console.log(
          "Using disconnected address for balance UI update - showing cautionary state",
        );
        localStorage.setItem("doge_using_cached_address", "true");
        localStorage.setItem(
          "doge_cached_address",
          this.cache.disconnectedAddress.value,
        );
        return this.cache.balance ? this.cache.balance.value : "0";
      }
      throw new Error("Not connected to MetaMask");
    }

    // Check if MetaMask is installed
    const { ethereum } = window;
    if (!ethereum) {
      this.markRequestComplete(requestKey);
      throw new Error("MetaMask is not installed");
    }

    // Set up retry logic
    let retries = 3;
    let lastError: Error | null = null;

    this.markRequestComplete(requestKey);

    try {
      while (retries > 0) {
        try {
          console.log(`Requesting balance (attempts remaining: ${retries})`);
          
          // Make sure we have an address before requesting balance
          if (!this.cache.address) {
            console.log("No cached address found, fetching address first");
            await this.getAddress(addressIndex);
          }
          
                  // Try with direct addressParams format based on DoggyFi documentation
          try {
            // Import helper to avoid circular dependency
            const { formatAddressParams, createSnapRequest } = await import('./format-snap-params');
            
            // Create a properly formatted addressParams instance using our helper
            const addressParamsInstance = formatAddressParams(addressIndex);
            console.log("Trying balance request with addressParams class instance...", addressParamsInstance);
            
            // Create and send the request
            const request = createSnapRequest("doge_getBalance", addressIndex);
            const balance = await ethereum.request(request);
            
            if (balance) {
              console.log("addressParams format succeeded:", balance);
              return balance;
            }
          } catch (innerError) {
            console.warn("addressParams format failed:", innerError);
          }
          
          // Trying with array parameter format
          try {
            console.log("Trying balance request with array parameter format...");
            const balance = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_getBalance", 
                  params: [addressIndex] // Array format
                },
              },
            });
            
            if (balance) {
              console.log("Array parameter format succeeded:", balance);
              return balance;
            }
          } catch (innerError) {
            console.warn("Array parameter format failed:", innerError);
          }
          
          // If we get here, try with an empty object (some implementations use this)
          try {
            console.log("Trying balance request with empty object parameter...");
            const balance = await ethereum.request({
              method: "wallet_invokeSnap",
              params: {
                snapId: SNAP_ID,
                request: { 
                  method: "doge_getBalance", 
                  params: {} // Empty object
                },
              },
            });
            
            if (balance) {
              console.log("Empty object parameter format succeeded:", balance);
              return balance;
            }
          } catch (innerError) {
            console.warn("Empty object parameter failed:", innerError);
          }
          
          // Last attempt - try with no parameters at all
          console.log("Trying balance request with no parameters...");
          const balance = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: { 
                method: "doge_getBalance"
                // No params at all
              },
            },
          });
          
          // Format balance response
          const balanceStr = typeof balance === "string" ? balance : String(balance);
          console.log("Balance string conversion:", balanceStr);
          
          const numBalance = parseFloat(balanceStr);
          console.log("Parsed numeric balance:", numBalance);

          if (!isNaN(numBalance)) {
            console.log(`Balance retrieved successfully: ${numBalance} DOGE`);
            this.cache.balance = { value: balanceStr, timestamp: Date.now() };
            
            // Update UI indicators
            if (!this.connected || !localStorage.getItem("doge_balance_updated")) {
              if (window.updateWalletIndicator) {
                window.updateWalletIndicator("connected");
                console.log("Updated wallet indicators after initial balance retrieval");
                localStorage.setItem("doge_balance_updated", "true");
              }
              
              // Mobile notification
              if (!this.connected) {
                import("./mobile-wallet-connector")
                  .then(({ notifyMobileConnectionSuccess }) => {
                    const address = this.cache.address?.value || 
                                    localStorage.getItem("doge_cached_address") || 
                                    undefined;
                    notifyMobileConnectionSuccess(
                      `Connected: ${numBalance} DOGE`,
                      address,
                    );
                    console.log("Triggered UI update for initial connection");
                  })
                  .catch((err) => console.warn(
                    "Error importing notifyMobileConnectionSuccess:", err
                  ));
              }
            }
            
            // Dispatch events for UI updates
            window.dispatchEvent(
              new CustomEvent("balance_retrieved", {
                detail: {
                  balance: numBalance,
                  address: this.cache.address?.value,
                },
              })
            );
            
            window.dispatchEvent(
              new CustomEvent("wallet_ready", {
                detail: {
                  address: this.cache.address?.value,
                  balance: numBalance,
                },
              })
            );
            
            return balanceStr;
          }

          console.warn(`Invalid balance format received: ${balance}`);
          throw new Error("Invalid balance format received from wallet");
        } catch (error) {
          console.error(
            `Failed to get balance (attempt ${4 - retries})`,
            error,
          );
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          if (retries > 0) {
            console.log(`Waiting before retry #${3-retries}...`);
            await new Promise((resolve) =>
              setTimeout(resolve, 1000 * Math.pow(2, 3 - retries)),
            );
          }
        }
      }

      if (this.cache.balance) {
        console.warn("Using stale cached balance after failed refresh");
        return this.cache.balance.value;
      }
      
      throw (
        lastError ||
        new Error("Failed to get Dogecoin balance after multiple attempts")
      );
    } catch (e) {
      console.error("Uncaught error in getBalance:", e);
      throw e;
    }
  }

  async getTransactions(addressIndex: number = 0): Promise<any[]> {
    if (this.cache.transactions) {
      const now = Date.now();
      if (now - this.cache.transactions.timestamp < this.CACHE_TTL) {
        console.log(
          `Using cached transactions: ${this.cache.transactions.value.length} items`,
        );
        return this.cache.transactions.value;
      }
    }

    const requestKey = `getTransactions-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.transactions) {
        console.log(`Throttled transactions request - using cached data`);
        return this.cache.transactions.value;
      }
    }

    const isExplicitlyConnected =
      localStorage.getItem("doge_metamask_connected") === "true";
    if (!isExplicitlyConnected && !this.connected) {
      console.log("Not connected to MetaMask, skipping transactions fetch");
      this.markRequestComplete(requestKey);
      if (this.cache.disconnectedAddress && this.cache.transactions) {
        console.log("Using disconnected address for transactions display");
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

    let retries = 3;
    let lastError: Error | null = null;

    try {
      while (retries > 0) {
        try {
          console.log(
            `Requesting transactions (attempts remaining: ${retries})`,
          );
          if (!this.cache.address) await this.getAddress(addressIndex);
          // Try with addressParams format first
          try {
            // Import helper to avoid circular dependency
            const { createSnapRequest } = await import('./format-snap-params');
            
            console.log("Trying transactions request with addressParams format...");
            const request = createSnapRequest("doge_getTransactions", addressIndex);
            const transactions = await ethereum.request(request);
            
            if (Array.isArray(transactions)) {
              console.log(
                `Transactions retrieved successfully with addressParams format: ${transactions.length} items`,
              );
              this.cache.transactions = {
                value: transactions as any[],
                timestamp: Date.now(),
              };
              this.markRequestComplete(requestKey);
              return transactions as any[];
            }
          } catch (innerError) {
            console.warn("addressParams format failed for transactions:", innerError);
          }
          
          // Try with array parameters next
          console.log("Trying transactions request with array parameter format...");
          const transactions = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: {
                method: "doge_getTransactions",
                params: [addressIndex],
              },
            },
          });

          if (Array.isArray(transactions)) {
            console.log(
              `Transactions retrieved successfully: ${transactions.length} items`,
            );
            this.cache.transactions = {
              value: transactions as any[],
              timestamp: Date.now(),
            };
            this.markRequestComplete(requestKey);
            return transactions as any[];
          }

          console.warn(`Invalid transactions format received:`, transactions);
          throw new Error("Invalid transactions format received from wallet");
        } catch (error) {
          console.error(
            `Failed to get transactions (attempt ${4 - retries})`,
            error,
          );
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          if (retries > 0)
            await new Promise((resolve) =>
              setTimeout(resolve, 1000 * Math.pow(2, 3 - retries)),
            );
        }
      }

      if (this.cache.transactions) {
        console.warn("Using stale cached transactions after failed refresh");
        return this.cache.transactions.value;
      }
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

    // Standard parameters for transaction without dev fees
    const params = { addressIndex, toAddress, amountInSatoshi };

    let retries = 3;
    let lastError: Error | null = null;

    while (retries > 0) {
      try {
        console.log(`Sending transaction (attempts remaining: ${retries})`);
        const txId = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: SNAP_ID,
            request: { method: "doge_makeTransaction", params },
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
          `Failed to send transaction (attempt ${4 - retries})`,
          error,
        );
        lastError = error instanceof Error ? error : new Error(String(error));
        retries--;
        
        if (retries > 0) {
          // Wait before retrying
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    if (this.cache.duneBalances) {
      const now = Date.now();
      if (now - this.cache.duneBalances.timestamp < this.CACHE_TTL) {
        console.log(`Using cached Dune balances`);
        return this.cache.duneBalances.value;
      }
    }

    const requestKey = `getDuneBalances-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      if (this.cache.duneBalances) {
        console.log(`Throttled Dune balances request - using cached data`);
        return this.cache.duneBalances.value;
      }
    }

    try {
      const isExplicitlyConnected =
        localStorage.getItem("doge_metamask_connected") === "true";
      if (!isExplicitlyConnected && !this.connected) {
        console.log("Not connected to MetaMask, skipping Dunes fetch");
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

      let retries = 2;
      let lastError: Error | null = null;

      while (retries > 0) {
        try {
          console.log(
            `Requesting Dune balances (attempts remaining: ${retries})`,
          );
          // Try with addressParams format first
          try {
            // Import helper to avoid circular dependency
            const { createSnapRequest } = await import('./format-snap-params');
            
            console.log("Trying Dune balances request with addressParams format...");
            const request = createSnapRequest("doge_getDuneBalances", addressIndex);
            const balances = await ethereum.request(request);
            
            return balances;
          } catch (innerError) {
            console.warn("addressParams format failed for Dune balances:", innerError);
          }
          
          // Try with array parameters if addressParams fails
          console.log("Trying Dune balances request with array parameter format...");
          const balances = await ethereum.request({
            method: "wallet_invokeSnap",
            params: {
              snapId: SNAP_ID,
              request: {
                method: "doge_getDuneBalances",
                params: [addressIndex], // Array format
              },
            },
          });

          this.cache.duneBalances = { value: balances, timestamp: Date.now() };
          this.markRequestComplete(requestKey);
          return balances;
        } catch (error) {
          console.error(
            `Failed to get Dune balances (attempt ${3 - retries})`,
            error,
          );
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          if (retries > 0)
            await new Promise((resolve) =>
              setTimeout(resolve, 1000 * Math.pow(2, 2 - retries)),
            );
        }
      }

      if (this.cache.duneBalances) {
        console.warn("Using stale cached Dune balances after failed refresh");
        return this.cache.duneBalances.value;
      }
      throw (
        lastError ||
        new Error("Failed to get Dune balances after multiple attempts")
      );
    } finally {
      this.markRequestComplete(requestKey);
    }
  }

  async sendDune(params: {
    dune: string;
    amount: number;
    toAddress: string;
    addressIndex?: number;
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
    // No developer fees - removed to fix balance retrieval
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
              // No developer fees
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
