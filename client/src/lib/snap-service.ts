import { MetaMaskInpageProvider } from '@metamask/providers';

declare global {
  interface Window {
    ethereum?: MetaMaskInpageProvider;
  }
}

const SNAP_ID = 'npm:@doggyfi-official/kobosu';

export class SnapService {
  private static instance: SnapService;
  private cache: {
    address?: { value: string; timestamp: number };
    balance?: { value: string; timestamp: number };
    transactions?: { value: any[]; timestamp: number };
  };
  // Cache TTL in milliseconds (5 minutes)
  private readonly CACHE_TTL = 5 * 60 * 1000;
  
  // Throttling control - limit frequency of similar requests
  private lastRequestTimes: { [key: string]: number } = {};
  private readonly THROTTLE_INTERVAL = 10 * 1000; // 10 seconds between similar requests
  private activeRequests: { [key: string]: boolean } = {};
  
  // Keep track of MetaMask connection state
  private connected: boolean = false;
  
  // Keep-alive interval reference
  private _keepAliveInterval: any = null;

  private constructor() {
    this.cache = {};
  }
  
  /**
   * Check if a request should be throttled based on its type
   * @param requestType Request identifier
   * @returns True if request should be throttled/skipped
   */
  private shouldThrottle(requestType: string): boolean {
    const now = Date.now();
    
    // If same request is already in progress, throttle it
    if (this.activeRequests[requestType]) {
      console.log(`Request ${requestType} already in progress, throttling`);
      return true;
    }
    
    // Check if we've made this request recently
    const lastTime = this.lastRequestTimes[requestType] || 0;
    if (now - lastTime < this.THROTTLE_INTERVAL) {
      console.log(`Request ${requestType} throttled (called too frequently)`);
      return true;
    }
    
    // Update last request time and mark as active
    this.lastRequestTimes[requestType] = now;
    this.activeRequests[requestType] = true;
    return false;
  }
  
  /**
   * Mark a request as completed
   * @param requestType Request identifier
   */
  private markRequestComplete(requestType: string): void {
    this.activeRequests[requestType] = false;
  }

  static getInstance(): SnapService {
    if (!SnapService.instance) {
      SnapService.instance = new SnapService();
    }
    return SnapService.instance;
  }

  // Connect and import wallet methods
  async connectSnap(): Promise<void> {
    // Setup a timeout to prevent freezes during connection
    let connectionTimeout: any = null;
    
    // Create a promise that will reject after a timeout
    const setupTimeoutProtection = (timeoutMs: number) => {
      return new Promise<void>((_, reject) => {
        connectionTimeout = setTimeout(() => {
          reject(new Error('Connection timed out - this prevents app freezing'));
        }, timeoutMs);
      });
    };
    
    // Function to clear the timeout if request completes normally
    const clearTimeoutProtection = () => {
      if (connectionTimeout) {
        clearTimeout(connectionTimeout);
        connectionTimeout = null;
      }
    };
  
    // Check connection status in both local state and localStorage
    const storedConnection = localStorage.getItem('doge_metamask_connected') === 'true';
    
    if (this.connected && storedConnection) {
      console.log("Already connected to MetaMask");
      return;
    }
    
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    
    try {
      console.log("Requesting MetaMask account access...");
      
      // Keep the address cache but clear other values when reconnecting
      const addressCache = this.cache.address;
      this.cache = { address: addressCache };
      
      // First request account access with timeout protection
      const timeoutPromise1 = setupTimeoutProtection(15000); // 15 second timeout for account request
      
      try {
        // Race the actual request against the timeout
        const accounts = await Promise.race([
          ethereum.request({
            method: 'eth_requestAccounts'
          }),
          timeoutPromise1
        ]);
        
        // Clear timeout since request completed
        clearTimeoutProtection();
        
        if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
          throw new Error('MetaMask access denied - please approve the connection request');
        }
        
        console.log(`MetaMask connected with account: ${accounts[0]}`);
      } catch (error) {
        // Always clear timeout if there was an error
        clearTimeoutProtection();
        throw error; // Re-throw to be caught by outer try
      }
      
      // Then install the Dogecoin snap
      console.log("Installing Dogecoin snap...");
      
      // Set up a new timeout for the snap installation
      const timeoutPromise2 = setupTimeoutProtection(20000); // 20 second timeout for snap installation
      
      try {
        // Race the snap installation against the timeout
        await Promise.race([
          ethereum.request({
            method: 'wallet_requestSnaps',
            params: {
              [SNAP_ID]: {}
            }
          }),
          timeoutPromise2
        ]);
        
        // Clear timeout since request completed
        clearTimeoutProtection();
      } catch (error) {
        // Always clear timeout if there was an error
        clearTimeoutProtection();
        throw error; // Re-throw to be caught by outer try
      }
      
      // Set connected state in both memory and localStorage
      this.connected = true;
      localStorage.setItem('doge_metamask_connected', 'true');
      localStorage.setItem('doge_connection_state', 'connected');
      localStorage.removeItem('doge_using_cached_address');
      
      // Add event listener for disconnect events
      window.addEventListener('metamaskDisconnected', () => {
        console.log("MetaMask disconnected event received");
        this.connected = false;
        localStorage.setItem('doge_metamask_connected', 'false');
        localStorage.setItem('doge_connection_state', 'disconnected');
        
        // Keep address but mark it as cached
        if (this.cache.address) {
          localStorage.setItem('doge_cached_address', this.cache.address.value);
          localStorage.setItem('doge_using_cached_address', 'true');
        }
        
        // Clear all other cache
        this.cache = { address: this.cache.address };
      });
      
      // Set up periodic ping to keep connection alive
      this.setupConnectionKeepAlive();
      
      // Emit multiple connection events for component compatibility
      window.dispatchEvent(new CustomEvent('metamaskConnected'));
      window.dispatchEvent(new CustomEvent('metamask_mobile_connected'));
      window.dispatchEvent(new CustomEvent('metamaskMobileConnected'));
      window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
        detail: { 
          connected: true,
          source: 'connect-success'
        }
      }));
      
      console.log("Successfully connected to MetaMask");
      console.log("Dogecoin snap connected successfully!");
      
      // Pre-fetch address to prime the cache but don't wait for it
      this.getAddress(0).catch(err => console.warn("Initial address fetch failed:", err));
    } catch (error) {
      console.error('Failed to connect snap:', error);
      this.connected = false;
      
      // Clear any stale flags
      localStorage.setItem('doge_metamask_connected', 'false');
      localStorage.setItem('doge_connection_state', 'disconnected');
      
      // Provide user-friendly error messages based on common error types
      if (error instanceof Error) {
        if (error.message.includes("User rejected the request")) {
          throw new Error('Connection cancelled - please approve MetaMask access to continue');
        } else if (error.message.includes("snap not found")) {
          throw new Error('Dogecoin snap not found - please ensure you have the latest version of MetaMask');
        } else if (error.message.includes("Already processing")) {
          throw new Error('MetaMask is busy - please check your MetaMask extension and complete any pending requests');
        } else if (error.message.includes("timed out")) {
          throw new Error('Connection timed out - please try again, your MetaMask extension may be unresponsive');
        } else {
          throw new Error(`Failed to connect Dogecoin snap: ${error.message}`);
        }
      } else {
        throw new Error('Failed to connect Dogecoin snap. Please make sure MetaMask is installed and try again.');
      }
    } finally {
      // Always ensure timeout is cleared
      clearTimeoutProtection();
    }
  }
  
  /**
   * Set up a periodic ping to keep the MetaMask connection alive
   */
  private setupConnectionKeepAlive(): void {
    // Clear any existing interval
    if (this._keepAliveInterval) {
      clearInterval(this._keepAliveInterval);
    }
    
    // Set up a new interval to ping MetaMask periodically
    this._keepAliveInterval = setInterval(async () => {
      if (!this.connected) return;
      
      try {
        // Lightweight ping - just check if the snap is still installed
        const { ethereum } = window;
        if (!ethereum) return;
        
        const snaps: any = await ethereum.request({
          method: 'wallet_getSnaps'
        });
        
        // If snap is no longer installed, mark as disconnected
        if (!snaps || !(SNAP_ID in snaps)) {
          console.log("Snap no longer installed, marking as disconnected");
          this.connected = false;
          if (this._keepAliveInterval) clearInterval(this._keepAliveInterval);
        }
      } catch (error) {
        console.warn("Connection keep-alive ping failed:", error);
      }
    }, 50000); // Every 50 seconds
  }

  async disconnectSnap(): Promise<void> {
    if (!this.connected) {
      console.log("Already disconnected from MetaMask");
      return;
    }
    
    // Clear any keep-alive interval
    if (this._keepAliveInterval) {
      clearInterval(this._keepAliveInterval);
      this._keepAliveInterval = null;
    }
    
    // Actually try to disconnect from MetaMask first
    try {
      const { ethereum } = window;
      if (ethereum) {
        // First check if the snap is still installed
        try {
          const snaps: any = await ethereum.request({
            method: 'wallet_getSnaps'
          });
          
          // If snap is still installed, try to disconnect it
          if (snaps && (SNAP_ID in snaps)) {
            // Try multiple approaches to disconnect the snap
            try {
              // First try modern method to disconnect snap
              await ethereum.request({
                method: 'wallet_requestSnaps',
                params: { [SNAP_ID]: null }
              });
              console.log("Snap successfully disconnected");
            } catch (snapDisconnectError) {
              console.warn('Error using wallet_requestSnaps to disconnect:', snapDisconnectError);
              
              // Try alternate method - invoke snap's disconnect method if available
              try {
                await ethereum.request({
                  method: 'wallet_invokeSnap',
                  params: { 
                    snapId: SNAP_ID,
                    request: { method: 'disconnect' }
                  }
                });
                console.log("Used snap's disconnect method");
              } catch (alternateError) {
                console.warn('Error invoking snap disconnect method:', alternateError);
                // Even if we can't remove the snap, we can still consider ourselves disconnected
                // from this app's perspective
              }
            }
          } else {
            console.log("Snap not found, already removed");
          }
        } catch (snapCheckError) {
          console.warn('Error checking installed snaps:', snapCheckError);
        }
        
        // Also revoke site permissions
        try {
          await ethereum.request({
            method: 'wallet_revokePermissions',
            params: [{ eth_accounts: {} }]
          });
          console.log("Permissions revoked successfully");
        } catch (permError) {
          console.warn('Error revoking permissions:', permError);
        }
      }
    } catch (error) {
      console.warn('Error during disconnection process:', error);
    }
    
    // Clear our connection state
    this.connected = false;
    
    // Mark as disconnected and completely clear the cache
    localStorage.removeItem('doge_metamask_connected');
    localStorage.setItem('doge_connection_state', 'disconnected');
    localStorage.removeItem('doge_cached_address');
    localStorage.removeItem('doge_using_cached_address');
    
    // Clear all cached data
    this.cache = {};
    
    console.log("Disconnected from MetaMask Snap");
    
    // Dispatch disconnection events so all components can react
    window.dispatchEvent(new CustomEvent('metamaskDisconnected'));
    window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
      detail: { connected: false }
    }));
  }

  async importWallet(seedPhrase: string): Promise<void> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_importWallet',
            params: { seedPhrase }
          }
        }
      });
    } catch (error) {
      console.error('Failed to import wallet:', error);
      throw new Error('Failed to import Dogecoin wallet. Please check your seed phrase and try again.');
    }
  }

  // Account and transaction methods
  /**
   * Get the snap's current state - useful for checking if connected
   * @returns The current state of the snap or undefined if not connected
   */
  async getState(): Promise<any | undefined> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    
    try {
      // First check if the snap is installed
      const snaps: any = await ethereum.request({
        method: 'wallet_getSnaps'
      });
      
      // If snap is not installed, return undefined
      if (!snaps || !(SNAP_ID in snaps)) {
        return undefined;
      }
      
      // Try to get state from the snap
      const state = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_getState'
          }
        }
      });
      
      return state;
    } catch (error) {
      console.warn('Error getting snap state:', error);
      return undefined;
    }
  }
  
  async getAddress(addressIndex: number = 0): Promise<string> {
    // Setup a timeout to prevent freezes during fetching
    let addressFetchTimeout: any = null;
    
    // Create a promise that will reject after a timeout
    const setupTimeoutProtection = () => {
      return new Promise<void>((_, reject) => {
        addressFetchTimeout = setTimeout(() => {
          reject(new Error('Address fetch timed out - this prevents app freezing'));
        }, 12000); // 12 second timeout
      });
    };
    
    // Function to clear the timeout if request completes normally
    const clearTimeoutProtection = () => {
      if (addressFetchTimeout) {
        clearTimeout(addressFetchTimeout);
        addressFetchTimeout = null;
      }
    };
    
    // FIRST: Always check for localStorage cached address, regardless of internal cache
    const localStorageAddress = localStorage.getItem('doge_cached_address');
    const usingCached = localStorage.getItem('doge_using_cached_address') === 'true';
    
    if (localStorageAddress && usingCached) {
      // Update our internal cache with this address if needed
      this.cache.address = {
        value: localStorageAddress,
        timestamp: Date.now()
      };
      
      console.log(`Using cached address for disconnected state: ${localStorageAddress.substring(0, 8)}...`);
      // Ensure disconnected state is properly reflected
      localStorage.setItem('doge_metamask_connected', 'false');
      return localStorageAddress;
    } else if (localStorageAddress) {
      // Update our internal cache with this address if needed
      this.cache.address = {
        value: localStorageAddress,
        timestamp: Date.now()
      };
      
      console.log(`Using cached address: ${localStorageAddress.substring(0, 8)}...`);
      return localStorageAddress;
    }
    
    // Check internal cache
    if (this.cache.address) {
      const now = Date.now();
      if (now - this.cache.address.timestamp < this.CACHE_TTL) {
        console.log(`Using cached address from memory: ${this.cache.address.value.substring(0, 8)}...`);
        return this.cache.address.value;
      }
    }
    
    // Check connection status - this prevents excessive requests on pages that don't need it
    const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
    if (!isExplicitlyConnected && !this.connected) {
      // If we have a cached address, return it rather than trying to reconnect automatically
      if (this.cache.address) {
        console.log(`Not connected, using cached address from memory: ${this.cache.address.value.substring(0, 8)}...`);
        return this.cache.address.value;
      }
      
      throw new Error('Not connected to MetaMask');
    }
    
    // Check if this request should be throttled
    const requestKey = `getAddress-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      // If we have cached data, return it instead of making a new request
      if (this.cache.address) {
        console.log(`Throttled address request - using cached data`);
        return this.cache.address.value;
      }
      
      throw new Error('Request throttled');
    }
    
    const { ethereum } = window;
    if (!ethereum) {
      this.markRequestComplete(requestKey);
      throw new Error('MetaMask is not installed');
    }
    
    // Add retry logic for more reliable address retrieval
    let retries = 3;
    let lastError: Error | null = null;
    
    try {
      while (retries > 0) {
        try {
          // Set up timeout protection for this attempt
          const timeoutPromise = setupTimeoutProtection();
          
          console.log(`Requesting address (attempts remaining: ${retries})`);
          
          // Race the actual request against the timeout
          const address = await Promise.race([
            ethereum.request({
              method: 'wallet_invokeSnap',
              params: {
                snapId: SNAP_ID,
                request: {
                  method: 'doge_getAddress',
                  params: { addressIndex }
                }
              }
            }),
            timeoutPromise
          ]);
          
          // Clear timeout since request completed
          clearTimeoutProtection();
          
          // Validate the address format
          if (typeof address === 'string' && address.startsWith('D')) {
            console.log(`Address retrieved successfully: ${address.substring(0, 8)}...`);
            
            // Update both caches
            this.cache.address = {
              value: address,
              timestamp: Date.now()
            };
            
            // Store in localStorage for persistence across sessions
            localStorage.setItem('doge_active_address', address);
            localStorage.setItem('doge_cached_address', address);
            localStorage.setItem('doge_metamask_connected', 'true');
            localStorage.removeItem('doge_using_cached_address');
            
            // Set connection state to true when we successfully retrieve address
            this.connected = true;
            
            // Mark request as complete
            this.markRequestComplete(requestKey);
            
            // Dispatch event for components to update
            window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
              detail: { 
                connected: true, 
                address,
                source: 'address-fetch-success'
              }
            }));
            
            return address;
          }
          
          console.warn(`Invalid address format received: ${address}`);
          throw new Error('Invalid address format received from wallet');
        } catch (error) {
          // Always clear timeout if there was an error
          clearTimeoutProtection();
          
          console.error(`Failed to get address (attempt ${4-retries})`, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          // If this is the last attempt, don't delay before trying fallback
          if (retries > 0) {
            // Add a small delay between retries
            await new Promise(resolve => setTimeout(resolve, 800)); 
          }
        }
      }
      
      // If we have a cached address and all retries failed, return cached value with warning
      if (this.cache.address) {
        console.warn('Using stale cached address after failed refresh');
        
        // Mark as using cached since live connection failed
        localStorage.setItem('doge_using_cached_address', 'true');
        
        return this.cache.address.value;
      }
      
      // Check localStorage one last time before giving up
      const fallbackAddress = localStorage.getItem('doge_cached_address');
      if (fallbackAddress) {
        console.warn('Using localStorage fallback address after all retries failed');
        localStorage.setItem('doge_using_cached_address', 'true');
        return fallbackAddress;
      }
      
      // If we got here, all retries failed and we have no cache
      throw lastError || new Error('Failed to get Dogecoin address after multiple attempts');
    } finally {
      // Always mark request as complete, even on error
      this.markRequestComplete(requestKey);
      clearTimeoutProtection();
    }
  }

  async getBalance(addressIndex: number = 0): Promise<string> {
    // Setup a timeout to prevent freezes during fetching
    let balanceFetchTimeout: any = null;
    
    // Create a promise that will reject after a timeout
    const setupTimeoutProtection = () => {
      return new Promise<void>((_, reject) => {
        balanceFetchTimeout = setTimeout(() => {
          reject(new Error('Balance fetch timed out - this prevents app freezing'));
        }, 10000); // 10 second timeout
      });
    };
    
    // Function to clear the timeout if request completes normally
    const clearTimeoutProtection = () => {
      if (balanceFetchTimeout) {
        clearTimeout(balanceFetchTimeout);
        balanceFetchTimeout = null;
      }
    };
    
    // Check cache first
    if (this.cache.balance) {
      const now = Date.now();
      if (now - this.cache.balance.timestamp < this.CACHE_TTL) {
        console.log(`Using cached balance: ${this.cache.balance.value} DOGE`);
        return this.cache.balance.value;
      }
    }
    
    // Check if this request should be throttled
    const requestKey = `getBalance-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      // If we have cached data, return it instead of making a new request
      if (this.cache.balance) {
        console.log(`Throttled balance request - using cached data`);
        return this.cache.balance.value;
      }
    }
    
    const { ethereum } = window;
    if (!ethereum) {
      this.markRequestComplete(requestKey);
      throw new Error('MetaMask is not installed');
    }
    
    // Add retry logic for more reliable balance retrieval
    let retries = 3;
    let lastError: Error | null = null;
    
    try {
      while (retries > 0) {
        try {
          console.log(`Requesting balance (attempts remaining: ${retries})`);
          
          // Make sure we have a connected address before requesting balance
          if (!this.cache.address) {
            await this.getAddress(addressIndex);
          }
          
          // Set up timeout protection for this attempt
          const timeoutPromise = setupTimeoutProtection();
          
          // Race the actual request against the timeout
          const balance = await Promise.race([
            ethereum.request({
              method: 'wallet_invokeSnap',
              params: {
                snapId: SNAP_ID,
                request: {
                  method: 'doge_getBalance',
                  params: { addressIndex }
                }
              }
            }),
            timeoutPromise
          ]);
          
          // Clear timeout since request completed
          clearTimeoutProtection();
          
          // Validate the balance format
          // Handle both string and numeric balance formats
          if (balance !== null && balance !== undefined) {
            // Convert to string if it's a number
            const balanceStr = typeof balance === 'string' ? balance : String(balance);
            const numBalance = parseFloat(balanceStr);
            
            if (!isNaN(numBalance)) {
              console.log(`Balance retrieved successfully: ${numBalance} DOGE`);
              
              // Update cache
              this.cache.balance = {
                value: balanceStr,
                timestamp: Date.now()
              };
              
              // Mark request as complete
              this.markRequestComplete(requestKey);
              return balanceStr;
            }
          }
          
          console.warn(`Invalid balance format received: ${balance}`);
          throw new Error('Invalid balance format received from wallet');
        } catch (error) {
          // Always clear timeout if there was an error
          clearTimeoutProtection();
          
          console.error(`Failed to get balance (attempt ${4-retries})`, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          // If this is the last attempt, don't delay before throwing
          if (retries > 0) {
            // Add a small delay between retries with exponential backoff
            await new Promise(resolve => setTimeout(resolve, 800 * Math.pow(2, 3-retries))); 
          }
        }
      }
      
      // If we have a cached balance and all retries failed, return cached value with warning
      if (this.cache.balance) {
        console.warn('Using stale cached balance after failed refresh');
        return this.cache.balance.value;
      }
      
      // If we got here, all retries failed and we have no cache
      throw lastError || new Error('Failed to get Dogecoin balance after multiple attempts');
    } finally {
      // Always mark request as complete and clear timeout, even on error
      this.markRequestComplete(requestKey);
      clearTimeoutProtection();
    }
  }

  async getTransactions(addressIndex: number = 0): Promise<any[]> {
    // Setup a timeout to prevent freezes during fetching
    let txFetchTimeout: any = null;
    
    // Create a promise that will reject after a timeout
    const setupTimeoutProtection = () => {
      return new Promise<void>((_, reject) => {
        txFetchTimeout = setTimeout(() => {
          reject(new Error('Transactions fetch timed out - this prevents app freezing'));
        }, 15000); // 15 second timeout for transaction history which can be larger
      });
    };
    
    // Function to clear the timeout if request completes normally
    const clearTimeoutProtection = () => {
      if (txFetchTimeout) {
        clearTimeout(txFetchTimeout);
        txFetchTimeout = null;
      }
    };
  
    // Check cache first
    if (this.cache.transactions) {
      const now = Date.now();
      if (now - this.cache.transactions.timestamp < this.CACHE_TTL) {
        console.log(`Using cached transactions: ${this.cache.transactions.value.length} items`);
        return this.cache.transactions.value;
      }
    }
    
    // Check if this request should be throttled
    const requestKey = `getTransactions-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      // If we have cached data, return it instead of making a new request
      if (this.cache.transactions) {
        console.log(`Throttled transactions request - using cached data`);
        return this.cache.transactions.value;
      }
    }
    
    const { ethereum } = window;
    if (!ethereum) {
      this.markRequestComplete(requestKey);
      throw new Error('MetaMask is not installed');
    }
    
    // Add retry logic for more reliable transaction history retrieval
    let retries = 3;
    let lastError: Error | null = null;
    
    try {
      while (retries > 0) {
        try {
          console.log(`Requesting transactions (attempts remaining: ${retries})`);
          
          // Make sure we have a connected address before requesting transactions
          if (!this.cache.address) {
            await this.getAddress(addressIndex);
          }
          
          // Set up timeout protection for this attempt
          const timeoutPromise = setupTimeoutProtection();
          
          // Race the actual request against the timeout
          const transactions = await Promise.race([
            ethereum.request({
              method: 'wallet_invokeSnap',
              params: {
                snapId: SNAP_ID,
                request: {
                  method: 'doge_getTransactions',
                  params: { addressIndex }
                }
              }
            }),
            timeoutPromise
          ]);
          
          // Clear timeout since request completed
          clearTimeoutProtection();
          
          // Validate the transactions format
          if (Array.isArray(transactions)) {
            console.log(`Transactions retrieved successfully: ${transactions.length} items`);
            
            // Update cache
            this.cache.transactions = {
              value: transactions as any[],
              timestamp: Date.now()
            };
            
            // Mark request as complete
            this.markRequestComplete(requestKey);
            return transactions as any[];
          }
          
          console.warn(`Invalid transactions format received:`, transactions);
          throw new Error('Invalid transactions format received from wallet');
        } catch (error) {
          // Always clear timeout if there was an error
          clearTimeoutProtection();
          
          console.error(`Failed to get transactions (attempt ${4-retries})`, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          // If this is the last attempt, don't delay before trying fallback
          if (retries > 0) {
            // Add a small delay between retries with exponential backoff
            await new Promise(resolve => setTimeout(resolve, 800 * Math.pow(2, 3-retries))); 
          }
        }
      }
      
      // If we have cached transactions and all retries failed, return cached value with warning
      if (this.cache.transactions) {
        console.warn('Using stale cached transactions after failed refresh');
        return this.cache.transactions.value;
      }
      
      // If we got here, all retries failed and we have no cache
      throw lastError || new Error('Failed to get Dogecoin transactions after multiple attempts');
    } finally {
      // Always mark request as complete and clear timeout, even on error
      this.markRequestComplete(requestKey);
      clearTimeoutProtection();
    }
  }

  async sendTransaction(toAddress: string, amountInSatoshi: number, addressIndex: number = 0): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    
    // Add retry logic for more reliable transaction sending
    let retries = 3;
    let lastError: Error | null = null;
    
    while (retries > 0) {
      try {
        console.log(`Sending transaction (attempts remaining: ${retries})`);
        const txId = await ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: SNAP_ID,
            request: {
              method: 'doge_makeTransaction',
              params: {
                addressIndex,
                toAddress,
                amountInSatoshi
              }
            }
          }
        });
        
        // Validate the transaction ID format
        if (typeof txId === 'string' && txId.length > 0) {
          console.log(`Transaction sent successfully: ${txId.substring(0, 8)}...`);
          return txId as string;
        }
        
        console.warn(`Invalid transaction ID format received:`, txId);
        throw new Error('Invalid transaction ID format received from wallet');
      } catch (error) {
        console.error(`Failed to send transaction (attempt ${4-retries})`, error);
        lastError = error instanceof Error ? error : new Error(String(error));
        retries--;
        
        // If this is the last attempt, don't delay before throwing
        if (retries > 0) {
          // Add a small delay between retries with exponential backoff
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, 3-retries))); 
        }
      }
    }
    
    // If we got here, all retries failed
    throw lastError || new Error('Failed to send Dogecoin transaction after multiple attempts');
  }

  // DRC-20 methods
  async deployDRC20(params: {
    ticker: string;
    maxSupply: number;
    lim?: number;
    decimals?: number;
    addressIndex?: number;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_deployDrc20',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      // Cast the result to the expected type [string, string]
      return result as [string, string];
    } catch (error) {
      console.error('Failed to deploy DRC-20:', error);
      throw new Error('Failed to deploy DRC-20 token');
    }
  }

  async mintDRC20(params: {
    ticker: string;
    amount: string;
    addressIndex?: number;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_mintDrc20',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      // Cast the result to the expected type [string, string]
      return result as [string, string];
    } catch (error) {
      console.error('Failed to mint DRC-20:', error);
      throw new Error('Failed to mint DRC-20 token');
    }
  }

  async mintTransferDRC20(params: {
    ticker: string;
    amount: string;
    addressIndex?: number;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_mintTransferDrc20',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      // Cast the result to the expected type [string, string]
      return result as [string, string];
    } catch (error) {
      console.error('Failed to mint transfer DRC-20:', error);
      throw new Error('Failed to mint transfer DRC-20 token');
    }
  }

  async sendDRC20(params: {
    ticker: string;
    amount: string;
    toAddress: string;
    utxo: string;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_sendDrc20',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to send DRC-20:', error);
      throw new Error('Failed to send DRC-20 token');
    }
  }

  // Doginals methods
  async sendDoginal(params: {
    utxo: string;
    toAddress: string;
    outputIndex?: number;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_sendDoginal',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to send Doginal:', error);
      throw new Error('Failed to send Doginal');
    }
  }

  async inscribeDoginal(params: {
    data: string;
    addressIndex?: number;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_inscribeData',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      // Cast the result to the expected type [string, string]
      return result as [string, string];
    } catch (error) {
      console.error('Failed to inscribe Doginal:', error);
      throw new Error('Failed to inscribe Doginal');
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
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_openDune',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to open Dune:', error);
      throw new Error('Failed to open Dune');
    }
  }

  async mintDune(params: {
    id: string;
    amount: string;
    receiver: string;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_mintDune',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to mint Dune:', error);
      throw new Error('Failed to mint Dune');
    }
  }

  // Add this method to fix the TypeScript error
  async getDuneBalancesForAccount(addressIndex: number = 0): Promise<any> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const balances = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_getDuneBalances',
            params: { addressIndex }
          }
        }
      });
      return balances;
    } catch (error) {
      console.error('Failed to get Dune balances:', error);
      throw new Error('Failed to get Dune balances');
    }
  }

  async sendDune(params: {
    dune: string;
    amount: number;
    toAddress: string;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_sendDune',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to send Dune:', error);
      throw new Error('Failed to send Dune');
    }
  }

  async splitDune(params: {
    dune: string;
    addresses: string[];
    amounts: number[];
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_splitDune',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to split Dune:', error);
      throw new Error('Failed to split Dune');
    }
  }
}

export const snapService = SnapService.getInstance();