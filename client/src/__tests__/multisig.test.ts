/**
 * Multi-Signature Wallet Tests
 * Tests for multi-sig wallet creation and signing
 */

import { MultiSigManager } from '../lib/multisig';

describe('Multi-Signature Wallet', () => {
  let manager: MultiSigManager;

  beforeEach(() => {
    manager = new MultiSigManager();
  });

  describe('Wallet Creation', () => {
    it('should create 2-of-3 multi-sig wallet', async () => {
      const pubKeys = [
        '03' + 'a'.repeat(64),
        '03' + 'b'.repeat(64),
        '03' + 'c'.repeat(64),
      ];

      const wallet = await manager.createWallet({
        requiredSignatures: 2,
        totalParticipants: 3,
        publicKeys: pubKeys,
        label: 'Test 2-of-3 Wallet',
      });

      expect(wallet).toBeDefined();
      expect(wallet.requiredSignatures).toBe(2);
      expect(wallet.publicKeys.length).toBe(3);
      expect(wallet.address).toBeDefined();
    });

    it('should validate M-of-N parameters', async () => {
      const pubKeys = ['03' + 'a'.repeat(64)];

      await expect(
        manager.createWallet({
          requiredSignatures: 2,
          totalParticipants: 1,
          publicKeys: pubKeys,
        })
      ).rejects.toThrow();
    });
  });

  describe('Transaction Creation', () => {
    it('should create multi-sig transaction', async () => {
      const pubKeys = [
        '03' + 'a'.repeat(64),
        '03' + 'b'.repeat(64),
      ];

      const wallet = await manager.createWallet({
        requiredSignatures: 2,
        totalParticipants: 2,
        publicKeys: pubKeys,
      });

      const tx = await manager.createTransaction(wallet.id, {
        outputs: [
          {
            address: 'DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L',
            amount: 100000000,
          },
        ],
        utxos: [],
      });

      expect(tx).toBeDefined();
      expect(tx.walletId).toBe(wallet.id);
      expect(tx.requiredSignatures).toBe(2);
    });
  });

  describe('Signature Collection', () => {
    it('should collect signatures', async () => {
      const pubKeys = [
        '03' + 'a'.repeat(64),
        '03' + 'b'.repeat(64),
      ];

      const wallet = await manager.createWallet({
        requiredSignatures: 2,
        totalParticipants: 2,
        publicKeys: pubKeys,
      });

      const tx = await manager.createTransaction(wallet.id, {
        outputs: [
          {
            address: 'DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L',
            amount: 100000000,
          },
        ],
        utxos: [],
      });

      expect(tx.signatures.length).toBe(0);
      expect(tx.status).toBe('pending');
    });
  });
});
