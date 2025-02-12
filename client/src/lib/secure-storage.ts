import { type Wallet } from "@shared/schema";

// Keys for local storage
const STORAGE_KEYS = {
  WALLETS: "doge_wallets",
  CURRENT_WALLET: "doge_current_wallet"
} as const;

interface SecureWallet extends Wallet {
  encryptedKey: string;
  encryptedSeedPhrase?: string;
}

export const secureStorage = {
  saveWallet(wallet: SecureWallet) {
    try {
      const wallets = this.getWallets();
      wallets.push(wallet);
      localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(wallets));
      if (!this.getCurrentWallet()) {
        this.setCurrentWallet(wallet.id);
      }
    } catch (error) {
      console.error("Error saving wallet to local storage:", error);
      throw new Error("Failed to save wallet securely");
    }
  },

  getWallets(): SecureWallet[] {
    try {
      const walletsJson = localStorage.getItem(STORAGE_KEYS.WALLETS);
      return walletsJson ? JSON.parse(walletsJson) : [];
    } catch {
      return [];
    }
  },

  getCurrentWallet(): number | null {
    try {
      const currentWallet = localStorage.getItem(STORAGE_KEYS.CURRENT_WALLET);
      return currentWallet ? parseInt(currentWallet) : null;
    } catch {
      return null;
    }
  },

  setCurrentWallet(walletId: number) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_WALLET, walletId.toString());
  },

  clearWallets() {
    localStorage.removeItem(STORAGE_KEYS.WALLETS);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_WALLET);
  }
};
