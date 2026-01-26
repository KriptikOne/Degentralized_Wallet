/**
 * Dogecoin Blockchain Explorer API Service
 * This file provides functions to interact with public Dogecoin blockchain explorers via our backend proxy
 * Used as a fallback when MetaMask snap methods don't work
 * 
 * The backend proxy handles:
 * 1. CORS issues that would prevent direct API access
 * 2. Multiple API sources with automatic fallback
 * 3. Consistent response format regardless of which API succeeded
 */

/**
 * Fetch data from our backend proxy to the Dogecoin blockchain explorer APIs
 * @param endpoint The backend endpoint to fetch
 * @returns Parsed response JSON
 */
async function fetchExplorerApi(endpoint: string): Promise<any> {
  try {
    const url = endpoint; // The endpoint is now the full URL to our backend
    console.log(`EXPLORER API: Fetching data via backend proxy: ${url}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`API request failed with status ${response.status}`);
    }
    
    // Check the content type to catch HTML responses
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('text/html')) {
      console.error(`EXPLORER API: Received HTML instead of JSON from ${url}`);
      throw new Error('API returned HTML instead of JSON');
    }
    
    try {
      return await response.json();
    } catch (e) {
      const error = e as Error;
      console.error(`EXPLORER API: Failed to parse JSON from ${url}:`, e);
      throw new Error(`Failed to parse API response as JSON: ${error.message}`);
    }
  } catch (error) {
    console.error(`EXPLORER API: Fetch failed:`, error);
    throw error;
  }
}

/**
 * Get balance for a Dogecoin address
 * @param address The Dogecoin address
 * @returns Balance in DOGE
 */
export async function getAddressBalance(address: string): Promise<string> {
  try {
    console.log(`EXPLORER API: Getting balance for ${address}`);
    // Use our backend proxy to fetch data from blockchain explorers
    const data = await fetchExplorerApi(`/api/blockchain/address/${address}/balance`);
    
    if (data && data.balance) {
      console.log(`EXPLORER API: Retrieved balance ${data.balance} DOGE for ${address} (from ${data.source})`);
      return data.balance;
    }
    
    throw new Error('Invalid response format from backend');
  } catch (error) {
    console.error('EXPLORER API: Balance fetch failed:', error);
    throw new Error('Failed to get balance from blockchain explorer');
  }
}

/**
 * Get transaction history for a Dogecoin address
 * @param address The Dogecoin address
 * @returns Array of transactions
 */
export async function getAddressTransactions(address: string): Promise<any[]> {
  try {
    console.log(`EXPLORER API: Getting transactions for ${address}`);
    // Use our backend proxy to fetch data from blockchain explorers
    const data = await fetchExplorerApi(`/api/blockchain/address/${address}/transactions`);
    
    if (data && Array.isArray(data.transactions)) {
      console.log(`EXPLORER API: Retrieved ${data.transactions.length} transactions for ${address} (from ${data.source})`);
      return data.transactions;
    }
    
    // If we get a valid response but no transactions, return empty array
    if (data && data.transactions === undefined) {
      console.log(`EXPLORER API: No transactions found for ${address}`);
      return [];
    }
    
    throw new Error('Invalid response format from backend');
  } catch (error) {
    console.error('EXPLORER API: Transactions fetch failed:', error);
    return []; // Return empty array on error rather than throwing
  }
}

/**
 * Get details for a specific transaction
 * @param txid Transaction ID
 * @returns Transaction details
 */
export async function getTransactionDetails(txid: string): Promise<any> {
  try {
    console.log(`EXPLORER API: Getting details for transaction ${txid}`);
    // Use our backend proxy to fetch transaction details
    const data = await fetchExplorerApi(`/api/blockchain/tx/${txid}`);
    
    if (data && data.txid) {
      console.log(`EXPLORER API: Retrieved transaction details for ${txid} (from ${data.source})`);
      return data;
    }
    
    throw new Error('Invalid response format from backend');
  } catch (error) {
    console.error('EXPLORER API: Transaction details fetch failed:', error);
    throw error;
  }
}

/**
 * Get DRC-20 tokens for a Dogecoin address
 * @param address The Dogecoin address
 * @returns Array of DRC-20 tokens and their balances
 */
export async function getDrc20Tokens(address: string): Promise<any> {
  try {
    console.log(`EXPLORER API: Getting DRC-20 tokens for ${address}`);
    // Use our backend proxy to fetch DRC-20 token data
    const data = await fetchExplorerApi(`/api/blockchain/address/${address}/drc20`);
    
    if (data && data.tokens) {
      console.log(`EXPLORER API: Retrieved ${data.tokens.length} DRC-20 tokens for ${address} (from ${data.sources.join(', ')})`);
      return {
        tokens: data.tokens,
        sources: data.sources || [],
        timestamp: data.timestamp
      };
    }
    
    // If we get a valid response but no tokens, return empty array
    if (data && data.tokens === undefined) {
      console.log(`EXPLORER API: No DRC-20 tokens found for ${address}`);
      return { tokens: [], sources: [], timestamp: Date.now() };
    }
    
    throw new Error('Invalid response format from backend');
  } catch (error) {
    console.error('EXPLORER API: DRC-20 tokens fetch failed:', error);
    return { tokens: [], error: error instanceof Error ? error.message : 'Unknown error' }; 
  }
}

/**
 * Get Dunes tokens for a Dogecoin address
 * @param address The Dogecoin address
 * @returns Array of Dunes tokens and their balances
 */
export async function getDunesTokens(address: string): Promise<any> {
  try {
    console.log(`EXPLORER API: Getting Dunes tokens for ${address}`);
    // Use our backend proxy to fetch Dunes token data
    const data = await fetchExplorerApi(`/api/blockchain/address/${address}/dunes`);
    
    if (data && data.dunes) {
      console.log(`EXPLORER API: Retrieved ${data.dunes.length} Dunes tokens for ${address} (from ${data.sources.join(', ')})`);
      return {
        dunes: data.dunes,
        sources: data.sources || [],
        timestamp: data.timestamp
      };
    }
    
    // If we get a valid response but no dunes, return empty array
    if (data && data.dunes === undefined) {
      console.log(`EXPLORER API: No Dunes tokens found for ${address}`);
      return { dunes: [], sources: [], timestamp: Date.now() };
    }
    
    throw new Error('Invalid response format from backend');
  } catch (error) {
    console.error('EXPLORER API: Dunes tokens fetch failed:', error);
    return { dunes: [], error: error instanceof Error ? error.message : 'Unknown error' }; 
  }
}