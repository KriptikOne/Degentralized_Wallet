import { MetaMaskInpageProvider } from '@metamask/providers';

declare global {
  interface Window {
    ethereum?: MetaMaskInpageProvider;
  }
}

const SNAP_ID = 'npm:@doggyfi-official/kobosu';

export class SnapService {
  private static instance: SnapService;
  private cache: {
    address?: { value: string; timestamp: number };
    balance?: { value: string; timestamp: number };
    transactions?: { value: any[]; timestamp: number };
  };
  // Cache TTL in milliseconds (2 minutes)
  private readonly CACHE_TTL = 2 * 60 * 1000;

  private constructor() {
    this.cache = {};
  }

  static getInstance(): SnapService {
    if (!SnapService.instance) {
      SnapService.instance = new SnapService();
    }
    return SnapService.instance;
  }

  // Connect and import wallet methods
  async connectSnap(): Promise<void> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    
    try {
      console.log("Requesting MetaMask account access...");
      
      // First request account access - this is essential before requesting snap installation
      const accounts = await ethereum.request({
        method: 'eth_requestAccounts'
      });
      
      if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
        throw new Error('MetaMask access denied - please approve the connection request');
      }
      
      console.log(`MetaMask connected with account: ${accounts[0]}`);
      
      // Then install the Dogecoin snap
      console.log("Installing Dogecoin snap...");
      await ethereum.request({
        method: 'wallet_requestSnaps',
        params: {
          [SNAP_ID]: {}
        }
      });
      
      console.log("Dogecoin snap connected successfully!");
    } catch (error) {
      console.error('Failed to connect snap:', error);
      
      // Provide user-friendly error messages based on common error types
      if (error instanceof Error) {
        if (error.message.includes("User rejected the request")) {
          throw new Error('Connection cancelled - please approve MetaMask access to continue');
        } else if (error.message.includes("snap not found")) {
          throw new Error('Dogecoin snap not found - please ensure you have the latest version of MetaMask');
        } else if (error.message.includes("Already processing")) {
          throw new Error('MetaMask is busy - please check your MetaMask extension and complete any pending requests');
        } else {
          throw new Error(`Failed to connect DoggyFi snap: ${error.message}`);
        }
      } else {
        throw new Error('Failed to connect DoggyFi snap. Please make sure MetaMask is installed and try again.');
      }
    }
  }

  async importWallet(seedPhrase: string): Promise<void> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_importWallet',
            params: { seedPhrase }
          }
        }
      });
    } catch (error) {
      console.error('Failed to import wallet:', error);
      throw new Error('Failed to import Dogecoin wallet. Please check your seed phrase and try again.');
    }
  }

  // Account and transaction methods
  async getAddress(addressIndex: number = 0): Promise<string> {
    // Check cache first
    if (this.cache.address) {
      const now = Date.now();
      if (now - this.cache.address.timestamp < this.CACHE_TTL) {
        console.log(`Using cached address: ${this.cache.address.value.substring(0, 8)}...`);
        return this.cache.address.value;
      }
    }
    
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    
    // Add retry logic for more reliable address retrieval
    let retries = 3;
    let lastError: Error | null = null;
    
    while (retries > 0) {
      try {
        console.log(`Requesting address (attempts remaining: ${retries})`);
        const address = await ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: SNAP_ID,
            request: {
              method: 'doge_getAddress',
              params: { addressIndex }
            }
          }
        });
        
        // Validate the address format
        if (typeof address === 'string' && address.startsWith('D')) {
          console.log(`Address retrieved successfully: ${address.substring(0, 8)}...`);
          
          // Update cache
          this.cache.address = {
            value: address,
            timestamp: Date.now()
          };
          
          return address;
        }
        
        console.warn(`Invalid address format received: ${address}`);
        throw new Error('Invalid address format received from wallet');
      } catch (error) {
        console.error(`Failed to get address (attempt ${4-retries})`, error);
        lastError = error instanceof Error ? error : new Error(String(error));
        retries--;
        
        // If this is the last attempt, don't delay before throwing
        if (retries > 0) {
          // Add a small delay between retries
          await new Promise(resolve => setTimeout(resolve, 1000)); 
        }
      }
    }
    
    // If we have a cached address and all retries failed, return cached value with warning
    if (this.cache.address) {
      console.warn('Using stale cached address after failed refresh');
      return this.cache.address.value;
    }
    
    // If we got here, all retries failed and we have no cache
    throw lastError || new Error('Failed to get Dogecoin address after multiple attempts');
  }

  async getBalance(addressIndex: number = 0): Promise<string> {
    // Check cache first
    if (this.cache.balance) {
      const now = Date.now();
      if (now - this.cache.balance.timestamp < this.CACHE_TTL) {
        console.log(`Using cached balance: ${this.cache.balance.value} DOGE`);
        return this.cache.balance.value;
      }
    }
    
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    
    // Add retry logic for more reliable balance retrieval
    let retries = 3;
    let lastError: Error | null = null;
    
    while (retries > 0) {
      try {
        console.log(`Requesting balance (attempts remaining: ${retries})`);
        const balance = await ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: SNAP_ID,
            request: {
              method: 'doge_getBalance',
              params: { addressIndex }
            }
          }
        });
        
        // Validate the balance format
        // Handle both string and numeric balance formats
        if (balance !== null && balance !== undefined) {
          // Convert to string if it's a number
          const balanceStr = typeof balance === 'string' ? balance : String(balance);
          const numBalance = parseFloat(balanceStr);
          
          if (!isNaN(numBalance)) {
            console.log(`Balance retrieved successfully: ${numBalance} DOGE`);
            
            // Update cache
            this.cache.balance = {
              value: balanceStr,
              timestamp: Date.now()
            };
            
            return balanceStr;
          }
        }
        
        console.warn(`Invalid balance format received: ${balance}`);
        throw new Error('Invalid balance format received from wallet');
      } catch (error) {
        console.error(`Failed to get balance (attempt ${4-retries})`, error);
        lastError = error instanceof Error ? error : new Error(String(error));
        retries--;
        
        // If this is the last attempt, don't delay before throwing
        if (retries > 0) {
          // Add a small delay between retries
          await new Promise(resolve => setTimeout(resolve, 1000)); 
        }
      }
    }
    
    // If we have a cached balance and all retries failed, return cached value with warning
    if (this.cache.balance) {
      console.warn('Using stale cached balance after failed refresh');
      return this.cache.balance.value;
    }
    
    // If we got here, all retries failed and we have no cache
    throw lastError || new Error('Failed to get Dogecoin balance after multiple attempts');
  }

  async getTransactions(addressIndex: number = 0): Promise<any[]> {
    // Check cache first
    if (this.cache.transactions) {
      const now = Date.now();
      if (now - this.cache.transactions.timestamp < this.CACHE_TTL) {
        console.log(`Using cached transactions: ${this.cache.transactions.value.length} items`);
        return this.cache.transactions.value;
      }
    }
    
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    
    // Add retry logic for more reliable transaction history retrieval
    let retries = 3;
    let lastError: Error | null = null;
    
    while (retries > 0) {
      try {
        console.log(`Requesting transactions (attempts remaining: ${retries})`);
        const transactions = await ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: SNAP_ID,
            request: {
              method: 'doge_getTransactions',
              params: { addressIndex }
            }
          }
        });
        
        // Validate the transactions format
        if (Array.isArray(transactions)) {
          console.log(`Transactions retrieved successfully: ${transactions.length} items`);
          
          // Update cache
          this.cache.transactions = {
            value: transactions as any[],
            timestamp: Date.now()
          };
          
          return transactions as any[];
        }
        
        console.warn(`Invalid transactions format received:`, transactions);
        throw new Error('Invalid transactions format received from wallet');
      } catch (error) {
        console.error(`Failed to get transactions (attempt ${4-retries})`, error);
        lastError = error instanceof Error ? error : new Error(String(error));
        retries--;
        
        // If this is the last attempt, don't delay before throwing
        if (retries > 0) {
          // Add a small delay between retries with exponential backoff
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, 3-retries))); 
        }
      }
    }
    
    // If we have cached transactions and all retries failed, return cached value with warning
    if (this.cache.transactions) {
      console.warn('Using stale cached transactions after failed refresh');
      return this.cache.transactions.value;
    }
    
    // If we got here, all retries failed and we have no cache
    throw lastError || new Error('Failed to get Dogecoin transactions after multiple attempts');
  }

  async sendTransaction(toAddress: string, amountInSatoshi: number, addressIndex: number = 0): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    
    // Add retry logic for more reliable transaction sending
    let retries = 3;
    let lastError: Error | null = null;
    
    while (retries > 0) {
      try {
        console.log(`Sending transaction (attempts remaining: ${retries})`);
        const txId = await ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: SNAP_ID,
            request: {
              method: 'doge_makeTransaction',
              params: {
                addressIndex,
                toAddress,
                amountInSatoshi
              }
            }
          }
        });
        
        // Validate the transaction ID format
        if (typeof txId === 'string' && txId.length > 0) {
          console.log(`Transaction sent successfully: ${txId.substring(0, 8)}...`);
          return txId as string;
        }
        
        console.warn(`Invalid transaction ID format received:`, txId);
        throw new Error('Invalid transaction ID format received from wallet');
      } catch (error) {
        console.error(`Failed to send transaction (attempt ${4-retries})`, error);
        lastError = error instanceof Error ? error : new Error(String(error));
        retries--;
        
        // If this is the last attempt, don't delay before throwing
        if (retries > 0) {
          // Add a small delay between retries with exponential backoff
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, 3-retries))); 
        }
      }
    }
    
    // If we got here, all retries failed
    throw lastError || new Error('Failed to send Dogecoin transaction after multiple attempts');
  }

  // DRC-20 methods
  async deployDRC20(params: {
    ticker: string;
    maxSupply: number;
    lim?: number;
    decimals?: number;
    addressIndex?: number;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_deployDrc20',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      // Cast the result to the expected type [string, string]
      return result as [string, string];
    } catch (error) {
      console.error('Failed to deploy DRC-20:', error);
      throw new Error('Failed to deploy DRC-20 token');
    }
  }

  async mintDRC20(params: {
    ticker: string;
    amount: string;
    addressIndex?: number;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_mintDrc20',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      // Cast the result to the expected type [string, string]
      return result as [string, string];
    } catch (error) {
      console.error('Failed to mint DRC-20:', error);
      throw new Error('Failed to mint DRC-20 token');
    }
  }

  async mintTransferDRC20(params: {
    ticker: string;
    amount: string;
    addressIndex?: number;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_mintTransferDrc20',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      // Cast the result to the expected type [string, string]
      return result as [string, string];
    } catch (error) {
      console.error('Failed to mint transfer DRC-20:', error);
      throw new Error('Failed to mint transfer DRC-20 token');
    }
  }

  async sendDRC20(params: {
    ticker: string;
    amount: string;
    toAddress: string;
    utxo: string;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_sendDrc20',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to send DRC-20:', error);
      throw new Error('Failed to send DRC-20 token');
    }
  }

  // Doginals methods
  async sendDoginal(params: {
    utxo: string;
    toAddress: string;
    outputIndex?: number;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_sendDoginal',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to send Doginal:', error);
      throw new Error('Failed to send Doginal');
    }
  }

  async inscribeDoginal(params: {
    data: string;
    addressIndex?: number;
  }): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_inscribeData',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      // Cast the result to the expected type [string, string]
      return result as [string, string];
    } catch (error) {
      console.error('Failed to inscribe Doginal:', error);
      throw new Error('Failed to inscribe Doginal');
    }
  }

  // Dunes methods
  async openDune(params: {
    tick: string;
    symbol: string;
    limit: string;
    divisibility: string;
    cap: string;
    heightStart: string;
    heightEnd: string;
    offsetStart: string;
    offsetEnd: string;
    premine: string;
    turbo: boolean;
    openMint: boolean;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_openDune',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to open Dune:', error);
      throw new Error('Failed to open Dune');
    }
  }

  async mintDune(params: {
    id: string;
    amount: string;
    receiver: string;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_mintDune',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to mint Dune:', error);
      throw new Error('Failed to mint Dune');
    }
  }

  // Add this method to fix the TypeScript error
  async getDuneBalancesForAccount(addressIndex: number = 0): Promise<any> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const balances = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_getDuneBalances',
            params: { addressIndex }
          }
        }
      });
      return balances;
    } catch (error) {
      console.error('Failed to get Dune balances:', error);
      throw new Error('Failed to get Dune balances');
    }
  }

  async sendDune(params: {
    dune: string;
    amount: number;
    toAddress: string;
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_sendDune',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to send Dune:', error);
      throw new Error('Failed to send Dune');
    }
  }

  async splitDune(params: {
    dune: string;
    addresses: string[];
    amounts: number[];
    addressIndex?: number;
  }): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const txId = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_splitDune',
            params: {
              ...params,
              addressIndex: params.addressIndex || 0
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to split Dune:', error);
      throw new Error('Failed to split Dune');
    }
  }
}

export const snapService = SnapService.getInstance();