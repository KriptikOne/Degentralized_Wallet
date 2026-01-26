/**
 * useWalletSync Hook
 * 
 * A React hook for components to connect to the wallet synchronization system.
 * This hook provides access to wallet data and synchronization status.
 */

import { useState, useEffect, useCallback } from 'react';
import { WalletSyncManager, SyncEvent, DataType } from '@/lib/wallet-sync-manager';
import { SnapService } from '@/lib/snap-service';
import { isValidConnection } from '@/utils/connection-utils';

export interface WalletSyncState {
  address: string | undefined;
  balance: number | undefined;
  drc20Tokens: any[] | undefined;
  duneBalances: any | undefined;
  transactions: any[] | undefined;
  isLoading: {
    address: boolean;
    balance: boolean;
    drc20: boolean;
    dunes: boolean;
    transactions: boolean;
    any: boolean; // true if any data type is loading
  };
  lastUpdated: {
    address: number;
    balance: number;
    drc20: number;
    dunes: number;
    transactions: number;
  };
}

export function useWalletSync() {
  const syncManager = WalletSyncManager.getInstance();
  const snapService = SnapService.getInstance();
  
  // Initial state setup
  const [syncState, setSyncState] = useState<WalletSyncState>({
    address: snapService.getCachedAddress(),
    balance: snapService.getCachedBalance(),
    drc20Tokens: snapService.getCachedDrc20Tokens(),
    duneBalances: snapService.getCachedDuneBalances(),
    transactions: snapService.getCachedTransactions(),
    isLoading: {
      address: false,
      balance: false,
      drc20: false,
      dunes: false,
      transactions: false,
      any: false,
    },
    lastUpdated: {
      address: 0,
      balance: 0,
      drc20: 0,
      dunes: 0,
      transactions: 0,
    },
  });
  
  // Set loading state for a specific data type
  const setLoading = useCallback((dataType: DataType, isLoading: boolean) => {
    setSyncState(prev => ({
      ...prev,
      isLoading: {
        ...prev.isLoading,
        [dataType]: isLoading,
        any: isLoading || 
             prev.isLoading.address || 
             prev.isLoading.balance || 
             prev.isLoading.drc20 || 
             prev.isLoading.dunes || 
             prev.isLoading.transactions
      }
    }));
  }, []);
  
  // Update data in the state
  const updateData = useCallback((
    dataType: DataType, 
    data: any, 
    timestamp: number = Date.now()
  ) => {
    setSyncState(prev => {
      const newState = { ...prev };
      
      switch (dataType) {
        case 'address':
          newState.address = data;
          break;
        case 'balance':
          newState.balance = data;
          break;
        case 'drc20':
          newState.drc20Tokens = data;
          break;
        case 'dunes':
          newState.duneBalances = data;
          break;
        case 'transactions':
          newState.transactions = data;
          break;
      }
      
      newState.lastUpdated = {
        ...prev.lastUpdated,
        [dataType]: timestamp
      };
      
      return newState;
    });
  }, []);
  
  // Force a refresh of all wallet data
  const refreshAllData = useCallback(async () => {
    if (!isValidConnection()) {
      console.log('Cannot refresh - not connected to wallet');
      return;
    }
    
    try {
      // Set all to loading state
      setSyncState(prev => ({
        ...prev,
        isLoading: {
          address: true,
          balance: true,
          drc20: true,
          dunes: true,
          transactions: true,
          any: true,
        }
      }));
      
      // Trigger sync
      await syncManager.syncAllWalletData(true);
    } catch (error) {
      console.error('Error refreshing wallet data:', error);
    } finally {
      // Update from cache regardless of errors
      setSyncState(prev => ({
        ...prev,
        address: snapService.getCachedAddress(),
        balance: snapService.getCachedBalance(),
        drc20Tokens: snapService.getCachedDrc20Tokens(),
        duneBalances: snapService.getCachedDuneBalances(),
        transactions: snapService.getCachedTransactions(),
        isLoading: {
          address: false,
          balance: false,
          drc20: false,
          dunes: false,
          transactions: false,
          any: false,
        }
      }));
    }
  }, [syncManager, snapService]);
  
  // Connect event handlers on mount
  useEffect(() => {
    // Handler for sync started event
    const handleSyncStarted = () => {
      setSyncState(prev => ({
        ...prev,
        isLoading: {
          ...prev.isLoading,
          any: true
        }
      }));
    };
    
    // Handler for sync completed event
    const handleSyncCompleted = () => {
      // Update from cache
      setSyncState(prev => ({
        ...prev,
        address: snapService.getCachedAddress(),
        balance: snapService.getCachedBalance(),
        drc20Tokens: snapService.getCachedDrc20Tokens(),
        duneBalances: snapService.getCachedDuneBalances(),
        transactions: snapService.getCachedTransactions(),
        isLoading: {
          address: false,
          balance: false,
          drc20: false,
          dunes: false,
          transactions: false,
          any: false,
        }
      }));
    };
    
    // Individual data update handlers
    const handleAddressUpdated = (address: string) => {
      setLoading('address', false);
      updateData('address', address);
    };
    
    const handleBalanceUpdated = (balance: number) => {
      setLoading('balance', false);
      updateData('balance', balance);
    };
    
    const handleTokensUpdated = (tokens: any[]) => {
      setLoading('drc20', false);
      updateData('drc20', tokens);
    };
    
    const handleDunesUpdated = (dunes: any) => {
      setLoading('dunes', false);
      updateData('dunes', dunes);
    };
    
    const handleTransactionsUpdated = (transactions: any[]) => {
      setLoading('transactions', false);
      updateData('transactions', transactions);
    };
    
    // Subscribe to events
    const unsubscribeSyncStarted = syncManager.subscribe(
      SyncEvent.SYNC_STARTED, 
      handleSyncStarted
    );
    
    const unsubscribeSyncCompleted = syncManager.subscribe(
      SyncEvent.SYNC_COMPLETED, 
      handleSyncCompleted
    );
    
    const unsubscribeAddressUpdated = syncManager.subscribe(
      SyncEvent.ADDRESS_UPDATED, 
      handleAddressUpdated
    );
    
    const unsubscribeBalanceUpdated = syncManager.subscribe(
      SyncEvent.BALANCE_UPDATED, 
      handleBalanceUpdated
    );
    
    const unsubscribeTokensUpdated = syncManager.subscribe(
      SyncEvent.TOKENS_UPDATED, 
      handleTokensUpdated
    );
    
    const unsubscribeDunesUpdated = syncManager.subscribe(
      SyncEvent.DUNES_UPDATED, 
      handleDunesUpdated
    );
    
    const unsubscribeTransactionsUpdated = syncManager.subscribe(
      SyncEvent.TRANSACTIONS_UPDATED, 
      handleTransactionsUpdated
    );
    
    // Cleanup on unmount
    return () => {
      unsubscribeSyncStarted();
      unsubscribeSyncCompleted();
      unsubscribeAddressUpdated();
      unsubscribeBalanceUpdated();
      unsubscribeTokensUpdated();
      unsubscribeDunesUpdated();
      unsubscribeTransactionsUpdated();
    };
  }, [
    syncManager, 
    snapService, 
    setLoading, 
    updateData
  ]);
  
  return {
    ...syncState,
    refreshAllData,
    snapService,
    syncManager,
  };
}