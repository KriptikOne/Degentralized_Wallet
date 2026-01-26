/**
 * Bloom Filter Implementation for SPV Transaction Filtering
 * 
 * Bloom filters allow SPV nodes to request only transactions relevant to their wallets
 * from peers, improving privacy and reducing bandwidth.
 * 
 * Based on BIP37: https://github.com/bitcoin/bips/blob/master/bip-0037.mediawiki
 */

/**
 * MurmurHash3 implementation for Bloom filter hashing
 * Used to hash elements into the Bloom filter
 */
function murmurHash3(data: Uint8Array, seed: number): number {
  let h = seed;
  const c1 = 0xcc9e2d51;
  const c2 = 0x1b873593;

  const len = data.length;
  const blocks = Math.floor(len / 4);

  // Process 4-byte blocks
  for (let i = 0; i < blocks; i++) {
    let k = 
      (data[i * 4] & 0xff) |
      ((data[i * 4 + 1] & 0xff) << 8) |
      ((data[i * 4 + 2] & 0xff) << 16) |
      ((data[i * 4 + 3] & 0xff) << 24);

    k = Math.imul(k, c1);
    k = (k << 15) | (k >>> 17);
    k = Math.imul(k, c2);

    h ^= k;
    h = (h << 13) | (h >>> 19);
    h = Math.imul(h, 5) + 0xe6546b64;
  }

  // Process remaining bytes
  let k = 0;
  const remainder = len % 4;
  const offset = blocks * 4;

  if (remainder >= 3) k ^= (data[offset + 2] & 0xff) << 16;
  if (remainder >= 2) k ^= (data[offset + 1] & 0xff) << 8;
  if (remainder >= 1) {
    k ^= data[offset] & 0xff;
    k = Math.imul(k, c1);
    k = (k << 15) | (k >>> 17);
    k = Math.imul(k, c2);
    h ^= k;
  }

  // Finalization
  h ^= len;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;

  return h >>> 0; // Convert to unsigned 32-bit integer
}

/**
 * Bloom Filter class for SPV filtering
 */
export class BloomFilter {
  private filter: Uint8Array;
  private hashFuncs: number;
  private tweak: number;
  private elements: Set<string>;

  /**
   * Create a new Bloom filter
   * 
   * @param size - Size of the filter in bytes
   * @param hashFuncs - Number of hash functions to use
   * @param tweak - Random value for hash function variation
   */
  constructor(size: number, hashFuncs: number, tweak: number) {
    this.filter = new Uint8Array(size);
    this.hashFuncs = hashFuncs;
    this.tweak = tweak;
    this.elements = new Set();
  }

  /**
   * Calculate optimal filter size for given number of elements and false positive rate
   * 
   * @param numElements - Expected number of elements
   * @param falsePositiveRate - Desired false positive rate (0.0 to 1.0)
   * @returns Optimal filter size in bytes
   */
  static calculateOptimalSize(numElements: number, falsePositiveRate: number): number {
    // Formula: m = -n * ln(p) / (ln(2)^2)
    // where m = bits, n = elements, p = false positive rate
    const bits = Math.ceil(
      (-numElements * Math.log(falsePositiveRate)) / (Math.LN2 * Math.LN2)
    );
    return Math.max(1, Math.ceil(bits / 8));
  }

  /**
   * Calculate optimal number of hash functions
   * 
   * @param filterSize - Size of filter in bytes
   * @param numElements - Expected number of elements
   * @returns Optimal number of hash functions
   */
  static calculateOptimalHashFuncs(filterSize: number, numElements: number): number {
    // Formula: k = (m/n) * ln(2)
    // where k = hash funcs, m = bits, n = elements
    const bits = filterSize * 8;
    const hashFuncs = Math.round((bits / numElements) * Math.LN2);
    return Math.max(1, Math.min(hashFuncs, 50)); // Cap at 50
  }

  /**
   * Create an optimized Bloom filter
   * 
   * @param numElements - Expected number of elements
   * @param falsePositiveRate - Desired false positive rate
   * @returns New Bloom filter instance
   */
  static createOptimal(numElements: number, falsePositiveRate: number = 0.0001): BloomFilter {
    const size = BloomFilter.calculateOptimalSize(numElements, falsePositiveRate);
    const hashFuncs = BloomFilter.calculateOptimalHashFuncs(size, numElements);
    const tweak = Math.floor(Math.random() * 0xffffffff);
    return new BloomFilter(size, hashFuncs, tweak);
  }

  /**
   * Add an element to the Bloom filter
   * 
   * @param element - Element to add (hex string or Uint8Array)
   */
  add(element: string | Uint8Array): void {
    const data = typeof element === 'string' ? this.hexToBytes(element) : element;
    const elementHex = this.bytesToHex(data);
    
    if (this.elements.has(elementHex)) {
      return; // Already added
    }

    this.elements.add(elementHex);

    for (let i = 0; i < this.hashFuncs; i++) {
      const hash = murmurHash3(data, i * 0xfba4c795 + this.tweak);
      const bit = hash % (this.filter.length * 8);
      const byteIndex = Math.floor(bit / 8);
      const bitIndex = bit % 8;
      this.filter[byteIndex] |= 1 << bitIndex;
    }
  }

  /**
   * Check if an element might be in the filter
   * 
   * @param element - Element to check
   * @returns true if element might be in filter (may have false positives)
   */
  contains(element: string | Uint8Array): boolean {
    const data = typeof element === 'string' ? this.hexToBytes(element) : element;

    for (let i = 0; i < this.hashFuncs; i++) {
      const hash = murmurHash3(data, i * 0xfba4c795 + this.tweak);
      const bit = hash % (this.filter.length * 8);
      const byteIndex = Math.floor(bit / 8);
      const bitIndex = bit % 8;
      
      if ((this.filter[byteIndex] & (1 << bitIndex)) === 0) {
        return false;
      }
    }

    return true;
  }

  /**
   * Add a Dogecoin address to the filter
   * 
   * @param address - Dogecoin address (Base58)
   */
  addAddress(address: string): void {
    // In real implementation, would decode Base58 and add pubkey hash
    // For now, add the address string itself
    const encoder = new TextEncoder();
    const data = encoder.encode(address);
    this.add(data);
  }

  /**
   * Add a transaction output to track
   * 
   * @param txid - Transaction ID
   * @param vout - Output index
   */
  addOutpoint(txid: string, vout: number): void {
    // Combine txid and vout
    const outpoint = `${txid}:${vout}`;
    const encoder = new TextEncoder();
    const data = encoder.encode(outpoint);
    this.add(data);
  }

  /**
   * Get the raw filter data
   */
  getFilterData(): Uint8Array {
    return this.filter;
  }

  /**
   * Get filter parameters
   */
  getParameters(): { size: number; hashFuncs: number; tweak: number } {
    return {
      size: this.filter.length,
      hashFuncs: this.hashFuncs,
      tweak: this.tweak,
    };
  }

  /**
   * Get list of elements added to the filter
   */
  getElements(): string[] {
    return Array.from(this.elements);
  }

  /**
   * Clear the filter
   */
  clear(): void {
    this.filter.fill(0);
    this.elements.clear();
  }

  /**
   * Serialize filter to JSON
   */
  toJSON(): any {
    return {
      filter: this.bytesToHex(this.filter),
      hashFuncs: this.hashFuncs,
      tweak: this.tweak,
      elements: Array.from(this.elements),
    };
  }

  /**
   * Deserialize filter from JSON
   */
  static fromJSON(json: any): BloomFilter {
    const filter = new BloomFilter(
      json.filter.length / 2,
      json.hashFuncs,
      json.tweak
    );
    filter.filter = filter.hexToBytes(json.filter);
    filter.elements = new Set(json.elements);
    return filter;
  }

  // Helper methods
  private hexToBytes(hex: string): Uint8Array {
    hex = hex.replace(/^0x/, '');
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < hex.length; i += 2) {
      bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    }
    return bytes;
  }

  private bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
}

/**
 * Create a Bloom filter for a list of addresses
 * 
 * @param addresses - Array of Dogecoin addresses
 * @param falsePositiveRate - Desired false positive rate
 * @returns Configured Bloom filter
 */
export function createAddressFilter(
  addresses: string[],
  falsePositiveRate: number = 0.0001
): BloomFilter {
  const filter = BloomFilter.createOptimal(addresses.length, falsePositiveRate);
  
  for (const address of addresses) {
    filter.addAddress(address);
  }
  
  return filter;
}

/**
 * Create a Bloom filter for tracking specific UTXOs
 * 
 * @param outpoints - Array of { txid, vout } objects
 * @param falsePositiveRate - Desired false positive rate
 * @returns Configured Bloom filter
 */
export function createOutpointFilter(
  outpoints: Array<{ txid: string; vout: number }>,
  falsePositiveRate: number = 0.0001
): BloomFilter {
  const filter = BloomFilter.createOptimal(outpoints.length, falsePositiveRate);
  
  for (const outpoint of outpoints) {
    filter.addOutpoint(outpoint.txid, outpoint.vout);
  }
  
  return filter;
}
