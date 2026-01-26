/**
 * Doginals (Dogecoin Ordinals) Helper Module
 * 
 * This module provides utilities for working with Doginals (Dogecoin inscriptions),
 * following the ordinals protocol adapted for Dogecoin.
 * 
 * Reference: https://docs.ordinals.com/
 * Dogecoin adaptation: https://github.com/apezord/ord-dogecoin
 */

/**
 * Doginal inscription ID format
 * Format: {txid}i{vout}
 * Example: 15f3b73df7e5c072becb1d84191843ba080734805addfccb650929719080f62ei0
 */
export interface InscriptionId {
  txid: string;
  vout: number;
  full: string; // Complete inscription ID with 'i' separator
}

/**
 * Parse an inscription ID into its components
 */
export function parseInscriptionId(inscriptionId: string): InscriptionId | null {
  const match = inscriptionId.match(/^([0-9a-f]{64})i(\d+)$/i);
  if (!match) {
    return null;
  }
  
  return {
    txid: match[1],
    vout: parseInt(match[2], 10),
    full: inscriptionId
  };
}

/**
 * Create an inscription ID from txid and vout
 */
export function createInscriptionId(txid: string, vout: number): string {
  return `${txid}i${vout}`;
}

/**
 * Validate if a string is a valid inscription ID
 */
export function isValidInscriptionId(inscriptionId: string): boolean {
  return /^[0-9a-f]{64}i\d+$/i.test(inscriptionId);
}

/**
 * Standard inscription UTXO value (0.001 DOGE = 100,000 shibes)
 */
export const INSCRIPTION_UTXO_VALUE = 100000; // shibes (0.001 DOGE)

/**
 * Check if a UTXO value indicates it might contain an inscription
 */
export function isInscriptionValue(valueInShibes: number): boolean {
  return valueInShibes === INSCRIPTION_UTXO_VALUE;
}

/**
 * Convert shibes to DOGE
 */
export function shibesToDoge(shibes: number): number {
  return shibes / 100000000;
}

/**
 * Convert DOGE to shibes
 */
export function dogeToShibes(doge: number): number {
  return Math.floor(doge * 100000000);
}

/**
 * Wonky Ord API endpoints for Doginals
 */
export const WONKY_ORD_ENDPOINTS = {
  v2: 'https://wonky-ord-v2.dogeord.io',
  v1: 'https://wonky-ord.dogeord.io',
  
  // Inscription endpoints
  inscription: (inscriptionId: string) => `/inscription/${inscriptionId}`,
  content: (inscriptionId: string) => `/content/${inscriptionId}`,
  preview: (inscriptionId: string) => `/preview/${inscriptionId}`,
  
  // Transaction endpoints
  tx: (txid: string) => `/tx/${txid}`,
  
  // Address endpoints
  address: (address: string) => `/address/${address}`,
  
  // Recursion endpoints (on-chain data access)
  recursion: {
    content: (inscriptionId: string) => `/r/content/${inscriptionId}`,
    preview: (inscriptionId: string) => `/r/preview/${inscriptionId}`,
    inscription: (inscriptionId: string) => `/r/inscription/${inscriptionId}`,
    metadata: (inscriptionId: string) => `/r/metadata/${inscriptionId}`,
    children: (inscriptionId: string, page?: number) => 
      page ? `/r/children/${inscriptionId}/${page}` : `/r/children/${inscriptionId}`,
    parents: (inscriptionId: string, page?: number) =>
      page ? `/r/parents/${inscriptionId}/${page}` : `/r/parents/${inscriptionId}`,
  }
};

/**
 * Build full API URL for Wonky Ord endpoint
 */
export function buildWonkyOrdUrl(endpoint: string, version: 'v1' | 'v2' = 'v2'): string {
  const base = version === 'v2' ? WONKY_ORD_ENDPOINTS.v2 : WONKY_ORD_ENDPOINTS.v1;
  return `${base}${endpoint}`;
}

/**
 * Fetch inscription data from Wonky Ord
 */
export async function fetchInscription(inscriptionId: string, version: 'v1' | 'v2' = 'v2'): Promise<any> {
  const url = buildWonkyOrdUrl(WONKY_ORD_ENDPOINTS.inscription(inscriptionId), version);
  
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    // Try JSON first, fallback to HTML parsing if needed
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    } else {
      return await response.text();
    }
  } catch (error) {
    console.error(`Error fetching inscription ${inscriptionId}:`, error);
    throw error;
  }
}

/**
 * Fetch inscription content from Wonky Ord
 */
export async function fetchInscriptionContent(inscriptionId: string, version: 'v1' | 'v2' = 'v2'): Promise<ArrayBuffer> {
  const url = buildWonkyOrdUrl(WONKY_ORD_ENDPOINTS.content(inscriptionId), version);
  
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    return await response.arrayBuffer();
  } catch (error) {
    console.error(`Error fetching inscription content ${inscriptionId}:`, error);
    throw error;
  }
}

/**
 * Dogecoin ordinal number
 * In Dogecoin, ordinals track individual "elons" (smallest unit, equivalent to Bitcoin satoshis)
 */
export interface OrdinalNumber {
  number: string; // Can be very large, use string
  decimal: string; // Block height and offset within block
  degree: string; // Cycle notation
  name: string; // Unique alphabetic name
  block: number;
  offset: number;
}

/**
 * Parse ordinal decimal notation (block.offset)
 */
export function parseOrdinalDecimal(decimal: string): { block: number; offset: number } | null {
  const match = decimal.match(/^(\d+)\.(\d+)$/);
  if (!match) {
    return null;
  }
  
  return {
    block: parseInt(match[1], 10),
    offset: parseInt(match[2], 10)
  };
}

/**
 * Ordinals theory constants for Dogecoin
 */
export const ORDINALS_CONSTANTS = {
  // Dogecoin block subsidy starts at 1,000,000 DOGE (100,000,000,000,000 shibes/elons)
  INITIAL_SUBSIDY_SHIBES: 100000000000000,
  
  // Dogecoin block time: ~1 minute
  TARGET_BLOCK_TIME_SECONDS: 60,
  
  // Halving interval (Dogecoin has different schedule than Bitcoin)
  // Dogecoin had scheduled halvings until block 600,000, then fixed 10,000 DOGE reward
  HALVING_INTERVAL: 100000,
  FINAL_SUBSIDY_BLOCK: 600000,
  FINAL_SUBSIDY_DOGE: 10000,
  FINAL_SUBSIDY_SHIBES: 1000000000000, // 10,000 DOGE in shibes
};

/**
 * Calculate total supply at a given block height
 */
export function calculateSupplyAtBlock(blockHeight: number): bigint {
  if (blockHeight < 0) {
    return 0n;
  }
  
  // Dogecoin supply calculation
  // Blocks 0-99,999: 1,000,000 DOGE per block
  // Blocks 100,000-144,999: 500,000 DOGE per block
  // Blocks 145,000-199,999: 250,000 DOGE per block
  // Blocks 200,000-299,999: 125,000 DOGE per block
  // Blocks 300,000-399,999: 62,500 DOGE per block
  // Blocks 400,000-499,999: 31,250 DOGE per block
  // Blocks 500,000-599,999: 15,625 DOGE per block
  // Blocks 600,000+: 10,000 DOGE per block (fixed)
  
  let totalShibes = 0n;
  const blockHeightBig = BigInt(blockHeight);
  
  // Calculate for each halving period
  const periods = [
    { end: 100000n, reward: 100000000000000n }, // 1,000,000 DOGE
    { end: 145000n, reward: 50000000000000n },  // 500,000 DOGE
    { end: 200000n, reward: 25000000000000n },  // 250,000 DOGE
    { end: 300000n, reward: 12500000000000n },  // 125,000 DOGE
    { end: 400000n, reward: 6250000000000n },   // 62,500 DOGE
    { end: 500000n, reward: 3125000000000n },   // 31,250 DOGE
    { end: 600000n, reward: 1562500000000n },   // 15,625 DOGE
  ];
  
  let currentBlock = 0n;
  
  for (const period of periods) {
    if (blockHeightBig < period.end) {
      totalShibes += (blockHeightBig - currentBlock) * period.reward;
      return totalShibes;
    }
    totalShibes += (period.end - currentBlock) * period.reward;
    currentBlock = period.end;
  }
  
  // After block 600,000: fixed 10,000 DOGE per block
  if (blockHeightBig >= 600000n) {
    totalShibes += (blockHeightBig - 600000n) * 1000000000000n;
  }
  
  return totalShibes;
}

/**
 * Export utility functions
 */
export default {
  parseInscriptionId,
  createInscriptionId,
  isValidInscriptionId,
  isInscriptionValue,
  shibesToDoge,
  dogeToShibes,
  buildWonkyOrdUrl,
  fetchInscription,
  fetchInscriptionContent,
  parseOrdinalDecimal,
  calculateSupplyAtBlock,
  INSCRIPTION_UTXO_VALUE,
  WONKY_ORD_ENDPOINTS,
  ORDINALS_CONSTANTS,
};
