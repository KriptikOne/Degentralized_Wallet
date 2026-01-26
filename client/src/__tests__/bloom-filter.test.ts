/**
 * Bloom Filter Tests
 * Tests for BIP37-compliant Bloom filter implementation
 */

import { BloomFilter } from '../lib/spv/bloom-filter';

describe('Bloom Filter', () => {
  describe('Initialization', () => {
    it('should create filter with specified size', () => {
      const filter = new BloomFilter(1000, 10);

      expect(filter).toBeDefined();
      expect(filter.nHashFuncs).toBe(10);
    });

    it('should create filter with optimal parameters', () => {
      const filter = BloomFilter.create(100, 0.01);

      expect(filter).toBeDefined();
      expect(filter.nHashFuncs).toBeGreaterThan(0);
    });
  });

  describe('Element Insertion', () => {
    it('should insert and check element', () => {
      const filter = new BloomFilter(1000, 10);
      const element = new Uint8Array([1, 2, 3, 4]);

      filter.insert(element);
      const contains = filter.contains(element);

      expect(contains).toBe(true);
    });

    it('should not contain element that was not inserted', () => {
      const filter = new BloomFilter(1000, 10);
      const element1 = new Uint8Array([1, 2, 3]);
      const element2 = new Uint8Array([4, 5, 6]);

      filter.insert(element1);
      const contains = filter.contains(element2);

      expect(contains).toBe(false);
    });
  });

  describe('Address Filtering', () => {
    it('should add and check Dogecoin address', () => {
      const filter = new BloomFilter(1000, 10);
      const address = 'DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L';

      filter.addAddress(address);
      const matches = filter.matchesAddress(address);

      expect(matches).toBe(true);
    });
  });

  describe('MurmurHash3', () => {
    it('should produce consistent hashes', () => {
      const data = new Uint8Array([1, 2, 3, 4]);
      const seed = 12345;

      const hash1 = BloomFilter.murmurHash3(data, seed);
      const hash2 = BloomFilter.murmurHash3(data, seed);

      expect(hash1).toBe(hash2);
    });
  });
});
