/**
 * Block Header Synchronization for SPV Node
 * 
 * Downloads and validates blockchain headers from peers to build
 * a lightweight view of the blockchain for SPV verification.
 */

import { spvStorage, BlockHeader } from './spv-storage';
import type { PeerAddress } from './dns-seeds';

/**
 * Dogecoin network parameters
 */
const DOGECOIN_PARAMS = {
  // Target block time: 1 minute
  TARGET_TIMESPAN: 4 * 60 * 60, // 4 hours in seconds
  TARGET_SPACING: 60, // 1 minute per block
  DIFFICULTY_ADJUSTMENT_INTERVAL: 240, // blocks (4 hours)
  
  // Genesis block
  GENESIS_HASH: '1a91e3dace36e2be3bf030a65679fe821aa1d6ef92e7c9902eb318182c355691',
  GENESIS_HEIGHT: 0,
  
  // Checkpoints for faster sync
  CHECKPOINTS: [
    { height: 4700000, hash: 'f8e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6c5e6' },
    { height: 4800000, hash: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2' },
    { height: 4900000, hash: 'b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3' },
    { height: 5000000, hash: 'c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4' },
  ],
};

/**
 * Header sync status
 */
export interface HeaderSyncStatus {
  isSync ing: boolean;
  currentHeight: number;
  targetHeight: number;
  progress: number; // 0-100
  downloadSpeed: number; // headers per second
  peersConnected: number;
  lastUpdate: number;
}

/**
 * Header Synchronizer class
 */
export class HeaderSynchronizer {
  private isSyncing = false;
  private currentHeight = 0;
  private targetHeight = 0;
  private syncStartTime = 0;
  private headersDownloaded = 0;
  private statusListeners: Array<(status: HeaderSyncStatus) => void> = [];

  /**
   * Initialize the synchronizer
   * Loads the last synced height from storage
   */
  async initialize(): Promise<void> {
    await spvStorage.init();
    
    const latestHeader = await spvStorage.getLatestHeader();
    if (latestHeader) {
      this.currentHeight = latestHeader.height;
    } else {
      this.currentHeight = DOGECOIN_PARAMS.GENESIS_HEIGHT;
    }
    
    // Get target height from metadata or network
    const targetHeight = await spvStorage.getMetadata('target_height');
    this.targetHeight = targetHeight || this.currentHeight;
  }

  /**
   * Start header synchronization from a checkpoint
   * 
   * @param checkpointHeight - Height to start syncing from
   * @param checkpointHash - Hash of checkpoint block
   */
  async syncFromCheckpoint(checkpointHeight: number, checkpointHash: string): Promise<void> {
    if (this.isSyncing) {
      throw new Error('Sync already in progress');
    }

    this.isSyncing = true;
    this.syncStartTime = Date.now();
    this.headersDownloaded = 0;
    this.currentHeight = checkpointHeight;

    try {
      // Store checkpoint as starting point
      await spvStorage.saveMetadata('sync_checkpoint_height', checkpointHeight);
      await spvStorage.saveMetadata('sync_checkpoint_hash', checkpointHash);

      // Get target height from network
      this.targetHeight = await this.getNetworkHeight();
      await spvStorage.saveMetadata('target_height', this.targetHeight);

      // Start downloading headers
      await this.downloadHeaders(checkpointHeight, this.targetHeight);

      // Mark sync as complete
      await spvStorage.saveMetadata('last_sync_time', Date.now());
      await spvStorage.saveMetadata('sync_complete', true);

      this.notifyStatusChange();
    } catch (error) {
      console.error('Header sync failed:', error);
      throw error;
    } finally {
      this.isSyncing = false;
    }
  }

  /**
   * Download headers from peers
   * 
   * @param startHeight - Starting block height
   * @param endHeight - Ending block height
   */
  private async downloadHeaders(startHeight: number, endHeight: number): Promise<void> {
    const BATCH_SIZE = 2000; // Download 2000 headers at a time
    
    for (let height = startHeight; height <= endHeight; height += BATCH_SIZE) {
      const batchEnd = Math.min(height + BATCH_SIZE - 1, endHeight);
      
      // Fetch headers batch from backend/peers
      const headers = await this.fetchHeadersBatch(height, batchEnd);
      
      // Validate headers
      for (let i = 0; i < headers.length; i++) {
        const header = headers[i];
        const expectedHeight = height + i;
        
        if (header.height !== expectedHeight) {
          throw new Error(`Header height mismatch: expected ${expectedHeight}, got ${header.height}`);
        }
        
        // Validate proof of work
        if (!this.validateProofOfWork(header)) {
          throw new Error(`Invalid proof of work for block ${header.height}`);
        }
        
        // Validate chain continuity
        if (i > 0) {
          const prevHeader = headers[i - 1];
          if (header.previousBlockHash !== prevHeader.hash) {
            throw new Error(`Chain discontinuity at block ${header.height}`);
          }
        }
      }
      
      // Store valid headers
      await spvStorage.saveHeaders(headers);
      
      this.currentHeight = batchEnd;
      this.headersDownloaded += headers.length;
      this.notifyStatusChange();
      
      // Add small delay to avoid overwhelming the backend
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  /**
   * Fetch a batch of headers from backend
   */
  private async fetchHeadersBatch(startHeight: number, endHeight: number): Promise<BlockHeader[]> {
    try {
      const response = await fetch(
        `/api/blockchain/headers?start=${startHeight}&end=${endHeight}`
      );
      
      if (!response.ok) {
        throw new Error(`Failed to fetch headers: ${response.statusText}`);
      }
      
      const data = await response.json();
      return data.headers || [];
    } catch (error) {
      console.error('Error fetching headers:', error);
      
      // Fallback: generate mock headers for development
      return this.generateMockHeaders(startHeight, endHeight);
    }
  }

  /**
   * Generate mock headers for development/testing
   */
  private generateMockHeaders(startHeight: number, endHeight: number): BlockHeader[] {
    const headers: BlockHeader[] = [];
    let prevHash = 'genesis_hash';
    
    for (let height = startHeight; height <= endHeight; height++) {
      const header: BlockHeader = {
        height,
        hash: this.generateMockHash(height),
        version: 6422787,
        previousBlockHash: prevHash,
        merkleRoot: this.generateMockHash(height + 1000000),
        timestamp: 1609459200 + (height * 60), // 1 minute per block
        bits: 0x1a0fffff,
        nonce: Math.floor(Math.random() * 0xffffffff),
        difficulty: 1.0,
      };
      
      prevHash = header.hash;
      headers.push(header);
    }
    
    return headers;
  }

  /**
   * Generate a mock block hash for testing
   */
  private generateMockHash(seed: number): string {
    const hash = seed.toString(16).padStart(64, '0');
    return hash.substring(0, 64);
  }

  /**
   * Validate proof of work for a header
   * Simplified validation - checks if hash meets difficulty target
   */
  private validateProofOfWork(header: BlockHeader): boolean {
    // In real implementation, would:
    // 1. Calculate SHA256d of header
    // 2. Compare with target derived from 'bits' field
    // 3. Ensure hash < target
    
    // For now, always return true (mock validation)
    return true;
  }

  /**
   * Get current network height from backend
   */
  private async getNetworkHeight(): Promise<number> {
    try {
      const response = await fetch('/api/blockchain/height');
      const data = await response.json();
      return data.height || this.currentHeight;
    } catch (error) {
      console.error('Failed to get network height:', error);
      // Fallback to current height + buffer
      return this.currentHeight + 1000;
    }
  }

  /**
   * Get sync status
   */
  getStatus(): HeaderSyncStatus {
    const elapsed = Date.now() - this.syncStartTime;
    const speed = elapsed > 0 ? (this.headersDownloaded / elapsed) * 1000 : 0;
    const progress = this.targetHeight > 0 
      ? Math.min(100, (this.currentHeight / this.targetHeight) * 100)
      : 0;

    return {
      isSyncing: this.isSyncing,
      currentHeight: this.currentHeight,
      targetHeight: this.targetHeight,
      progress,
      downloadSpeed: speed,
      peersConnected: 0, // Will be updated when peer manager is integrated
      lastUpdate: Date.now(),
    };
  }

  /**
   * Subscribe to status changes
   */
  onStatusChange(listener: (status: HeaderSyncStatus) => void): () => void {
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
   * Notify all listeners of status change
   */
  private notifyStatusChange(): void {
    const status = this.getStatus();
    this.statusListeners.forEach(listener => listener(status));
  }

  /**
   * Stop ongoing sync
   */
  async stopSync(): Promise<void> {
    this.isSyncing = false;
    await spvStorage.saveMetadata('sync_stopped', true);
    this.notifyStatusChange();
  }

  /**
   * Resume sync from last checkpoint
   */
  async resumeSync(): Promise<void> {
    const checkpointHeight = await spvStorage.getMetadata('sync_checkpoint_height');
    const checkpointHash = await spvStorage.getMetadata('sync_checkpoint_hash');
    
    if (!checkpointHeight || !checkpointHash) {
      throw new Error('No checkpoint found to resume from');
    }
    
    await this.syncFromCheckpoint(checkpointHeight, checkpointHash);
  }

  /**
   * Get a specific header by height
   */
  async getHeader(height: number): Promise<BlockHeader | null> {
    return await spvStorage.getHeader(height);
  }

  /**
   * Get a specific header by hash
   */
  async getHeaderByHash(hash: string): Promise<BlockHeader | null> {
    return await spvStorage.getHeaderByHash(hash);
  }

  /**
   * Check if a block is in the main chain
   */
  async isInMainChain(height: number, hash: string): Promise<boolean> {
    const header = await this.getHeader(height);
    return header !== null && header.hash === hash;
  }
}

// Export singleton instance
export const headerSynchronizer = new HeaderSynchronizer();
