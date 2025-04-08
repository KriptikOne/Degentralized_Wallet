import { MetaMaskInpageProvider } from '@metamask/providers';
import { markDisconnection } from '@/utils/connection-utils';
import logger from '@/utils/logger';

declare global {
  interface Window {
    ethereum?: any;
  }
}

const SNAP_ID = 'npm:@doggyfi-official/kobosu';

export class SnapService {
  private static instance: SnapService;
  private cache: {
    address?: { value: string; timestamp: number };
    balance?: { value: string; timestamp: number };
    transactions?: { value: any[]; timestamp: number };
    disconnectedAddress?: { value: string; timestamp: number };
    duneBalances?: { value: any; timestamp: number };
  };
  // Cache TTL in milliseconds (5 minutes)
  private readonly CACHE_TTL = 5 * 60 * 1000;
  
  // Throttling control - limit frequency of similar requests
  private lastRequestTimes: { [key: string]: number } = {};
  private readonly THROTTLE_INTERVAL = 5 * 1000; // 5 seconds between similar requests
  private readonly CONNECTION_THROTTLE_INTERVAL = 2000; // 2 seconds for connection-related requests
  private readonly INITIAL_CONNECTION_THROTTLE = 500; // Much shorter for very first connection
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
    
    // First check if we're in a reconnect cooldown period
    // Import this directly to avoid circular dependencies
    const isInCooldown = localStorage.getItem('doge_mm_disconnection_timestamp') !== null;
    if (isInCooldown && 
        (requestType !== 'getState' && requestType !== 'getAddress-0' && !requestType.includes('cached'))) {
      logger.debug(`Request ${requestType} throttled (in reconnection cooldown)`);
      return true;
    }
    
    // Set much higher throttle intervals for all operations to reduce "chattiness"
    let throttleInterval = 10000; // Default: 10 seconds for most operations
    
    // NEVER throttle certain critical operations for mobile during initial connection
    const isCriticalMobileOperation = 
      !this.connected && 
      (requestType === 'getAddress-0' || requestType === 'getBalance-0' || 
       requestType === 'connectSnap' || requestType === 'getState');
       
    if (isCriticalMobileOperation) {
      logger.debug(`Bypassing throttle for critical operation: ${requestType}`);
      // Still update the last request time
      this.lastRequestTimes[requestType] = now;
      return false;
    }
    
    // Skip throttling for parallel address and balance fetches during initial connection
    // This is crucial for mobile where requestSnaps may disconnect and reconnect
    if (this.activeRequests[requestType]) {
      // If it's a critical operation during connection, allow parallel requests
      if (!this.connected && 
          (requestType.startsWith('getAddress') || requestType.startsWith('getBalance'))) {
        logger.debug(`Request ${requestType} in progress but allowing for initial connection`);
        return false;
      }
      
      logger.sampled('FETCHING', `Request ${requestType} already in progress, throttling`);
      return true;
    }
    
    // Check time since last request with MORE AGGRESSIVE throttling
    const lastTime = this.lastRequestTimes[requestType] || 0;
    const timeSinceLastRequest = now - lastTime;
    
    // Use various throttle times depending on request type and connection state
    // By default throttle for 10 seconds
    
    // More permissive (but still strict) for wallet-critical operations
    if (requestType.startsWith('getAddress') || requestType.startsWith('getBalance')) {
      throttleInterval = 5000; // 5 seconds for basic operations
      
      // For disconnected state or initial connection, be more permissive
      if (!this.connected) {
        throttleInterval = 1000; // 1 second for disconnected/initial operations
      }
    }
    
    // If it's too soon, throttle
    if (timeSinceLastRequest < throttleInterval) {
      logger.debug(`Request ${requestType} throttled (min interval: ${throttleInterval}ms)`);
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

  /**
   * Reset the connection cache except for address if specified
   * @param keepAddress Whether to keep the cached address (default: true)
   */
  resetCache(keepAddress: boolean = true): void {
    console.log('Resetting SnapService cache' + (keepAddress ? ' (keeping address)' : ''));
    
    // Keep the address if requested
    const addressCache = keepAddress ? this.cache.address : undefined;
    
    // Always preserve the disconnected address for mobile reconnection flows
    const disconnectedAddressCache = this.cache.disconnectedAddress;
    
    // Clear the cache
    this.cache = {};
    
    // Restore the address cache if keeping it
    if (keepAddress && addressCache) {
      this.cache.address = addressCache;
    }
    
    // Always restore the disconnected address (important for mobile reconnection flows)
    if (disconnectedAddressCache) {
      this.cache.disconnectedAddress = disconnectedAddressCache;
    }
    
    // Also clear active requests to avoid throttling after reset
    this.activeRequests = {};
    this.lastRequestTimes = {};
  }

  static getInstance(): SnapService {
    if (!SnapService.instance) {
      SnapService.instance = new SnapService();
    }
    return SnapService.instance;
  }

  // Connect and import wallet methods
  async connectSnap(): Promise<void> {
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
      
      // First request account access - this is essential before requesting snap installation
      const accounts = await ethereum.request({
        method: 'eth_requestAccounts'
      });
      
      if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
        throw new Error('MetaMask access denied - please approve the connection request');
      }
      
      console.log(`MetaMask connected with account: ${accounts[0]}`);
      
      // Then install the Dogecoin snap
      console.log("Installing Dogecoin snap...");
      await ethereum.request({
        method: 'wallet_requestSnaps',
        params: {
          [SNAP_ID]: {}
        }
      });
      
      // Set connected state in both memory and localStorage
      this.connected = true;
      localStorage.setItem('doge_metamask_connected', 'true');
      
      // Add event listener for disconnect events
      window.addEventListener('metamaskDisconnected', () => {
        console.log("MetaMask disconnected event received");
        this.connected = false;
        localStorage.setItem('doge_metamask_connected', 'false');
        this.cache = { address: this.cache.address }; // Keep address but clear other cache
      });
      
      // Set up periodic ping to keep connection alive
      this.setupConnectionKeepAlive();
      
      // Emit a connection event for other components to listen to
      window.dispatchEvent(new CustomEvent('metamaskConnected'));
      
      console.log("Dogecoin snap connected successfully!");
      
      // Pre-fetch address to prime the cache
      await this.getAddress(0).catch(err => console.warn("Initial address fetch failed:", err));
    } catch (error) {
      console.error('Failed to connect snap:', error);
      this.connected = false;
      
      // Provide user-friendly error messages based on common error types
      if (error instanceof Error) {
        if (error.message.includes("User rejected the request")) {
          throw new Error('Connection cancelled - please approve MetaMask access to continue');
        } else if (error.message.includes("snap not found")) {
          throw new Error('Dogecoin snap not found - please ensure you have the latest version of MetaMask');
        } else if (error.message.includes("Already processing")) {
          throw new Error('MetaMask is busy - please check your MetaMask extension and complete any pending requests');
        } else {
          throw new Error(`Failed to connect DoggyFi snap: ${error.message}`);
        }
      } else {
        throw new Error('Failed to connect DoggyFi snap. Please make sure MetaMask is installed and try again.');
      }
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
    
    // Mark the disconnection with timestamp to enforce cooldown
    // This prevents aggressive reconnection attempts
    markDisconnection();
    
    // Clear any keep-alive interval
    if (this._keepAliveInterval) {
      clearInterval(this._keepAliveInterval);
      this._keepAliveInterval = null;
    }
    
    // Save the cached address for potential reconnection
    if (this.cache.address) {
      // Save the current address to both our cache and localStorage
      this.cache.disconnectedAddress = { 
        value: this.cache.address.value,
        timestamp: Date.now()
      };
      
      // Store in localStorage for UI components to use
      localStorage.setItem('doge_cached_address', this.cache.address.value);
      localStorage.setItem('doge_using_cached_address', 'true');
      console.log(`Storing disconnected address for future reconnection: ${this.cache.address.value.substring(0, 10)}...`);
    }
    const cachedAddress = this.cache.address?.value || localStorage.getItem('doge_cached_address');
    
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
    
    // Mark as disconnected
    localStorage.removeItem('doge_metamask_connected');
    localStorage.setItem('doge_connection_state', 'disconnected');
    
    // ENHANCEMENT FOR MOBILE: Keep the cached address in memory for easier reconnection
    // but mark it clearly as disconnected in localStorage
    const disconnectedAt = Date.now();
    if (cachedAddress) {
      localStorage.setItem('doge_disconnected_address', cachedAddress);
      localStorage.setItem('doge_disconnected_at', disconnectedAt.toString());
    }
    
    // For UI state, remove the active cached address
    localStorage.removeItem('doge_cached_address');
    localStorage.removeItem('doge_using_cached_address');
    
    // Reset the cache but keep the disconnected address for potential reconnection
    this.resetCache(false); // Don't keep address in the main cache
    
    // Store disconnected address in the cache for future reconnections
    if (cachedAddress) {
      this.cache.disconnectedAddress = {
        value: cachedAddress,
        timestamp: disconnectedAt
      };
    }
    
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
    // Critical fix: Check if verification is in cooldown period
    // We need to check this before accessing ethereum to prevent unnecessary requests
    if (localStorage.getItem('doge_skip_verification') === 'true') {
      logger.debug("State check skipped due to verification cooldown");
      
      // Return a basic state object if we're connected, to prevent unnecessary reconnections
      if (localStorage.getItem('doge_metamask_connected') === 'true') {
        return { connected: true, cachedResponse: true };
      }
      return undefined;
    }
    
    const { ethereum } = window;
    if (!ethereum) {
      logger.debug("MetaMask not installed, can't get state");
      throw new Error('MetaMask is not installed');
    }
    
    // Check if this request should be throttled
    const requestKey = 'getState';
    if (this.shouldThrottle(requestKey)) {
      logger.debug("Throttled state request");
      // If we're connected, return a basic state to avoid disrupting the UI
      if (localStorage.getItem('doge_metamask_connected') === 'true') {
        return { connected: true, throttled: true };
      }
      return undefined;
    }
    
    try {
      // First check if the snap is installed
      const snaps: any = await ethereum.request({
        method: 'wallet_getSnaps'
      });
      
      // If snap is not installed, return undefined
      if (!snaps || !(SNAP_ID in snaps)) {
        logger.debug("Snap not installed");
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
      
      // If we got a valid state, mark as connected
      if (state) {
        this.connected = true;
        localStorage.setItem('doge_metamask_connected', 'true');
        logger.debug("Retrieved state successfully, marking as connected");
      }
      
      return state;
    } catch (error) {
      logger.warn('Error getting snap state:', error);
      
      // If we're connected according to localStorage, return a fake state
      // This prevents UI flashing during temporary connection issues
      if (localStorage.getItem('doge_metamask_connected') === 'true') {
        logger.debug("Error fetching state but returning cached state since we're marked as connected");
        return { connected: true, error: true, recovered: true };
      }
      
      return undefined;
    } finally {
      // Always mark the request as complete
      this.markRequestComplete(requestKey);
    }
  }
  
  async getAddress(addressIndex: number = 0): Promise<string> {
    // Check if address verification should be skipped (but we still continue with data fetching)
    const skipAddressVerification = localStorage.getItem('doge_skip_address_verification') === 'true';
    if (skipAddressVerification) {
      logger.debug("Address verification skipped - we already verified the connection recently");
      
      // Always check for localStorage cached address first, regardless of internal cache
      const localStorageAddress = localStorage.getItem('doge_cached_address');
      if (localStorageAddress) {
        // Update our internal cache with this address if needed
        if (!this.cache.address || this.cache.address.value !== localStorageAddress) {
          this.cache.address = {
            value: localStorageAddress,
            timestamp: Date.now()
          };
        }
        
        // If we have a fetch wallet data flag, trigger balance and transaction fetching
        if (localStorage.getItem('doge_fetch_wallet_data_after_verification') === 'true') {
          logger.info("Address verified - proceeding to fetch balance and transactions");
          
          // Remove the flag to prevent duplicate fetches
          localStorage.removeItem('doge_fetch_wallet_data_after_verification');
          
          // Schedule balance fetch with a short delay
          setTimeout(() => {
            this.getBalance(addressIndex).catch(err => {
              logger.warn('Balance fetch after address verification failed:', err);
            });
            
            // Schedule transaction fetch with a slightly longer delay to avoid throttling
            setTimeout(() => {
              this.getTransactions(addressIndex).catch(err => {
                logger.warn('Transactions fetch after address verification failed:', err);
              });
            }, 2000); // 2 second delay between balance and transaction fetches
          }, 500); // Short 500ms delay between address and balance
        }
        
        logger.sampled('CACHE_USAGE', `Using cached address: ${localStorageAddress.substring(0, 8)}...`);
        return localStorageAddress;
      }
    }
    
    // Always check for localStorage cached address if not in skip mode
    const localStorageAddress = localStorage.getItem('doge_cached_address');
    if (localStorageAddress) {
      // Update our internal cache with this address if needed
      if (!this.cache.address || this.cache.address.value !== localStorageAddress) {
        this.cache.address = {
          value: localStorageAddress,
          timestamp: Date.now()
        };
      }
      
      logger.sampled('CACHE_USAGE', `Using cached address: ${localStorageAddress.substring(0, 8)}...`);
      return localStorageAddress;
    }
    
    // Check internal cache
    if (this.cache.address) {
      const now = Date.now();
      if (now - this.cache.address.timestamp < this.CACHE_TTL) {
        logger.sampled('CACHE_USAGE', `Using cached address: ${this.cache.address.value.substring(0, 8)}...`);
        return this.cache.address.value;
      }
    }
    
    // Check connection status - this prevents excessive requests on pages that don't need it
    const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
    if (!isExplicitlyConnected && !this.connected) {
      // If we have a cached address, return it rather than trying to reconnect automatically
      if (this.cache.address) {
        logger.debug(`Not connected, using cached address: ${this.cache.address.value.substring(0, 8)}...`);
        return this.cache.address.value;
      }
      
      throw new Error('Not connected to MetaMask');
    }
    
    // Check if this request should be throttled
    const requestKey = `getAddress-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      // If we have cached data, return it instead of making a new request
      if (this.cache.address) {
        logger.debug(`Throttled address request - using cached data`);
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
          logger.debug(`Requesting address (attempts remaining: ${retries})`);
          const address = await ethereum.request({
            method: 'wallet_invokeSnap',
            params: {
              snapId: SNAP_ID,
              request: {
                method: 'doge_getAddress',
                params: { addressIndex }
              }
            }
          });
          
          // Validate the address format
          if (typeof address === 'string' && address.startsWith('D')) {
            logger.sampled('WALLET', `Address retrieved successfully: ${address.substring(0, 8)}...`);
            
            // Update both caches
            this.cache.address = {
              value: address,
              timestamp: Date.now()
            };
            
            // Store in localStorage for persistence across sessions
            localStorage.setItem('doge_cached_address', address);
            localStorage.setItem('doge_metamask_connected', 'true');
            
            // Set connection state to true when we successfully retrieve address
            this.connected = true;
            
            // Mark request as complete
            this.markRequestComplete(requestKey);
            return address;
          }
          
          logger.warn(`Invalid address format received: ${address}`);
          throw new Error('Invalid address format received from wallet');
        } catch (error) {
          logger.error(`Failed to get address (attempt ${4-retries})`, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          // If this is the last attempt, don't delay before throwing
          if (retries > 0) {
            // Add a small delay between retries
            await new Promise(resolve => setTimeout(resolve, 1000)); 
          }
        }
      }
      
      // If we have a cached address and all retries failed, return cached value with warning
      if (this.cache.address) {
        logger.warn('Using stale cached address after failed refresh');
        return this.cache.address.value;
      }
      
      // If we got here, all retries failed and we have no cache
      throw lastError || new Error('Failed to get Dogecoin address after multiple attempts');
    } finally {
      // Always mark request as complete, even on error
      this.markRequestComplete(requestKey);
    }
  }

  async getBalance(addressIndex: number = 0): Promise<string> {
    // CRITICAL FIX: Check if we're in skip verification mode from connection-checker.ts
    const skipVerification = localStorage.getItem('doge_skip_verification') === 'true';
    if (skipVerification) {
      logger.info("Balance fetch skipped due to verification cooldown - using cached data if available");
      if (this.cache.balance) {
        return this.cache.balance.value;
      }
      
      // If no cache but skip verification is on, we should still try to get the balance
      // but only if we haven't tried recently (to avoid excessive requests)
      const lastAttempt = localStorage.getItem('doge_last_balance_attempt');
      const now = Date.now();
      if (lastAttempt && (now - parseInt(lastAttempt, 10) < 10000)) {
        logger.warn("No cached balance and recent failed attempt - returning 0 temporarily");
        return "0";
      }
      
      // If no recent attempt, remove skip verification to force a fresh balance check
      logger.info("No cached balance available - forcing a fresh balance check");
      localStorage.removeItem('doge_skip_verification');
    }
    
    // CRITICAL FIX: Check if there's an explicit balance fetch scheduled
    // If there isn't, and we're recently connected, don't fetch
    const lastSuccessful = localStorage.getItem('doge_last_successful_connection');
    if (lastSuccessful) {
      const lastSuccessTime = parseInt(lastSuccessful, 10);
      const now = Date.now();
      if (now - lastSuccessTime < 15000 && !localStorage.getItem('doge_balance_update_scheduled')) {
        logger.info("Balance fetch skipped - successful connection in last 15s, no explicit fetch scheduled");
        if (this.cache.balance) {
          return this.cache.balance.value;
        }
      }
    }
    
    // Special early connection detection: If we're in the process of connecting,
    // and this is the first balance request, set connected state sooner
    if (localStorage.getItem('doge_metamask_connected') === 'true' && 
        !this.connected && this.cache.address) {
      logger.info("Early connection detection in getBalance - marking as connected");
      this.connected = true;
      
      // Dispatch a connection event to update UI
      window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
        detail: { connected: true }
      }));
    }
    
    // Check cache first
    if (this.cache.balance) {
      const now = Date.now();
      if (now - this.cache.balance.timestamp < this.CACHE_TTL) {
        logger.sampled('CACHE_USAGE', `Using cached balance: ${this.cache.balance.value} DOGE`);
        return this.cache.balance.value;
      }
    }
    
    // CRITICAL FIX: Check for explicit balance update cooldown to prevent freezing
    const balanceCooldownKey = 'doge_balance_fetch_cooldown';
    const balanceCooldown = localStorage.getItem(balanceCooldownKey);
    if (balanceCooldown) {
      const cooldownTime = parseInt(balanceCooldown, 10);
      const now = Date.now();
      if (now - cooldownTime < 20000) { // 20 second cooldown between balance fetches
        logger.debug("Balance fetch in cooldown period - using cached data");
        if (this.cache.balance) {
          return this.cache.balance.value;
        }
        // If no cache, return a placeholder to avoid errors
        return "0";
      }
    }
    
    // Check if this request should be throttled
    const requestKey = `getBalance-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      // If we have cached data, return it instead of making a new request
      if (this.cache.balance) {
        logger.debug(`Throttled balance request - using cached data`);
        // Even for throttled requests, notify the UI of the balance to ensure
        // indicators are updated
        window.dispatchEvent(new CustomEvent('metamask_wallet_updated', {
          detail: { connected: this.connected }
        }));
        return this.cache.balance.value;
      }
      // If no cache but throttled, return "0" to avoid errors
      return "0";
    }
    
    // Set the balance fetch cooldown immediately
    localStorage.setItem(balanceCooldownKey, Date.now().toString());
    
    // Check connection status with additional check for disconnectedAddress
    const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
    if (!isExplicitlyConnected && !this.connected) {
      logger.debug('Not connected to MetaMask, checking for disconnectedAddress');
      this.markRequestComplete(requestKey);
      
      // If we have a disconnected address, use it for UI updates but mark as disconnected
      if (this.cache.disconnectedAddress) {
        logger.debug('Using disconnected address for balance UI update - showing cautionary state');
        // Update localStorage for UI components to use
        localStorage.setItem('doge_using_cached_address', 'true');
        localStorage.setItem('doge_cached_address', this.cache.disconnectedAddress.value);
        
        // Return cached balance if available, otherwise zero
        if (this.cache.balance) {
          return this.cache.balance.value; // Return last known balance if available
        }
        return '0'; // Default to zero balance
      }
      
      throw new Error('Not connected to MetaMask');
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
          logger.debug(`Requesting balance (attempts remaining: ${retries})`);
          
          // Make sure we have a connected address before requesting balance
          if (!this.cache.address) {
            await this.getAddress(addressIndex);
          }
          
          const balance = await ethereum.request({
            method: 'wallet_invokeSnap',
            params: {
              snapId: SNAP_ID,
              request: {
                method: 'doge_getBalance',
                params: { addressIndex }
              }
            }
          });
          
          // Validate the balance format
          // Handle both string and numeric balance formats
          if (balance !== null && balance !== undefined) {
            // Convert to string if it's a number
            const balanceStr = typeof balance === 'string' ? balance : String(balance);
            const numBalance = parseFloat(balanceStr);
            
            if (!isNaN(numBalance)) {
              logger.sampled('WALLET', `Balance retrieved successfully: ${numBalance} DOGE`);
              
              // Update cache
              this.cache.balance = {
                value: balanceStr,
                timestamp: Date.now()
              };
              
              // UPDATE: More selective UI updates to avoid excessive calls
              // Only trigger full updates when absolutely necessary 
              try {
                // Only update wallet indicator if it's the first successful balance retrieval
                // since reconnection, avoiding excessive UI refreshes which cause throttling
                if (!this.connected || !localStorage.getItem('doge_balance_updated')) {
                  // Update wallet indicator only if needed and available
                  if (window.updateWalletIndicator) {
                    window.updateWalletIndicator('connected');
                    logger.debug('Updated wallet indicators after initial balance retrieval');
                    localStorage.setItem('doge_balance_updated', 'true');
                  }
                  
                  // Import notifyMobileConnectionSuccess only for initial connection
                  if (!this.connected) {
                    // Use dynamic import to avoid circular dependencies
                    import('./mobile-wallet-connector').then(({ notifyMobileConnectionSuccess }) => {
                      // Get the cached address
                      const address = this.cache.address?.value || localStorage.getItem('doge_cached_address') || undefined;
                      
                      // Call function with balance info but only for initial connection
                      notifyMobileConnectionSuccess(`Connected: ${numBalance} DOGE`, address);
                      logger.info('Triggered UI update for initial connection');
                    }).catch(err => {
                      logger.warn('Error importing notifyMobileConnectionSuccess:', err);
                    });
                  }
                }
                
                // Always dispatch the balance event for components that need it
                window.dispatchEvent(new CustomEvent('balance_retrieved', {
                  detail: { 
                    balance: numBalance,
                    address: this.cache.address?.value
                  }
                }));
                
                // 4. Also dispatch a wallet ready event
                window.dispatchEvent(new CustomEvent('wallet_ready', {
                  detail: { 
                    address: this.cache.address?.value,
                    balance: numBalance
                  }
                }));
              } catch (error) {
                logger.warn('Error triggering UI updates after balance retrieval:', error);
              }
              
              // Mark request as complete
              this.markRequestComplete(requestKey);
              return balanceStr;
            }
          }
          
          logger.warn(`Invalid balance format received: ${balance}`);
          throw new Error('Invalid balance format received from wallet');
        } catch (error) {
          logger.error(`Failed to get balance (attempt ${4-retries})`, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          // If this is the last attempt, don't delay before throwing
          if (retries > 0) {
            // Add a small delay between retries with exponential backoff
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, 3-retries))); 
          }
        }
      }
      
      // If we have a cached balance and all retries failed, return cached value with warning
      if (this.cache.balance) {
        logger.warn('Using stale cached balance after failed refresh');
        return this.cache.balance.value;
      }
      
      // If we got here, all retries failed and we have no cache
      throw lastError || new Error('Failed to get Dogecoin balance after multiple attempts');
    } finally {
      // Always mark request as complete, even on error
      this.markRequestComplete(requestKey);
    }
  }

  async getTransactions(addressIndex: number = 0): Promise<any[]> {
    // We only skip ADDRESS verification, but we still want to get transactions
    // Only check for address skip verification, not full skip verification
    if (localStorage.getItem('doge_skip_address_verification') === 'true' &&
        !localStorage.getItem('doge_fetch_wallet_data_after_verification') === true) {
      logger.debug("Address verification is being skipped, but we'll still try to get transactions");
      
      // If we have no cached transactions, or if we want to force fetch, proceed with the request
      if (!this.cache.transactions || localStorage.getItem('doge_force_fetch_transactions') === 'true') {
        // Remove force fetch flag if it exists
        localStorage.removeItem('doge_force_fetch_transactions');
        
        // Continue with the fetch process
        logger.info("No cached transactions or force fetch requested - proceeding with transaction fetch");
      } else {
        // Use cached transactions if available during address verification skip
        logger.info("Using cached transactions during address verification skip period");
        return this.cache.transactions.value;
      }
    }
    
    // CRITICAL FIX: Check if there's a recent successful connection
    const lastSuccessful = localStorage.getItem('doge_last_successful_connection');
    if (lastSuccessful) {
      const lastSuccessTime = parseInt(lastSuccessful, 10);
      const now = Date.now();
      if (now - lastSuccessTime < 20000) { // 20 second cooldown
        logger.info("Transactions fetch skipped - successful connection in last 20s");
        if (this.cache.transactions) {
          return this.cache.transactions.value;
        }
      }
    }
    
    // Check cache first
    if (this.cache.transactions) {
      const now = Date.now();
      if (now - this.cache.transactions.timestamp < this.CACHE_TTL) {
        logger.sampled('CACHE_USAGE', `Using cached transactions: ${this.cache.transactions.value.length} items`);
        return this.cache.transactions.value;
      }
    }
    
    // CRITICAL FIX: Check for explicit transactions update cooldown to prevent freezing
    const txCooldownKey = 'doge_transactions_fetch_cooldown';
    const txCooldown = localStorage.getItem(txCooldownKey);
    if (txCooldown) {
      const cooldownTime = parseInt(txCooldown, 10);
      const now = Date.now();
      if (now - cooldownTime < 30000) { // 30 second cooldown between transaction fetches
        logger.debug("Transactions fetch in cooldown period - using cached data");
        if (this.cache.transactions) {
          return this.cache.transactions.value;
        }
        // If no cache, return empty array to avoid errors
        return [];
      }
    }
    
    // Check if this request should be throttled
    const requestKey = `getTransactions-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      // If we have cached data, return it instead of making a new request
      if (this.cache.transactions) {
        logger.debug(`Throttled transactions request - using cached data`);
        return this.cache.transactions.value;
      }
      // If no cache but throttled, return empty array to avoid errors
      return [];
    }
    
    // Set the transactions fetch cooldown immediately
    localStorage.setItem(txCooldownKey, Date.now().toString());
    
    // Check connection status with additional check for disconnectedAddress
    const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
    if (!isExplicitlyConnected && !this.connected) {
      console.log('Not connected to MetaMask, skipping transactions fetch');
      this.markRequestComplete(requestKey);
      
      // If we have disconnected address and cached transactions, use them
      if (this.cache.disconnectedAddress && this.cache.transactions) {
        console.log('Using disconnected address for transactions display');
        // Update localStorage for UI components to use
        localStorage.setItem('doge_using_cached_address', 'true');
        localStorage.setItem('doge_cached_address', this.cache.disconnectedAddress.value);
        
        return this.cache.transactions.value;
      }
      
      // Return empty array for transactions if not connected
      return [];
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
          
          const transactions = await ethereum.request({
            method: 'wallet_invokeSnap',
            params: {
              snapId: SNAP_ID,
              request: {
                method: 'doge_getTransactions',
                params: { addressIndex }
              }
            }
          });
          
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
          console.error(`Failed to get transactions (attempt ${4-retries})`, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          // If this is the last attempt, don't delay before throwing
          if (retries > 0) {
            // Add a small delay between retries with exponential backoff
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, 3-retries))); 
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
      // Always mark request as complete, even on error
      this.markRequestComplete(requestKey);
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
    // CRITICAL FIX: Check if we're in skip verification mode from connection-checker.ts
    if (localStorage.getItem('doge_skip_verification') === 'true') {
      logger.info("Dunes fetch skipped due to verification cooldown - using cached data if available");
      if (this.cache.duneBalances) {
        return this.cache.duneBalances.value;
      }
      // If no cache, return empty object to avoid errors
      return {};
    }
    
    // CRITICAL FIX: Check if there's a recent successful connection
    const lastSuccessful = localStorage.getItem('doge_last_successful_connection');
    if (lastSuccessful) {
      const lastSuccessTime = parseInt(lastSuccessful, 10);
      const now = Date.now();
      if (now - lastSuccessTime < 30000) { // 30 second cooldown
        logger.info("Dunes fetch skipped - successful connection in last 30s");
        if (this.cache.duneBalances) {
          return this.cache.duneBalances.value;
        }
      }
    }
    
    // Check cache first
    if (this.cache.duneBalances) {
      const now = Date.now();
      if (now - this.cache.duneBalances.timestamp < this.CACHE_TTL) {
        logger.sampled('CACHE_USAGE', `Using cached Dune balances`);
        return this.cache.duneBalances.value;
      }
    }
    
    // CRITICAL FIX: Check for explicit dunes update cooldown to prevent freezing
    const dunesCooldownKey = 'doge_dunes_fetch_cooldown';
    const dunesCooldown = localStorage.getItem(dunesCooldownKey);
    if (dunesCooldown) {
      const cooldownTime = parseInt(dunesCooldown, 10);
      const now = Date.now();
      if (now - cooldownTime < 45000) { // 45 second cooldown between dunes fetches
        logger.debug("Dunes fetch in cooldown period - using cached data");
        if (this.cache.duneBalances) {
          return this.cache.duneBalances.value;
        }
        // If no cache, return empty object to avoid errors
        return {};
      }
    }
    
    // Check if this request should be throttled
    const requestKey = `getDuneBalances-${addressIndex}`;
    if (this.shouldThrottle(requestKey)) {
      // If we have cached data, return it instead of making a new request
      if (this.cache.duneBalances) {
        logger.debug(`Throttled Dune balances request - using cached data`);
        return this.cache.duneBalances.value;
      }
      // If no cache but throttled, return empty object to avoid errors
      return {};
    }
    
    // Set the dunes fetch cooldown immediately
    localStorage.setItem(dunesCooldownKey, Date.now().toString());
    
    try {
      // Check connection status with additional check for disconnectedAddress
      const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      if (!isExplicitlyConnected && !this.connected) {
        console.log('Not connected to MetaMask, skipping Dunes fetch');
        this.markRequestComplete(requestKey);
        
        // Return cached data if available, otherwise empty array
        if (this.cache.duneBalances) {
          return this.cache.duneBalances.value;
        }
        return { dunes: [] };
      }
      
      const { ethereum } = window;
      if (!ethereum) {
        this.markRequestComplete(requestKey);
        throw new Error('MetaMask is not installed');
      }
      
      // Add retry logic for more reliable Dune balances retrieval
      let retries = 2; // Fewer retries for Dunes to avoid excessive MetaMask popups
      let lastError: Error | null = null;
      
      while (retries > 0) {
        try {
          console.log(`Requesting Dune balances (attempts remaining: ${retries})`);
          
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
          
          // Update cache
          this.cache.duneBalances = {
            value: balances,
            timestamp: Date.now()
          };
          
          // Mark request as complete
          this.markRequestComplete(requestKey);
          return balances;
          
        } catch (error) {
          console.error(`Failed to get Dune balances (attempt ${3-retries})`, error);
          lastError = error instanceof Error ? error : new Error(String(error));
          retries--;
          
          // If this is the last attempt, don't delay before throwing
          if (retries > 0) {
            // Add a small delay between retries with exponential backoff
            await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, 2-retries))); 
          }
        }
      }
      
      // If we have cached Dune balances and all retries failed, return cached with warning
      if (this.cache.duneBalances) {
        console.warn('Using stale cached Dune balances after failed refresh');
        return this.cache.duneBalances.value;
      }
      
      // If we got here, all retries failed and we have no cache
      throw lastError || new Error('Failed to get Dune balances after multiple attempts');
      
    } finally {
      // Always mark request as complete, even on error
      this.markRequestComplete(requestKey);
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