import { MetaMaskInpageProvider } from '@metamask/providers';

declare global {
  interface Window {
    ethereum?: MetaMaskInpageProvider;
  }
}

const SNAP_ID = 'npm:@doggyfi-official/kobosu';

export class SnapService {
  private static instance: SnapService;

  private constructor() {}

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
      await ethereum.request({
        method: 'wallet_requestSnaps',
        params: {
          [SNAP_ID]: {}
        }
      });
    } catch (error) {
      console.error('Failed to connect snap:', error);
      throw new Error('Failed to connect DoggyFi snap. Please make sure MetaMask is installed and try again.');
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
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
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
      return address as string;
    } catch (error) {
      console.error('Failed to get address:', error);
      throw new Error('Failed to get Dogecoin address');
    }
  }

  async getBalance(addressIndex: number = 0): Promise<string> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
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
      return balance as string;
    } catch (error) {
      console.error('Failed to get balance:', error);
      throw new Error('Failed to get Dogecoin balance');
    }
  }

  async getTransactions(addressIndex: number = 0): Promise<any[]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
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
      return transactions as any[];
    } catch (error) {
      console.error('Failed to get transactions:', error);
      throw new Error('Failed to get Dogecoin transactions');
    }
  }

  async sendTransaction(toAddress: string, amountInSatoshi: number, addressIndex: number = 0): Promise<string> {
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
            method: 'doge_makeTransaction',
            params: {
              addressIndex,
              toAddress,
              amountInSatoshi
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to send transaction:', error);
      throw new Error('Failed to send Dogecoin transaction');
    }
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