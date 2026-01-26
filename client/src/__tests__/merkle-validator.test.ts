/**
 * Merkle Validator Tests
 * Tests for Merkle proof generation and verification
 */

import { MerkleValidator } from '../lib/spv/merkle-validator';

describe('Merkle Validator', () => {
  let validator: MerkleValidator;

  beforeEach(() => {
    validator = new MerkleValidator();
  });

  describe('SHA-256d Hashing', () => {
    it('should compute SHA-256d correctly', async () => {
      const input = new Uint8Array([1, 2, 3, 4]);
      const hash = await validator.sha256d(input);

      expect(hash).toBeDefined();
      expect(hash).toBeInstanceOf(Uint8Array);
      expect(hash.length).toBe(32);
    });

    it('should produce consistent hashes', async () => {
      const input = new Uint8Array([5, 6, 7, 8]);
      const hash1 = await validator.sha256d(input);
      const hash2 = await validator.sha256d(input);

      expect(hash1).toEqual(hash2);
    });
  });

  describe('Merkle Root Calculation', () => {
    it('should calculate Merkle root for single transaction', async () => {
      const txid = 'a'.repeat(64);
      const root = await validator.calculateMerkleRoot([txid]);

      expect(root).toBeDefined();
      expect(root.length).toBe(64);
    });

    it('should calculate Merkle root for multiple transactions', async () => {
      const txids = [
        'a'.repeat(64),
        'b'.repeat(64),
        'c'.repeat(64),
        'd'.repeat(64),
      ];

      const root = await validator.calculateMerkleRoot(txids);

      expect(root).toBeDefined();
      expect(root.length).toBe(64);
    });
  });

  describe('Merkle Proof Verification', () => {
    it('should verify valid Merkle proof', async () => {
      const txids = [
        'a'.repeat(64),
        'b'.repeat(64),
        'c'.repeat(64),
        'd'.repeat(64),
      ];

      const targetTxid = txids[1];
      const merkleRoot = await validator.calculateMerkleRoot(txids);
      const proof = await validator.generateMerkleProof(txids, targetTxid);

      expect(proof).not.toBeNull();
      if (proof) {
        const isValid = await validator.verifyMerkleProof(
          targetTxid,
          merkleRoot,
          proof.hashes,
          proof.flags
        );

        expect(isValid).toBe(true);
      }
    });
  });
});
