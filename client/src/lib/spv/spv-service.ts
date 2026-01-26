/**
 * SPV Service - Main Integration Layer
 * 
 * Coordinates all SPV components to provide a complete SPV node implementation
 * for the Degentralized Wallet.
 */

import { spvStorage, BlockHeader } from './spv-storage';
import { discoverPeers, type PeerAddress } from './dns-seeds';
import { headerSynchronizer, type HeaderSyncStatus } from './header-sync';
import { verifyMerkleProof, type MerkleProof } from './merkle-validator';
import { BloomFilter, createAddressFilter } from './bloom-filter';

/**
 * SPV Node status
 */
export interface SPVNodeStatus {
  isInitialized: boolean;
  isRunning: boolean;
  peersConnected: number;
  headersSynced: number;
  targetHeight: number;
  syncProgress: number; // 0-100
  lastBlockTime: number;
  isSyncing: boolean;
}

/**
 * SPV Transaction verification result
 */
export interface SPVTransactionResult {
  txid: string;
  verified: boolean;
  blockHeight: number;
  blockHash: string;
  confirmations: number;
  error?: string;
}

/**
 * Main SPV Service class
 */
class SPVService {
  private initialized = false;
  private running = false;
  private peers: PeerAddress[] = [];
  private bloomFilter: BloomFilter | null = null;
  private statusListeners: Array<(status: SPVNodeStatus) => void> = [];

  /**
   * Initialize the SPV node
   */
  async initialize(): Promise<void> {
    if (this.initialized) {
      return;
    }

    try {
      console.log('Initializing SPV node...');

      // Initialize storage
      await spvStorage.init();

      // Initialize header synchronizer
      await headerSynchronizer.initialize();

      // Discover peers
      this.peers = await discoverPeers();
      console.log(`Discovered ${this.peers.length} peers`);

      this.initialized = true;
      this.notifyStatusChange();

      console.log('SPV node initialized successfully');
    } catch (error) {
      console.error('Failed to initialize SPV node:', error);
      throw error;
    }
  }

  /**
   * Start the SPV node
   */
  async start(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    if (this.running) {
      return;
    }

    try {
      console.log('Starting SPV node...');

      // Start listening for header sync status changes
      headerSynchronizer.onStatusChange((syncStatus) => {
        this.notifyStatusChange();
      });

      this.running = true;
      this.notifyStatusChange();

      console.log('SPV node started successfully');
    } catch (error) {
      console.error('Failed to start SPV node:', error);
      throw error;
    }
  }

  /**
   * Stop the SPV node
   */
  async stop(): Promise<void> {
    if (!this.running) {
      return;
    }

    try {
      console.log('Stopping SPV node...');

      // Stop header sync if running
      await headerSynchronizer.stopSync();

      this.running = false;
      this.notifyStatusChange();

      console.log('SPV node stopped successfully');
    } catch (error) {
      console.error('Failed to stop SPV node:', error);
      throw error;
    }
  }

  /**
   * Sync from a specific checkpoint
   */
  async syncFromCheckpoint(checkpointHeight: number, checkpointHash: string): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      console.log(`Starting sync from checkpoint ${checkpointHeight}`);
      await headerSynchronizer.syncFromCheckpoint(checkpointHeight, checkpointHash);
      console.log('Sync completed successfully');
    } catch (error) {
      console.error('Sync failed:', error);
      throw error;
    }
  }

  /**
   * Create and set a Bloom filter for an address
   */
  async setAddressFilter(addresses: string[]): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      console.log(`Creating Bloom filter for ${addresses.length} addresses`);

      // Create optimized Bloom filter
      this.bloomFilter = createAddressFilter(addresses, 0.0001);

      // Store in SPV storage
      await spvStorage.saveBloomFilter({
        id: 'current',
        filter: this.bloomFilter.getFilterData(),
        addresses,
        createdAt: Date.now(),
      });

      console.log('Bloom filter created and saved');
    } catch (error) {
      console.error('Failed to create Bloom filter:', error);
      throw error;
    }
  }

  /**
   * Verify a transaction using SPV
   */
  async verifyTransaction(
    txid: string,
    blockHeight?: number,
    merkleProof?: MerkleProof
  ): Promise<SPVTransactionResult> {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      // If no block height provided, try to find it in storage
      if (!blockHeight) {
        const tx = await spvStorage.getTransaction(txid);
        if (tx) {
          blockHeight = tx.blockHeight;
        } else {
          return {
            txid,
            verified: false,
            blockHeight: 0,
            blockHash: '',
            confirmations: 0,
            error: 'Transaction not found and no block height provided',
          };
        }
      }

      // Get block header
      const header = await headerSynchronizer.getHeader(blockHeight);
      if (!header) {
        return {
          txid,
          verified: false,
          blockHeight,
          blockHash: '',
          confirmations: 0,
          error: `Block header not found for height ${blockHeight}`,
        };
      }

      // If no Merkle proof provided, try to get it from storage
      if (!merkleProof) {
        const tx = await spvStorage.getTransaction(txid);
        if (tx && tx.merkleProof) {
          // Convert stored proof to MerkleProof format
          merkleProof = {
            txid,
            blockHash: tx.blockHash,
            merkleRoot: header.merkleRoot,
            hashes: tx.merkleProof,
            flags: 0, // Will be derived from proof structure
          };
        } else {
          return {
            txid,
            verified: false,
            blockHeight,
            blockHash: header.hash,
            confirmations: 0,
            error: 'Merkle proof not available',
          };
        }
      }

      // Verify the Merkle proof
      const indices = merkleProof.hashes.map((_, i) => (merkleProof!.flags >> i) & 1);
      const verified = await verifyMerkleProof(
        txid,
        header.merkleRoot,
        merkleProof.hashes,
        indices
      );

      // Calculate confirmations
      const latestHeader = await spvStorage.getLatestHeader();
      const confirmations = latestHeader ? latestHeader.height - blockHeight + 1 : 0;

      return {
        txid,
        verified,
        blockHeight,
        blockHash: header.hash,
        confirmations,
      };
    } catch (error) {
      console.error('Transaction verification failed:', error);
      return {
        txid,
        verified: false,
        blockHeight: blockHeight || 0,
        blockHash: '',
        confirmations: 0,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get current SPV node status
   */
  async getStatus(): Promise<SPVNodeStatus> {
    const syncStatus = headerSynchronizer.getStatus();
    const latestHeader = await spvStorage.getLatestHeader();

    return {
      isInitialized: this.initialized,
      isRunning: this.running,
      peersConnected: this.peers.length,
      headersSynced: syncStatus.currentHeight,
      targetHeight: syncStatus.targetHeight,
      syncProgress: syncStatus.progress,
      lastBlockTime: latestHeader?.timestamp || 0,
      isSyncing: syncStatus.isSyncing,
    };
  }

  /**
   * Subscribe to status updates
   */
  onStatusChange(listener: (status: SPVNodeStatus) => void): () => void {
    this.statusListeners.push(listener);

    // Return unsubscribe function
    return () => {
      const index = this.statusListeners.indexOf(listener);
      if (index > -1) {
        this.statusListeners.splice(index, 1);
      }
    };
  }

  /**
   * Notify all status listeners
   */
  private async notifyStatusChange(): Promise<void> {
    const status = await this.getStatus();
    this.statusListeners.forEach(listener => listener(status));
  }

  /**
   * Get sync progress details
   */
  getSyncProgress(): HeaderSyncStatus {
    return headerSynchronizer.getStatus();
  }

  /**
   * Get list of connected peers
   */
  getPeers(): PeerAddress[] {
    return [...this.peers];
  }

  /**
   * Get blockchain statistics
   */
  async getBlockchainStats(): Promise<{
    headerCount: number;
    latestHeight: number;
    latestHash: string;
    latestTime: number;
  }> {
    const headerCount = await spvStorage.getHeaderCount();
    const latestHeader = await spvStorage.getLatestHeader();

    return {
      headerCount,
      latestHeight: latestHeader?.height || 0,
      latestHash: latestHeader?.hash || '',
      latestTime: latestHeader?.timestamp || 0,
    };
  }

  /**
   * Clear all SPV data (for reset/debugging)
   */
  async reset(): Promise<void> {
    if (this.running) {
      await this.stop();
    }

    try {
      console.log('Resetting SPV node...');
      await spvStorage.clearAll();
      this.initialized = false;
      this.peers = [];
      this.bloomFilter = null;
      console.log('SPV node reset successfully');
    } catch (error) {
      console.error('Failed to reset SPV node:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const spvService = new SPVService();

// Export types
export type { SPVNodeStatus, SPVTransactionResult };
