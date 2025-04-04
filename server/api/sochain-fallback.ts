/**
 * SoChain Fallback API Service
 * 
 * This service provides fallback data directly from SoChain when MetaMask snap
 * doesn't respond properly or returns incorrect data.
 */
import { Router, Request, Response } from 'express';
import fetch from 'node-fetch';

export const sochainRouter = Router();

// Base URL for SoChain API
const SOCHAIN_BASE_URL = 'https://sochain.com/api/v2';

/**
 * Get balance for a Dogecoin address from SoChain
 */
sochainRouter.get('/address/:address', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    
    if (!address) {
      return res.status(400).json({
        error: 'Missing address parameter',
        message: 'Please provide a Dogecoin address'
      });
    }
    
    // Validate address format (basic check)
    if (!address.startsWith('D') || address.length < 26 || address.length > 35) {
      return res.status(400).json({
        error: 'Invalid address format',
        message: 'Please provide a valid Dogecoin address'
      });
    }
    
    // Fetch data from SoChain
    const response = await fetch(`${SOCHAIN_BASE_URL}/address/DOGE/${address}`);
    
    if (!response.ok) {
      throw new Error(`SoChain API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json() as { 
      status?: string;
      data?: {
        balance?: string;
        confirmed_balance?: string;
        unconfirmed_balance?: string;
        address?: string;
        total_received?: string;
        total_sent?: string;
        txs?: Array<any>;
      };
    };
    
    // Extract and normalize data
    const result = {
      balance: data?.data?.balance || '0',
      confirmed_balance: data?.data?.confirmed_balance || '0',
      unconfirmed_balance: data?.data?.unconfirmed_balance || '0',
      address: data?.data?.address || address,
      network: 'DOGE',
      total_received: data?.data?.total_received || '0',
      total_sent: data?.data?.total_sent || '0',
      transactions: data?.data?.txs || [],
      source: 'sochain-api',
      timestamp: Date.now()
    };
    
    // Cache result for 2 minutes
    res.set('Cache-Control', 'public, max-age=120');
    return res.json(result);
    
  } catch (error: any) {
    console.error('Error fetching from SoChain:', error.message);
    return res.status(500).json({
      error: 'SoChain API error',
      message: error.message,
      source: 'sochain-fallback'
    });
  }
});

/**
 * Get transaction data for an address from SoChain
 */
sochainRouter.get('/transactions/:address', async (req: Request, res: Response) => {
  try {
    const { address } = req.params;
    const { limit = '10' } = req.query;
    
    if (!address) {
      return res.status(400).json({
        error: 'Missing address parameter',
        message: 'Please provide a Dogecoin address'
      });
    }
    
    // Fetch data from SoChain
    const response = await fetch(`${SOCHAIN_BASE_URL}/get_tx_received/DOGE/${address}/${limit}`);
    
    if (!response.ok) {
      throw new Error(`SoChain API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json() as {
      status?: string;
      data?: {
        txs?: Array<{
          txid: string;
          value: string;
          time: number;
          block_no: string;
          inputs: Array<{address?: string}>;
        }>;
      };
    };
    
    // Extract and normalize transactions
    const transactions = data?.data?.txs?.map((tx: any) => {
      return {
        txid: tx.txid,
        amount: tx.value,
        timestamp: tx.time * 1000, // Convert to ms
        confirmed: true,
        block: tx.block_no,
        sender: tx.inputs[0]?.address || 'Unknown',
        receiver: address
      };
    }) || [];
    
    // Cache result for 2 minutes
    res.set('Cache-Control', 'public, max-age=120');
    return res.json({
      address,
      transactions,
      count: transactions.length,
      source: 'sochain-api',
      timestamp: Date.now()
    });
    
  } catch (error: any) {
    console.error('Error fetching transactions from SoChain:', error.message);
    return res.status(500).json({
      error: 'SoChain API error',
      message: error.message,
      source: 'sochain-fallback'
    });
  }
});

export default sochainRouter;