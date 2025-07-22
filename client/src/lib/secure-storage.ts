import { type Wallet } from "@shared/schema";

// Keys for local storage
const STORAGE_KEYS = {
  WALLETS: "doge_wallets",
  CURRENT_WALLET: "doge_current_wallet"
} as const;

// Define a more comprehensive wallet interface for our application
export interface SecureWallet {
  // Core Wallet properties
  id: number;
  address: string;
  balance: string | number;  // Allow both string and number for flexibility
  name: string;
  
  // We don't expose these directly from schema.ts's privateKey
  privateKey?: string;
  encryptedKey: string;
  encryptedSeedPhrase?: string;
  
  // Additional metadata properties
  type?: string;
  network?: string;
  source?: string;
  created?: string;
  lastSeen?: string;
  seedPhrase?: string;
}

const MAX_WALLETS = 9;

export const secureStorage = {
  saveWallet(wallet: SecureWallet) {
    try {
      const wallets = this.getWallets();
      
      // Check if this wallet address already exists
      const existingWalletIndex = wallets.findIndex(w => 
        w.address && wallet.address && 
        w.address.toLowerCase() === wallet.address.toLowerCase()
      );
      
      if (existingWalletIndex >= 0) {
        // Update existing wallet instead of adding a duplicate
        console.log(`Updating existing wallet with address ${wallet.address}`);
        wallets[existingWalletIndex] = {
          ...wallets[existingWalletIndex],
          ...wallet,
          // Preserve the original ID to maintain references
          id: wallets[existingWalletIndex].id
        };
      } else {
        // Add as new wallet
        if (wallets.length >= MAX_WALLETS) {
          throw new Error(`Maximum limit of ${MAX_WALLETS} wallets reached`);
        }
        wallets.push(wallet);
      }
      
      localStorage.setItem(STORAGE_KEYS.WALLETS, JSON.stringify(wallets));
      
      if (!this.getCurrentWallet()) {
        // If no current wallet is set, set this one as current
        this.setCurrentWallet(existingWalletIndex >= 0 ? 
          wallets[existingWalletIndex].id : wallet.id);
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
  
  // Find wallet by address (case insensitive)
  getWalletByAddress(address: string): SecureWallet | undefined {
    if (!address) return undefined;
    const wallets = this.getWallets();
    return wallets.find(wallet => 
      wallet.address && 
      wallet.address.toLowerCase() === address.toLowerCase()
    );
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
  },
  
  /**
   * Save or update a cached wallet from MetaMask connection
   * This creates a basic wallet entry from a MetaMask address that will appear
   * in the saved wallets section of the dropdown menu
   */
  saveCachedMetaMaskWallet(address: string, balance?: string) {
    try {
      if (!address || !address.startsWith('D')) {
        console.log('Invalid Dogecoin address format, cannot save cached wallet');
        return false;
      }
      
      const wallets = this.getWallets();
      const existingWallet = this.getWalletByAddress(address);
      const shortAddr = address.substring(0, 8) + '...';
      
      if (existingWallet) {
        // Update existing wallet
        console.log(`Updating cached wallet ${shortAddr} with new balance: ${balance || 'unknown'}`);
        
        // Create updated wallet object, preserving existing data
        const updatedWallet: SecureWallet = {
          ...existingWallet,
          // Only update balance if provided
          balance: balance !== undefined ? balance : existingWallet.balance,
          // Update lastSeen timestamp
          lastSeen: new Date().toISOString()
        };
        
        // Find and update in the wallets array
        const walletIndex = wallets.findIndex(w => w.id === existingWallet.id);
        if (walletIndex >= 0) {
          wallets[walletIndex] = updatedWallet;
          this.saveWallets(wallets);
          return true;
        }
      } else {
        // Create new wallet for this address
        console.log(`Creating new cached wallet for address ${shortAddr}`);
        
        // Generate a unique ID for the new wallet
        const maxId = wallets.length > 0 
          ? Math.max(...wallets.map(w => w.id))
          : 0;
          
        const newWallet: SecureWallet = {
          id: maxId + 1,
          name: `MetaMask Wallet`, // Default name
          address: address,
          balance: balance || '0', 
          network: 'mainnet',
          type: 'metamask_cached',
          created: new Date().toISOString(),
          lastSeen: new Date().toISOString(),
          encryptedKey: 'metamask_managed', // Flag to indicate MetaMask manages the keys
          source: 'metamask_connection',
          privateKey: 'managed_by_metamask', // Required by Wallet type but not used for MetaMask wallets
          seedPhrase: '' // Not used for MetaMask wallets but needed for type compatibility
        };
        
        // Add to wallets array if we have room
        if (wallets.length < MAX_WALLETS) {
          wallets.push(newWallet);
          this.saveWallets(wallets);
          return true;
        } else {
          console.error(`Cannot save cached wallet - already at maximum of ${MAX_WALLETS} wallets`);
          return false;
        }
      }
      
      return false;
    } catch (error) {
      console.error('Error saving cached MetaMask wallet:', error);
      return false;
    }
  }
};