/**
 * SPV Storage Tests
 * Tests for IndexedDB-based block header and transaction storage
 */

import { SPVStorage } from '../lib/spv/spv-storage';

describe('SPV Storage', () => {
  let storage: SPVStorage;

  beforeEach(async () => {
    storage = new SPVStorage('test-spv-db');
    await storage.initialize();
  });

  afterEach(async () => {
    // Clean up test database
    if (storage) {
      await storage.clear();
    }
  });

  describe('Block Header Storage', () => {
    it('should store and retrieve block header', async () => {
      const header = {
        height: 100,
        hash: '0000000000000000000000000000000000000000000000000000000000000001',
        version: 1,
        previousBlockHash: '0000000000000000000000000000000000000000000000000000000000000000',
        merkleRoot: 'abc123',
        timestamp: Date.now(),
        bits: 0x1d00ffff,
        nonce: 123456,
      };

      await storage.saveBlockHeader(header);
      const retrieved = await storage.getBlockHeader(100);

      expect(retrieved).toBeDefined();
      expect(retrieved?.height).toBe(100);
      expect(retrieved?.hash).toBe(header.hash);
    });

    it('should get latest block height', async () => {
      await storage.saveBlockHeader({
        height: 100,
        hash: 'hash100',
        version: 1,
        previousBlockHash: 'hash99',
        merkleRoot: 'root100',
        timestamp: Date.now(),
        bits: 0x1d00ffff,
        nonce: 100,
      });

      await storage.saveBlockHeader({
        height: 200,
        hash: 'hash200',
        version: 1,
        previousBlockHash: 'hash199',
        merkleRoot: 'root200',
        timestamp: Date.now(),
        bits: 0x1d00ffff,
        nonce: 200,
      });

      const latestHeight = await storage.getLatestBlockHeight();
      expect(latestHeight).toBe(200);
    });
  });

  describe('Transaction Storage', () => {
    it('should store and retrieve transaction', async () => {
      const tx = {
        txid: 'txid123',
        blockHeight: 100,
        data: new Uint8Array([1, 2, 3, 4]),
        timestamp: Date.now(),
      };

      await storage.saveTransaction(tx);
      const retrieved = await storage.getTransaction('txid123');

      expect(retrieved).toBeDefined();
      expect(retrieved?.txid).toBe('txid123');
      expect(retrieved?.blockHeight).toBe(100);
    });
  });

  describe('Metadata Storage', () => {
    it('should store and retrieve metadata', async () => {
      await storage.saveMetadata('lastSyncHeight', 5000000);
      const retrieved = await storage.getMetadata('lastSyncHeight');

      expect(retrieved).toBe(5000000);
    });
  });
});
