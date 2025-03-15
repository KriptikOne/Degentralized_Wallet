import { type Wallet } from "@shared/schema";

// Keys for local storage
const STORAGE_KEYS = {
  WALLETS: "doge_wallets",
  CURRENT_WALLET: "doge_current_wallet"
} as const;

export interface SecureWallet extends Wallet {
  encryptedKey: string;
  encryptedSeedPhrase?: string;
}

const MAX_WALLETS = 9;

export const secureStorage = {
  saveWallet(wallet: SecureWallet) {
    try {
      const wallets = this.getWallets();
      if (wallets.length >= MAX_WALLETS) {
        throw new Error(`Maximum limit of ${MAX_WALLETS} wallets reached`);
      }
      wallets.push(wallet);
      localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(wallets));
      if (!this.getCurrentWallet()) {
        this.setCurrentWallet(wallet.id);
      }
    } catch (error) {
      console.error("Error saving wallet to local storage:", error);
      throw new Error(error instanceof Error ? error.message : "Failed to save wallet securely");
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

  removeWallet(walletId: number) {
    try {
      const wallets = this.getWallets();
      const updatedWallets = wallets.filter(w => w.id !== walletId);
      localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(updatedWallets));

      // If we removed the current wallet, switch to another one if available
      if (this.getCurrentWallet() === walletId) {
        const newCurrentWallet = updatedWallets[0]?.id || null;
        if (newCurrentWallet) {
          this.setCurrentWallet(newCurrentWallet);
        } else {
          localStorage.removeItem(STORAGE_KEYS.CURRENT_WALLET);
        }
      }
    } catch (error) {
      console.error("Error removing wallet:", error);
      throw new Error("Failed to remove wallet");
    }
  },

  clearWallets() {
    localStorage.removeItem(STORAGE_KEYS.WALLETS);
    localStorage.removeItem(STORAGE_KEYS.CURRENT_WALLET);
  },
  
  saveWallets(wallets: SecureWallet[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(wallets));
    } catch (error) {
      console.error("Error saving wallets to local storage:", error);
      throw new Error("Failed to save wallets securely");
    }
  }
};