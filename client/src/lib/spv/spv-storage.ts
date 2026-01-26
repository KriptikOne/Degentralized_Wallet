/**
 * SPV Storage Manager using IndexedDB
 * 
 * Stores blockchain headers, filters, and transaction data for the SPV node.
 * Provides efficient storage and retrieval for offline-capable wallet functionality.
 */

const DB_NAME = 'DogecoinSPVDatabase';
const DB_VERSION = 1;

// Object store names
const HEADERS_STORE = 'headers';
const TRANSACTIONS_STORE = 'transactions';
const FILTERS_STORE = 'filters';
const METADATA_STORE = 'metadata';

/**
 * Block header interface matching Dogecoin block header structure
 */
export interface BlockHeader {
  height: number;
  hash: string;
  version: number;
  previousBlockHash: string;
  merkleRoot: string;
  timestamp: number;
  bits: number;
  nonce: number;
  difficulty?: number;
}

/**
 * Transaction data stored for SPV verification
 */
export interface SPVTransaction {
  txid: string;
  blockHeight: number;
  blockHash: string;
  merkleProof?: string[];
  rawTx?: string;
  timestamp: number;
}

/**
 * Bloom filter data for transaction filtering
 */
export interface BloomFilterData {
  id: string;
  filter: Uint8Array;
  addresses: string[];
  createdAt: number;
}

/**
 * SPV metadata (sync status, etc.)
 */
export interface SPVMetadata {
  key: string;
  value: any;
  updatedAt: number;
}

class SPVStorage {
  private db: IDBDatabase | null = null;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize IndexedDB connection
   */
  async init(): Promise<void> {
    if (this.db) {
      return;
    }

    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => {
        reject(new Error('Failed to open IndexedDB'));
      };

      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create headers store with index on height
        if (!db.objectStoreNames.contains(HEADERS_STORE)) {
          const headersStore = db.createObjectStore(HEADERS_STORE, { keyPath: 'height' });
          headersStore.createIndex('hash', 'hash', { unique: true });
          headersStore.createIndex('timestamp', 'timestamp', { unique: false });
        }

        // Create transactions store
        if (!db.objectStoreNames.contains(TRANSACTIONS_STORE)) {
          const txStore = db.createObjectStore(TRANSACTIONS_STORE, { keyPath: 'txid' });
          txStore.createIndex('blockHeight', 'blockHeight', { unique: false });
          txStore.createIndex('blockHash', 'blockHash', { unique: false });
        }

        // Create filters store
        if (!db.objectStoreNames.contains(FILTERS_STORE)) {
          db.createObjectStore(FILTERS_STORE, { keyPath: 'id' });
        }

        // Create metadata store
        if (!db.objectStoreNames.contains(METADATA_STORE)) {
          db.createObjectStore(METADATA_STORE, { keyPath: 'key' });
        }
      };
    });

    return this.initPromise;
  }

  /**
   * Store a block header
   */
  async saveHeader(header: BlockHeader): Promise<void> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([HEADERS_STORE], 'readwrite');
      const store = transaction.objectStore(HEADERS_STORE);
      const request = store.put(header);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to save header'));
    });
  }

  /**
   * Store multiple block headers in batch
   */
  async saveHeaders(headers: BlockHeader[]): Promise<void> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([HEADERS_STORE], 'readwrite');
      const store = transaction.objectStore(HEADERS_STORE);

      let completed = 0;
      let failed = false;

      headers.forEach(header => {
        const request = store.put(header);
        request.onsuccess = () => {
          completed++;
          if (completed === headers.length && !failed) {
            resolve();
          }
        };
        request.onerror = () => {
          if (!failed) {
            failed = true;
            reject(new Error('Failed to save headers'));
          }
        };
      });

      if (headers.length === 0) {
        resolve();
      }
    });
  }

  /**
   * Get a block header by height
   */
  async getHeader(height: number): Promise<BlockHeader | null> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([HEADERS_STORE], 'readonly');
      const store = transaction.objectStore(HEADERS_STORE);
      const request = store.get(height);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error('Failed to get header'));
    });
  }

  /**
   * Get a block header by hash
   */
  async getHeaderByHash(hash: string): Promise<BlockHeader | null> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([HEADERS_STORE], 'readonly');
      const store = transaction.objectStore(HEADERS_STORE);
      const index = store.index('hash');
      const request = index.get(hash);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error('Failed to get header by hash'));
    });
  }

  /**
   * Get the latest block header stored
   */
  async getLatestHeader(): Promise<BlockHeader | null> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([HEADERS_STORE], 'readonly');
      const store = transaction.objectStore(HEADERS_STORE);
      const request = store.openCursor(null, 'prev');

      request.onsuccess = () => {
        const cursor = request.result;
        resolve(cursor ? cursor.value : null);
      };
      request.onerror = () => reject(new Error('Failed to get latest header'));
    });
  }

  /**
   * Get a range of headers
   */
  async getHeaderRange(startHeight: number, endHeight: number): Promise<BlockHeader[]> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([HEADERS_STORE], 'readonly');
      const store = transaction.objectStore(HEADERS_STORE);
      const range = IDBKeyRange.bound(startHeight, endHeight);
      const request = store.getAll(range);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Failed to get header range'));
    });
  }

  /**
   * Save SPV transaction data
   */
  async saveTransaction(tx: SPVTransaction): Promise<void> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TRANSACTIONS_STORE], 'readwrite');
      const store = transaction.objectStore(TRANSACTIONS_STORE);
      const request = store.put(tx);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to save transaction'));
    });
  }

  /**
   * Get transaction data
   */
  async getTransaction(txid: string): Promise<SPVTransaction | null> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([TRANSACTIONS_STORE], 'readonly');
      const store = transaction.objectStore(TRANSACTIONS_STORE);
      const request = store.get(txid);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error('Failed to get transaction'));
    });
  }

  /**
   * Save Bloom filter
   */
  async saveBloomFilter(filter: BloomFilterData): Promise<void> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([FILTERS_STORE], 'readwrite');
      const store = transaction.objectStore(FILTERS_STORE);
      const request = store.put(filter);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to save bloom filter'));
    });
  }

  /**
   * Get Bloom filter
   */
  async getBloomFilter(id: string): Promise<BloomFilterData | null> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([FILTERS_STORE], 'readonly');
      const store = transaction.objectStore(FILTERS_STORE);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(new Error('Failed to get bloom filter'));
    });
  }

  /**
   * Save metadata
   */
  async saveMetadata(key: string, value: any): Promise<void> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([METADATA_STORE], 'readwrite');
      const store = transaction.objectStore(METADATA_STORE);
      const metadata: SPVMetadata = {
        key,
        value,
        updatedAt: Date.now(),
      };
      const request = store.put(metadata);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(new Error('Failed to save metadata'));
    });
  }

  /**
   * Get metadata
   */
  async getMetadata(key: string): Promise<any | null> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([METADATA_STORE], 'readonly');
      const store = transaction.objectStore(METADATA_STORE);
      const request = store.get(key);

      request.onsuccess = () => {
        const result = request.result;
        resolve(result ? result.value : null);
      };
      request.onerror = () => reject(new Error('Failed to get metadata'));
    });
  }

  /**
   * Get total number of headers stored
   */
  async getHeaderCount(): Promise<number> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([HEADERS_STORE], 'readonly');
      const store = transaction.objectStore(HEADERS_STORE);
      const request = store.count();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new Error('Failed to count headers'));
    });
  }

  /**
   * Clear all stored data (for reset/debugging)
   */
  async clearAll(): Promise<void> {
    await this.init();
    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(
        [HEADERS_STORE, TRANSACTIONS_STORE, FILTERS_STORE, METADATA_STORE],
        'readwrite'
      );

      const stores = [
        transaction.objectStore(HEADERS_STORE),
        transaction.objectStore(TRANSACTIONS_STORE),
        transaction.objectStore(FILTERS_STORE),
        transaction.objectStore(METADATA_STORE),
      ];

      let completed = 0;
      stores.forEach(store => {
        const request = store.clear();
        request.onsuccess = () => {
          completed++;
          if (completed === stores.length) {
            resolve();
          }
        };
        request.onerror = () => reject(new Error('Failed to clear database'));
      });
    });
  }

  /**
   * Close the database connection
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.initPromise = null;
    }
  }
}

// Export singleton instance
export const spvStorage = new SPVStorage();
