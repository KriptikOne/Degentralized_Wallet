/**
 * SoChain Fallback API Service
 * 
 * This service provides fallback data directly from SoChain when MetaMask snap
 * doesn't respond properly or returns incorrect data.
 * 
 * Includes alternative backup sources for when SoChain API is unavailable.
 */
import { Router, Request, Response } from 'express';
import fetch from 'node-fetch';

export const sochainRouter = Router();

// Base URL for SoChain API
const SOCHAIN_BASE_URL = 'https://sochain.com/api/v2';

// Timeout for SoChain API requests (15 seconds)
const SOCHAIN_TIMEOUT = 15000;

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
    
    // Fetch data from SoChain with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SOCHAIN_TIMEOUT);
    
    let responseData;
    try {
      const response = await fetch(`${SOCHAIN_BASE_URL}/address/DOGE/${address}`, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 DogeWallet API Service',
          'Accept': 'application/json'
        },
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`SoChain API error: ${response.status} ${response.statusText}`);
      }
      
      responseData = await response.json() as { 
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
      balance: responseData?.data?.balance || '0',
      confirmed_balance: responseData?.data?.confirmed_balance || '0',
      unconfirmed_balance: responseData?.data?.unconfirmed_balance || '0',
      address: responseData?.data?.address || address,
      network: 'DOGE',
      total_received: responseData?.data?.total_received || '0',
      total_sent: responseData?.data?.total_sent || '0',
      transactions: responseData?.data?.txs || [],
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
    
    // Fetch data from SoChain with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), SOCHAIN_TIMEOUT);
    
    try {
      const response = await fetch(`${SOCHAIN_BASE_URL}/get_tx_received/DOGE/${address}/${limit}`, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 DogeWallet API Service',
          'Accept': 'application/json'
        },
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        throw new Error(`SoChain API error: ${response.status} ${response.statusText}`);
      }
    } catch (error: any) {
      // If the SoChain API fails, return a default empty transactions array
      console.error('SoChain API transactions request failed, returning empty array', error.message);
      
      return res.json({
        address,
        transactions: [],
        count: 0,
        source: 'default-fallback',
        timestamp: Date.now(),
        error: error.message
      });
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