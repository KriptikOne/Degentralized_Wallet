import { MetaMaskInpageProvider } from '@metamask/providers';
import { Snap } from '@metamask/snaps-types';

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
            method: 'importWallet',
            params: {
              seedPhrase
            }
          }
        }
      });
    } catch (error) {
      console.error('Failed to import wallet:', error);
      throw new Error('Failed to import Dogecoin wallet. Please check your seed phrase and try again.');
    }
  }

  // Get Dogecoin address and balance
  async getAccountInfo(): Promise<{ address: string; balance: string }> {
    const { ethereum } = window;

    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }

    try {
      const response = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'getAccountInfo'
          }
        }
      });
      return response as { address: string; balance: string };
    } catch (error) {
      console.error('Failed to get account info:', error);
      throw new Error('Failed to get Dogecoin account information');
    }
  }

  // Send DOGE transaction
  async sendTransaction(toAddress: string, amount: string): Promise<string> {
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
            method: 'sendTransaction',
            params: {
              to: toAddress,
              amount: amount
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

  // DRC-20 Token Operations
  async mintDRC20(ticker: string, amount: string): Promise<string> {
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
            method: 'mintDRC20',
            params: {
              ticker,
              amount
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to mint DRC-20:', error);
      throw new Error('Failed to mint DRC-20 token');
    }
  }

  async sendDRC20(ticker: string, toAddress: string, amount: string): Promise<string> {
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
            method: 'sendDRC20',
            params: {
              ticker,
              to: toAddress,
              amount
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

  // Doginals Operations
  async sendDoginal(inscriptionId: string, toAddress: string): Promise<string> {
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
            method: 'sendDoginal',
            params: {
              inscriptionId,
              to: toAddress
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

  async inscribeDoginal(content: string, contentType: string): Promise<string> {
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
            method: 'inscribeDoginal',
            params: {
              content,
              contentType
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to inscribe Doginal:', error);
      throw new Error('Failed to inscribe Doginal');
    }
  }

  // New methods from README
  async deployDRC20(ticker: string, maxSupply: number, lim?: number, decimals?: number): Promise<[string, string]> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const response = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'deployDRC20',
            params: {
              ticker,
              maxSupply,
              lim,
              decimals
            }
          }
        }
      });
      return response as [string, string];
    } catch (error) {
      console.error('Failed to deploy DRC-20:', error);
      throw new Error('Failed to deploy DRC-20 token');
    }
  }

  async getDRC20Balance(addressIndex: number): Promise<any> {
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
            method: 'getDRC20Balance',
            params: { addressIndex }
          }
        }
      });
      return balance;
    } catch (error) {
      console.error('Failed to get DRC-20 balance:', error);
      throw new Error('Failed to get DRC-20 balance');
    }
  }

  async getDRC20TokenInfo(ticker: string): Promise<any> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const tokenInfo = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'getDRC20TokenInfo',
            params: { ticker }
          }
        }
      });
      return tokenInfo;
    } catch (error) {
      console.error('Failed to get DRC-20 token info:', error);
      throw new Error('Failed to get DRC-20 token info');
    }
  }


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
            method: 'openDune',
            params
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to open Dune:', error);
      throw new Error('Failed to open Dune');
    }
  }

  async mintDune(id: string, amount: string, receiver: string): Promise<string> {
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
            method: 'mintDune',
            params: { id, amount, receiver }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to mint Dune:', error);
      throw new Error('Failed to mint Dune');
    }
  }

  async splitDune(dune: string, addresses: string[], amounts: number[]): Promise<string> {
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
            method: 'splitDune',
            params: { dune, addresses, amounts }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to split Dune:', error);
      throw new Error('Failed to split Dune');
    }
  }

  async getDuneBalancesForAccount(addressIndex: number): Promise<Map<string, any>> {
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
            method: 'getDuneBalancesForAccount',
            params: { addressIndex }
          }
        }
      });
      return balances as Map<string, any>;
    } catch (error) {
      console.error('Failed to get Dune balances:', error);
      throw new Error('Failed to get Dune balances');
    }
  }

  async getDuneMetadata(duneId?: string, duneName?: string): Promise<any> {
    const { ethereum } = window;
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }
    try {
      const info = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'getDuneMetadata',
            params: { duneId, duneName }
          }
        }
      });
      return info;
    } catch (error) {
      console.error('Failed to get Dune metadata:', error);
      throw new Error('Failed to get Dune metadata');
    }
  }
}

export const snapService = SnapService.getInstance();