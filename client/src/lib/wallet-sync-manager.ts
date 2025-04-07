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
      
      // Fetch data in sequence
      console.log('📥 Step 1: Fetching wallet address...');
      const address = await this.fetchAddress();
      console.log('📬 Address fetch result:', address);
      
      console.log('📥 Step 2: Fetching wallet balance...');
      const balance = await this.fetchBalance();
      console.log('💰 Balance fetch result:', balance);
      
      // These can fail if tokens don't exist, so we handle errors gracefully
      console.log('📥 Step 3: About to fetch DRC-20 tokens...');
      try {
        console.log('⏳ Attempting DRC-20 tokens fetch...');
        const tokens = await this.fetchDrc20Tokens();
        console.log('✅ DRC-20 tokens fetch succeeded:', tokens);
      } catch (error) {
        console.log('❌ Error fetching DRC-20 tokens:', error);
        this.updateSyncStatus('drc20', false, undefined, error as Error);
        console.log('🔍 DRC-20 tokens sync status updated with error');
      }
      
      console.log('📥 Step 4: About to fetch Dunes tokens...');
      try {
        console.log('⏳ Attempting Dunes fetch...');
        const dunes = await this.fetchDunes();
        console.log('✅ Dunes fetch succeeded:', dunes);
      } catch (error) {
        console.log('❌ Error fetching Dunes, likely none available:', error);
        this.updateSyncStatus('dunes', false, undefined, error as Error);
        console.log('🔍 Dunes sync status updated with error');
      }
      
      await this.fetchTransactions();
      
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
   * Sync only critical data (address and balance)
   */
  public async syncCriticalData(): Promise<void> {
    if (!isConnected()) {
      console.log('Auto-refreshing critical data skipped - not connected');
      return;
    }
    
    try {
      console.log('Auto-refreshing wallet data - only address and balance');
      
      // Only fetch address and balance
      await this.fetchAddress();
      await this.fetchBalance();
    } catch (error) {
      console.error('Error during critical data sync:', error);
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
      console.log('🔄 Using cached balance:', this.snapService.getCachedBalance());
      return this.snapService.getCachedBalance();
    }
    
    try {
      this.updateSyncStatus(dataType, true);
      
      // Try multiple attempts with progressive backoff
      const maxAttempts = 5;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        console.log(`🔄 Attempting to fetch balance (attempt ${attempt}/${maxAttempts})...`);
        
        try {
          const balanceString = await this.snapService.getBalance();
          const balance = parseFloat(balanceString);
          
          // Update sync status and emit event on success
          this.updateSyncStatus(dataType, false, Date.now());
          console.log(`✅ Balance fetch successful on attempt ${attempt}:`, balance, 'DOGE');
          
          if (!isNaN(balance)) {
            this.emit(SyncEvent.BALANCE_UPDATED, balance);
            return balance;
          } else {
            console.warn(`⚠️ Balance response was not a valid number:`, balanceString);
            throw new Error('Invalid balance format');
          }
        } catch (attemptError) {
          console.warn(`⚠️ Balance fetch attempt ${attempt} failed:`, attemptError);
          
          // On last attempt, throw the error
          if (attempt === maxAttempts) {
            // Import diagnostics on repeated failures 
            if (attempt === maxAttempts) {
              try {
                const { diagnoseMetaMask } = await import('@/utils/metamask-diagnostics');
                console.log('🔍 Running MetaMask diagnostics after multiple balance fetch failures...');
                await diagnoseMetaMask();
              } catch (diagError) {
                console.error('❌ Failed to run diagnostics:', diagError);
              }
            }
            
            // Only update error status on final failure
            this.updateSyncStatus(dataType, false, undefined, attemptError as Error);
            throw attemptError;
          }
          
          // Otherwise, wait before retrying
          const backoffMs = Math.min(1000 * Math.pow(2, attempt - 1), 8000);
          console.log(`⏱️ Waiting ${backoffMs}ms before retry ${attempt + 1}...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
      
      // This should never be reached due to the throw inside the loop
      throw new Error('Failed to get balance after all attempts');
    } catch (error) {
      console.error('❌ All balance fetch attempts failed:', error);
      
      // Last resort: use cached balance if available (even if expired)
      const cachedBalance = this.snapService.getCachedBalance();
      if (cachedBalance !== undefined) {
        console.log('📊 All balance fetch attempts failed, using cached balance:', cachedBalance);
        return cachedBalance;
      }
      
      // No cache available, must throw
      console.error('❌ No cached balance available after failed fetches');
      throw error;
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
    console.log('📥 Step 5: About to fetch transaction history...');
    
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
      
      // Try multiple attempts with progressive backoff
      const maxAttempts = 3;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        console.log(`⏳ Requesting transaction history (attempt ${attempt}/${maxAttempts})...`);
        
        try {
          const transactions = await this.snapService.getTransactions();
          this.updateSyncStatus(dataType, false, Date.now());
          
          if (transactions && transactions.length) {
            console.log(`✅ Transactions retrieved on attempt ${attempt}:`, transactions.length, 'items');
            this.emit(SyncEvent.TRANSACTIONS_UPDATED, transactions);
          } else {
            console.log('📄 No transactions found in wallet');
          }
          
          return transactions;
        } catch (attemptError) {
          console.warn(`⚠️ Transaction fetch attempt ${attempt} failed:`, attemptError);
          
          // Run diagnostics on last failed attempt
          if (attempt === maxAttempts) {
            // Only run diagnostics on final failure
            try {
              const { diagnoseMetaMask } = await import('@/utils/metamask-diagnostics');
              console.log('🔍 Running MetaMask diagnostics after multiple transaction fetch failures...');
              await diagnoseMetaMask();
            } catch (diagError) {
              console.error('❌ Failed to run diagnostics:', diagError);
            }
            
            // Update error status
            this.updateSyncStatus(dataType, false, undefined, attemptError as Error);
            
            // Use cached data if available, even if expired
            const cachedTxs = this.snapService.getCachedTransactions();
            if (cachedTxs) {
              console.log(`📊 All ${maxAttempts} transaction fetch attempts failed, using cached transactions`);
              return cachedTxs;
            }
            
            console.error('❌ Error fetching transactions after all attempts, no cache available:', attemptError);
            throw attemptError;
          }
          
          // Wait before retrying with exponential backoff
          const backoffMs = Math.min(1000 * Math.pow(2, attempt - 1), 4000);
          console.log(`⏱️ Waiting ${backoffMs}ms before retry ${attempt + 1}...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
      
      throw new Error('Failed to get transactions after all attempts (should not reach here)');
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