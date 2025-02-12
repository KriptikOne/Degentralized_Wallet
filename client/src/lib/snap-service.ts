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

  async getAccounts(): Promise<string[]> {
    const { ethereum } = window;
    
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }

    try {
      const accounts = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'getAccounts'
          }
        }
      });
      return accounts as string[];
    } catch (error) {
      console.error('Failed to get accounts:', error);
      throw new Error('Failed to get Dogecoin accounts');
    }
  }

  async signTransaction(txHex: string): Promise<string> {
    const { ethereum } = window;
    
    if (!ethereum) {
      throw new Error('MetaMask is not installed');
    }

    try {
      const signedTx = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'signTransaction',
            params: {
              transaction: txHex
            }
          }
        }
      });
      return signedTx as string;
    } catch (error) {
      console.error('Failed to sign transaction:', error);
      throw new Error('Failed to sign Dogecoin transaction');
    }
  }

  async broadcastTransaction(signedTxHex: string): Promise<string> {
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
            method: 'broadcastTransaction',
            params: {
              signedTransaction: signedTxHex
            }
          }
        }
      });
      return txId as string;
    } catch (error) {
      console.error('Failed to broadcast transaction:', error);
      throw new Error('Failed to broadcast Dogecoin transaction');
    }
  }
}

export const snapService = SnapService.getInstance();
