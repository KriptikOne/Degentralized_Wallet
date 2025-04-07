/**
 * WalletSyncManager
 * 
 * A centralized system to manage wallet data synchronization across the application.
 * This module coordinates fetching wallet address, balances, tokens, and transaction data
 * at appropriate intervals and caches the results to minimize redundant API calls.
 */

import { SnapService } from './snap-service';
import { isConnected } from '@/utils/connection-utils';
import { toast } from '@/hooks/use-toast';

// Configure synchronization intervals
const SYNC_CONFIG = {
  // Main refresh interval (normally aligns with fee rate refresh from server)
  mainRefreshInterval: 2 * 60 * 1000, // 2 minutes
  
  // Short refresh for critical data (address, balance)
  quickRefreshInterval: 30 * 1000, // 30 seconds
  
  // Cache TTL values for different data types
  cacheTTL: {
    address: 5 * 60 * 1000, // 5 minutes
    balance: 2 * 60 * 1000, // 2 minutes
    tokens: 5 * 60 * 1000, // 5 minutes
    dunes: 5 * 60 * 1000, // 5 minutes
    transactions: 10 * 60 * 1000, // 10 minutes
  },
  
  // Maximum consecutive fetch errors before backing off
  maxConsecutiveErrors: 3,
  
  // Error backoff period
  errorBackoffPeriod: 5 * 60 * 1000, // 5 minutes
};

// Data fetch status types
export type DataType = 'address' | 'balance' | 'drc20' | 'dunes' | 'transactions';

interface SyncStatus {
  lastFetch: number;
  isLoading: boolean;
  consecutiveErrors: number;
  lastError?: Error;
}

// Events for internal communication
export enum SyncEvent {
  SYNC_STARTED = 'wallet_sync_started',
  SYNC_COMPLETED = 'wallet_sync_completed',
  SYNC_ERROR = 'wallet_sync_error',
  ADDRESS_UPDATED = 'wallet_address_updated',
  BALANCE_UPDATED = 'wallet_balance_updated',
  TOKENS_UPDATED = 'wallet_tokens_updated',
  DUNES_UPDATED = 'wallet_dunes_updated',
  TRANSACTIONS_UPDATED = 'wallet_transactions_updated',
}

// Main synchronization manager class
export class WalletSyncManager {
  private static instance: WalletSyncManager;
  private snapService: SnapService;
  private syncStatus: Record<DataType, SyncStatus>;
  private refreshTimerId?: number;
  private quickRefreshTimerId?: number;
  private isSyncInProgress: boolean = false;
  private lastFullSyncTime: number = 0;
  private eventListeners: Map<SyncEvent, Function[]> = new Map();

  private constructor() {
    this.snapService = SnapService.getInstance();
    this.syncStatus = {
      address: { lastFetch: 0, isLoading: false, consecutiveErrors: 0 },
      balance: { lastFetch: 0, isLoading: false, consecutiveErrors: 0 },
      drc20: { lastFetch: 0, isLoading: false, consecutiveErrors: 0 },
      dunes: { lastFetch: 0, isLoading: false, consecutiveErrors: 0 },
      transactions: { lastFetch: 0, isLoading: false, consecutiveErrors: 0 },
    };
    
    // Add fee rate update event listener for sync coordination
    window.addEventListener('fee_rate_updated', this.handleFeeRateUpdate);
    
    // Automatically clean up event listeners when window is unloaded
    window.addEventListener('unload', () => {
      window.removeEventListener('fee_rate_updated', this.handleFeeRateUpdate);
      this.stopAllSyncs();
    });
  }

  public static getInstance(): WalletSyncManager {
    if (!WalletSyncManager.instance) {
      WalletSyncManager.instance = new WalletSyncManager();
    }
    return WalletSyncManager.instance;
  }

  /**
   * Start automatic synchronization of wallet data
   */
  public startAutoSync(): void {
    console.log('Starting automatic wallet data synchronization');
    
    // Clear any existing timers
    this.stopAllSyncs();
    
    // Perform initial sync
    this.syncAllWalletData();
    
    // Set up regular sync intervals
    this.refreshTimerId = window.setInterval(() => {
      this.syncAllWalletData();
    }, SYNC_CONFIG.mainRefreshInterval);
    
    this.quickRefreshTimerId = window.setInterval(() => {
      this.syncCriticalData();
    }, SYNC_CONFIG.quickRefreshInterval);
  }

  /**
   * Stop all automatic synchronization
   */
  public stopAllSyncs(): void {
    if (this.refreshTimerId) {
      window.clearInterval(this.refreshTimerId);
      this.refreshTimerId = undefined;
    }
    
    if (this.quickRefreshTimerId) {
      window.clearInterval(this.quickRefreshTimerId);
      this.quickRefreshTimerId = undefined;
    }
  }

  /**
   * Subscribe to sync events
   */
  public subscribe(event: SyncEvent, callback: Function): () => void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    
    this.eventListeners.get(event)?.push(callback);
    
    // Return unsubscribe function
    return () => {
      const listeners = this.eventListeners.get(event);
      if (listeners) {
        this.eventListeners.set(
          event,
          listeners.filter(cb => cb !== callback)
        );
      }
    };
  }

  /**
   * Manually trigger a full sync of all wallet data
   * Following the exact flow required by the application:
   * 1. Fetch wallet balance
   * 2. Update wallet indicator to green (connected)
   * 3. Fetch transactions
   * 4. Fetch DRC-20 tokens
   * 5. Fetch Dunes tokens
   */
  public async syncAllWalletData(force: boolean = false): Promise<void> {
    console.log('🔄 syncAllWalletData called with force =', force);
    
    // Skip if already syncing or not connected (unless forced)
    if (this.isSyncInProgress && !force) {
      console.log('⏳ Sync already in progress, skipping this request');
      return;
    }
    
    if (!isConnected() && !force) {
      console.log('❌ Auto-refresh skipped - not connected and force=false');
      return;
    }
    
    try {
      this.isSyncInProgress = true;
      this.emit(SyncEvent.SYNC_STARTED);
      console.log('📊 Auto-refreshing wallet data - full sync started');

      // STEP 1: Get the cached address first to use for subsequent calls
      // We're still requesting the address, but using cached for subsequent calls
      console.log('📥 Step 1: Fetching wallet address...');
      const address = await this.fetchAddress();
      console.log('📬 Address fetch result:', address);
      
      // STEP 2: Fetch wallet balance - the FIRST main operation in the flow
      console.log('📥 Step 2: Fetching wallet balance...');
      const balance = await this.fetchBalance();
      console.log('💰 Balance fetch result:', balance, 'DOGE');
      
      // STEP 3: Update wallet indicator to green (connected) state
      // This MUST happen immediately after balance is fetched
      if (balance !== undefined && !isNaN(balance)) {
        console.log('🔄 Updating wallet connection indicator to green (connected)');
        if (typeof window !== 'undefined' && (window as any).updateWalletIndicator) {
          (window as any).updateWalletIndicator('connected');
          // Dispatch wallet state update event
          const event = new CustomEvent('doge-wallet-state-updated', { detail: { state: 'connected' } });
          document.dispatchEvent(event);
          console.log('Dispatched wallet state update event: connected');
        }
      }
      
      // STEP 4: Fetch transactions immediately after indicator is updated
      console.log('📥 Step 3: Fetching transaction history...');
      try {
        const transactions = await this.fetchTransactions();
        console.log('📜 Transaction history fetch result:', 
          transactions ? `${transactions.length} transactions` : 'No transactions found');
      } catch (error) {
        console.log('❌ Error fetching transactions:', error);
        this.updateSyncStatus('transactions', false, undefined, error as Error);
        console.log('🔍 Transaction sync status updated with error');
      }
      
      // STEP 5: Fetch DRC-20 tokens (lower priority)
      console.log('📥 Step 4: About to fetch DRC-20 tokens...');
      try {
        console.log('⏳ Attempting DRC-20 tokens fetch...');
        const tokens = await this.fetchDrc20Tokens();
        console.log('✅ DRC-20 tokens fetch succeeded:', tokens);
      } catch (error) {
        console.log('❌ Error fetching DRC-20 tokens:', error);
        this.updateSyncStatus('drc20', false, undefined, error as Error);
        console.log('🔍 DRC-20 tokens sync status updated with error');
      }
      
      // STEP 6: Fetch Dunes tokens (lowest priority)
      console.log('📥 Step 5: About to fetch Dunes tokens...');
      try {
        console.log('⏳ Attempting Dunes fetch...');
        const dunes = await this.fetchDunes();
        console.log('✅ Dunes fetch succeeded:', dunes);
      } catch (error) {
        console.log('❌ Error fetching Dunes, likely none available:', error);
        this.updateSyncStatus('dunes', false, undefined, error as Error);
        console.log('🔍 Dunes sync status updated with error');
      }
      
      this.lastFullSyncTime = Date.now();
      this.emit(SyncEvent.SYNC_COMPLETED);
    } catch (error) {
      console.error('Error during full wallet sync:', error);
      this.emit(SyncEvent.SYNC_ERROR, error);
      
      // Show toast only for critical errors
      if (error instanceof Error && 
          !error.message.includes('not found') && 
          !error.message.includes('no tokens')) {
        toast({
          title: 'Wallet Sync Error',
          description: 'Failed to refresh wallet data. Please try again later.',
          variant: 'destructive',
        });
      }
    } finally {
      this.isSyncInProgress = false;
    }
  }

  /**
   * Sync only critical data (address, balance, and transactions)
   * Following the exact flow required by the application:
   * 1. Fetch wallet balance
   * 2. Update wallet indicator to green (connected)
   * 3. Fetch transactions
   */
  public async syncCriticalData(): Promise<void> {
    if (!isConnected()) {
      console.log('❌ Auto-refreshing critical data skipped - not connected');
      return;
    }
    
    try {
      console.log('🔄 Auto-refreshing wallet data - only address and balance');
      
      console.log('Fetching wallet information...');
      // STEP 1: Get the cached address first to use for subsequent calls
      const address = await this.fetchAddress();
      
      // STEP 2: Fetch wallet balance - the FIRST main operation in the flow
      console.log('📥 Step 1: Requesting wallet balance...');
      const balance = await this.fetchBalance();
      console.log('Balance retrieved successfully:', balance, 'DOGE');
      
      // STEP 3: Update wallet indicator to green (connected) state
      // This MUST happen immediately after balance is fetched
      if (balance !== undefined && !isNaN(balance)) {
        console.log('Green indicator check - activating connected (green) state');
        if (typeof window !== 'undefined' && (window as any).updateWalletIndicator) {
          (window as any).updateWalletIndicator('connected');
          // Dispatch wallet state update event
          const event = new CustomEvent('doge-wallet-state-updated', { detail: { state: 'connected' } });
          document.dispatchEvent(event);
          console.log('Dispatched wallet state update event: connected');
        }
      }
      
      // STEP 4: Fetch transactions immediately after indicator is updated
      console.log('📥 Step 2: Requesting transaction history...');
      try {
        const transactions = await this.fetchTransactions();
        console.log('Transactions retrieved:', transactions ? `${transactions.length} items` : 'No transactions found');
      } catch (txError) {
        console.warn('⚠️ Error fetching transactions in critical data sync:', txError);
      }
    } catch (error) {
      console.error('❌ Error during critical data sync:', error);
    }
  }

  /**
   * Handle fee rate update event to coordinate synchronization
   */
  private handleFeeRateUpdate = (): void => {
    console.log('Fee rate updated, triggering wallet data refresh');
    
    // If it's been more than half the main refresh interval since the last full sync
    // or if we've never done a full sync, do a full sync
    const timeSinceLastSync = Date.now() - this.lastFullSyncTime;
    if (timeSinceLastSync > SYNC_CONFIG.mainRefreshInterval / 2 || this.lastFullSyncTime === 0) {
      this.syncAllWalletData();
    } else {
      // Otherwise, just do a quick refresh of critical data
      this.syncCriticalData();
    }
  };

  /**
   * Fetch wallet address
   */
  private async fetchAddress(): Promise<string | undefined> {
    const dataType: DataType = 'address';
    
    // Skip if cached and cache is still valid
    if (this.isCacheValid(dataType) && !this.shouldBackoff(dataType)) {
      console.log('Using cached address:', this.snapService.getCachedAddress());
      return this.snapService.getCachedAddress();
    }
    
    try {
      this.updateSyncStatus(dataType, true);
      
      const address = await this.snapService.getAddress();
      this.updateSyncStatus(dataType, false, Date.now());
      console.log('Address fetch successful:', address);
      
      if (address) {
        this.emit(SyncEvent.ADDRESS_UPDATED, address);
      }
      
      return address;
    } catch (error) {
      console.error('Error fetching address:', error);
      this.updateSyncStatus(dataType, false, undefined, error as Error);
      throw error;
    }
  }

  /**
   * Fetch wallet balance
   */
  private async fetchBalance(): Promise<number | undefined> {
    const dataType: DataType = 'balance';
    
    // Skip if cached and cache is still valid
    if (this.isCacheValid(dataType) && !this.shouldBackoff(dataType)) {
      console.log('Using cached balance:', this.snapService.getCachedBalance());
      return this.snapService.getCachedBalance();
    }
    
    try {
      this.updateSyncStatus(dataType, true);
      
      console.log('Attempting to fetch balance (attempt 1/2)...');
      const balanceString = await this.snapService.getBalance();
      // Convert string balance to number
      const balance = parseFloat(balanceString);
      this.updateSyncStatus(dataType, false, Date.now());
      
      console.log('Balance fetch successful on attempt 1:', balance, 'DOGE');
      
      if (!isNaN(balance)) {
        this.emit(SyncEvent.BALANCE_UPDATED, balance);
        return balance;
      }
      
      throw new Error('Invalid balance format');
    } catch (error) {
      console.error('Error fetching balance (attempt 1):', error);
      
      // Try one more time for balance as it's critical
      try {
        console.log('Retrying balance fetch (attempt 2/2)...');
        const balanceString = await this.snapService.getBalance();
        // Convert string balance to number
        const balance = parseFloat(balanceString);
        this.updateSyncStatus(dataType, false, Date.now());
        
        console.log('Balance fetch successful on attempt 2:', balance, 'DOGE');
        
        if (!isNaN(balance)) {
          this.emit(SyncEvent.BALANCE_UPDATED, balance);
          return balance;
        }
        
        throw new Error('Invalid balance format on retry');
      } catch (retryError) {
        console.error('Error fetching balance on retry (attempt 2):', retryError);
        this.updateSyncStatus(dataType, false, undefined, retryError as Error);
        throw retryError;
      }
    }
  }

  /**
   * Fetch DRC-20 tokens
   */
  private async fetchDrc20Tokens(): Promise<any[] | undefined> {
    const dataType: DataType = 'drc20';
    
    // Skip if cached and cache is still valid
    if (this.isCacheValid(dataType) && !this.shouldBackoff(dataType)) {
      const cachedTokens = this.snapService.getCachedDrc20Tokens();
      if (cachedTokens) {
        console.log('Using cached DRC-20 tokens');
        return cachedTokens;
      }
    }
    
    try {
      this.updateSyncStatus(dataType, true);
      
      console.log('🔍 Fetching DRC-20 tokens with getDrc20Balance...');
      console.log('📤 Requesting DRC-20 tokens data via snapService.getDrc20Balance(0)...');
      
      // Initialize tokens array outside the inner try block
      let tokens: any[] = [];
      
      try {
        // Use getDrc20Balance instead of getDrc20Tokens
        console.log('🚀 Making API call to getDrc20Balance...');
        const result = await this.snapService.getDrc20Balance(0);
        console.log('📥 Raw response from getDrc20Balance:', result);
        this.updateSyncStatus(dataType, false, Date.now());
        
        if (result && result.tokens && Array.isArray(result.tokens)) {
          tokens = result.tokens.map((token: any) => ({
            name: token.ticker,
            ticker: token.ticker,
            amount: token.balance || "0",
            price: "N/A"
          }));
          console.log('🔄 Transformed token data:', tokens);
        } else {
          console.log('⚠️ Unexpected response format from getDrc20Balance:', result);
        }
        
        console.log('✅ DRC-20 tokens fetch successful:', tokens);
      } catch (innerError) {
        console.error('❌ Inner error in getDrc20Balance call:', innerError);
        throw innerError;
      }
      
      // Emit event if we have tokens
      if (tokens.length > 0) {
        this.emit(SyncEvent.TOKENS_UPDATED, tokens);
      }
      
      return tokens;
    } catch (error) {
      // Handle "method not found" gracefully - likely means no tokens
      if (error instanceof Error && error.message.includes('Method not found')) {
        console.log('No DRC-20 tokens available in wallet');
        this.updateSyncStatus(dataType, false, Date.now());
        return [];
      }
      
      console.error('Error fetching DRC-20 tokens:', error);
      this.updateSyncStatus(dataType, false, undefined, error as Error);
      throw error;
    }
  }

  /**
   * Fetch Dunes tokens
   */
  private async fetchDunes(): Promise<any> {
    const dataType: DataType = 'dunes';
    
    // Skip if cached and cache is still valid
    if (this.isCacheValid(dataType) && !this.shouldBackoff(dataType)) {
      const cachedDunes = this.snapService.getCachedDuneBalances();
      if (cachedDunes) {
        console.log('Using cached Dunes');
        return cachedDunes;
      }
    }
    
    try {
      this.updateSyncStatus(dataType, true);
      
      console.log('Fetching Dune token balances...');
      console.log('Requesting Dunes data...');
      const dunes = await this.snapService.getDuneBalancesForAccount();
      this.updateSyncStatus(dataType, false, Date.now());
      
      console.log('Dunes fetch successful:', dunes);
      
      if (dunes) {
        this.emit(SyncEvent.DUNES_UPDATED, dunes);
      }
      
      return dunes;
    } catch (error) {
      // Handle "method not found" gracefully - likely means no dunes
      if (error instanceof Error && error.message.includes('Method not found')) {
        console.log('No Dunes available in wallet');
        this.updateSyncStatus(dataType, false, Date.now());
        return { dunes: [] as any[] };
      }
      
      console.error('Error fetching Dunes:', error);
      this.updateSyncStatus(dataType, false, undefined, error as Error);
      throw error;
    }
  }

  /**
   * Fetch transaction history
   */
  private async fetchTransactions(): Promise<any[] | undefined> {
    const dataType: DataType = 'transactions';
    console.log('📥 About to fetch transaction history...');
    
    // Skip if cached and cache is still valid
    if (this.isCacheValid(dataType) && !this.shouldBackoff(dataType)) {
      const cachedTxs = this.snapService.getCachedTransactions();
      if (cachedTxs) {
        console.log('🔄 Using cached transactions');
        return cachedTxs;
      }
    }
    
    try {
      this.updateSyncStatus(dataType, true);
      
      console.log('⏳ Requesting transaction history from MetaMask snap...');
      const transactions = await this.snapService.getTransactions();
      this.updateSyncStatus(dataType, false, Date.now());
      
      if (transactions && transactions.length) {
        console.log('✅ Transactions retrieved:', transactions.length, 'items');
        this.emit(SyncEvent.TRANSACTIONS_UPDATED, transactions);
      } else {
        console.log('📄 No transactions found in wallet');
      }
      
      return transactions;
    } catch (error) {
      console.error('❌ Error fetching transactions:', error);
      this.updateSyncStatus(dataType, false, undefined, error as Error);
      console.log('🔍 Transaction sync status updated with error');
      throw error;
    }
  }

  /**
   * Check if cache is still valid for a data type
   */
  private isCacheValid(dataType: DataType): boolean {
    const lastFetch = this.syncStatus[dataType].lastFetch;
    const now = Date.now();
    const cacheTTL = SYNC_CONFIG.cacheTTL[dataType as keyof typeof SYNC_CONFIG.cacheTTL];
    
    return lastFetch > 0 && now - lastFetch < cacheTTL;
  }

  /**
   * Check if we should back off due to consecutive errors
   */
  private shouldBackoff(dataType: DataType): boolean {
    const status = this.syncStatus[dataType];
    return status.consecutiveErrors >= SYNC_CONFIG.maxConsecutiveErrors;
  }

  /**
   * Update sync status for a data type
   */
  private updateSyncStatus(
    dataType: DataType,
    isLoading: boolean,
    lastFetch?: number,
    error?: Error
  ): void {
    if (error) {
      this.syncStatus[dataType].consecutiveErrors += 1;
      this.syncStatus[dataType].lastError = error;
    } else if (!isLoading) {
      this.syncStatus[dataType].consecutiveErrors = 0;
      this.syncStatus[dataType].lastError = undefined;
    }
    
    this.syncStatus[dataType].isLoading = isLoading;
    
    if (lastFetch !== undefined) {
      this.syncStatus[dataType].lastFetch = lastFetch;
    }
  }

  /**
   * Emit an event to subscribers
   */
  private emit(event: SyncEvent, ...args: any[]): void {
    const listeners = this.eventListeners.get(event);
    if (listeners) {
      listeners.forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }
}

// Hooks for React components
export const useSyncManager = () => {
  return WalletSyncManager.getInstance();
};

// Initialize the sync manager
export const initWalletSyncManager = () => {
  const syncManager = WalletSyncManager.getInstance();
  syncManager.startAutoSync();
  return syncManager;
};