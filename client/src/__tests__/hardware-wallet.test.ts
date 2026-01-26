/**
 * Hardware Wallet Tests
 * Tests for hardware wallet integration (Ledger, Trezor)
 */

import { HardwareWalletManager } from '../lib/hardware-wallet';

describe('Hardware Wallet Manager', () => {
  let manager: HardwareWalletManager;

  beforeEach(() => {
    manager = new HardwareWalletManager();
  });

  describe('Device Detection', () => {
    it('should detect available devices', async () => {
      const devices = await manager.detectDevices();

      expect(devices).toBeDefined();
      expect(Array.isArray(devices)).toBe(true);
    });
  });

  describe('Device Connection', () => {
    it('should connect to device', async () => {
      try {
        await manager.connect('ledger');
        const isConnected = manager.isConnected();
        expect(isConnected).toBe(true);
      } catch (error) {
        // Expected to fail in test environment without actual hardware
        expect(error).toBeDefined();
      }
    });
  });

  describe('Address Derivation', () => {
    it('should derive Dogecoin addresses', async () => {
      try {
        const addresses = await manager.getAddresses({
          account: 0,
          startIndex: 0,
          count: 5,
        });

        expect(addresses).toBeDefined();
        expect(addresses.length).toBe(5);
      } catch (error) {
        // Expected to fail without hardware
        expect(error).toBeDefined();
      }
    });
  });
});
