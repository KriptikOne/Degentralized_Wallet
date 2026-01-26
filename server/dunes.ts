/**
 * Dunes (Dogecoin Runes) Helper Module
 * 
 * This module provides utilities for working with Dunes tokens on Dogecoin.
 * Dunes are the Dogecoin adaptation of Bitcoin's Runes protocol.
 * 
 * Key Distinction: Dunes use 'D' protocol identifier (Dogecoin-specific)
 * Bitcoin Runes use 'R' identifier - NOT compatible
 * 
 * References:
 * - Dunes Protocol: https://docs.dunesprotocol.com/
 * - Dunes CLI: https://github.com/sirduney/dunes-cli
 * - Ord with Dunes: https://github.com/GreatApe42069/ord-with-dunes
 */

/**
 * Dune ID format: block:index
 * Example: "5430745:36" means block 5430745, index 36
 */
export interface DuneId {
  block: number;
  index: number;
  full: string; // Complete ID with colon separator
}

/**
 * Parse a Dune ID into its components
 */
export function parseDuneId(duneId: string): DuneId | null {
  const match = duneId.match(/^(\d+):(\d+)$/);
  if (!match) {
    return null;
  }
  
  return {
    block: parseInt(match[1], 10),
    index: parseInt(match[2], 10),
    full: duneId
  };
}

/**
 * Create a Dune ID from block and index
 */
export function createDuneId(block: number, index: number): string {
  return `${block}:${index}`;
}

/**
 * Validate if a string is a valid Dune ID
 */
export function isValidDuneId(duneId: string): boolean {
  return /^\d+:\d+$/.test(duneId);
}

/**
 * Dune metadata structure
 */
export interface DuneMetadata {
  id: string;           // Dune ID (block:index)
  name: string;         // Human-readable name (e.g., "DOGE•COIN")
  symbol?: string;      // Symbol (emoji or text)
  number?: string;      // Dune number
  supply: string;       // Total supply
  divisibility: number; // Decimal places (0-18)
  cap?: string;         // Per-mint cap
  turbo?: boolean;      // Turbo mode flag
  premine?: string;     // Premined amount
  mintAmount?: string;  // Amount per mint
  mintCap?: string;     // Total mint cap
  burned?: string;      // Burned amount
  etching?: string;     // Etching transaction
  terms?: {
    amount?: string;
    cap?: string;
    offset?: {
      start?: string;
      end?: string;
    };
  };
}

/**
 * Dune balance structure
 */
export interface DuneBalance {
  id: string;
  name: string;
  symbol?: string;
  balance: string;
  decimals: number;
  protocol: 'dunes';
  source?: string;
}

/**
 * Format Dune balance with decimals
 */
export function formatDuneBalance(rawBalance: string | number, decimals: number): string {
  const balance = typeof rawBalance === 'string' ? BigInt(rawBalance) : BigInt(rawBalance);
  const divisor = BigInt(10) ** BigInt(decimals);
  
  if (decimals === 0) {
    return balance.toString();
  }
  
  const integerPart = balance / divisor;
  const fractionalPart = balance % divisor;
  
  if (fractionalPart === 0n) {
    return integerPart.toString();
  }
  
  const fractionalStr = fractionalPart.toString().padStart(decimals, '0');
  return `${integerPart}.${fractionalStr}`.replace(/\.?0+$/, '');
}

/**
 * Parse Dune balance from string with decimals
 */
export function parseDuneBalance(balanceStr: string, decimals: number): bigint {
  const [integerPart, fractionalPart = '0'] = balanceStr.split('.');
  const paddedFractional = fractionalPart.padEnd(decimals, '0').slice(0, decimals);
  const rawBalance = integerPart + paddedFractional;
  return BigInt(rawBalance);
}

/**
 * Wonky Ord API endpoints for Dunes
 */
export const WONKY_ORD_DUNES_ENDPOINTS = {
  v2: 'https://wonky-ord-v2.dogeord.io',
  v1: 'https://wonky-ord.dogeord.io',
  ordifind: 'https://api.ordifind.com',
  
  // Dune endpoints
  dune: (duneId: string) => `/dune/${encodeURIComponent(duneId)}`,
  dunes: () => `/dunes`,
  dunesPage: (page: number) => `/dunes/${page}`,
  duneBalance: (address: string) => `/dunes/balance/${address}`,
  dunesOnOutputs: (outputs: string) => `/dunes_on_outputs?outputs=${encodeURIComponent(outputs)}`,
  
  // Ordifind Dunes endpoints
  ordifindBalance: (address: string) => `/dunes/balance/${address}`,
};

/**
 * Build full API URL for Wonky Ord Dunes endpoint
 */
export function buildDunesApiUrl(endpoint: string, source: 'v1' | 'v2' | 'ordifind' = 'v2'): string {
  let base: string;
  
  switch (source) {
    case 'v1':
      base = WONKY_ORD_DUNES_ENDPOINTS.v1;
      break;
    case 'ordifind':
      base = WONKY_ORD_DUNES_ENDPOINTS.ordifind;
      break;
    case 'v2':
    default:
      base = WONKY_ORD_DUNES_ENDPOINTS.v2;
      break;
  }
  
  return `${base}${endpoint}`;
}

/**
 * Fetch Dune metadata from Wonky Ord
 */
export async function fetchDuneMetadata(duneId: string, version: 'v1' | 'v2' = 'v2'): Promise<DuneMetadata> {
  const url = buildDunesApiUrl(WONKY_ORD_DUNES_ENDPOINTS.dune(duneId), version);
  
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    // Try JSON first
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await response.json();
      return parseDuneMetadataFromJson(data, duneId);
    }
    
    // Fallback to HTML parsing
    const html = await response.text();
    return parseDuneMetadataFromHtml(html, duneId);
  } catch (error) {
    console.error(`Error fetching Dune metadata for ${duneId}:`, error);
    throw error;
  }
}

/**
 * Parse Dune metadata from JSON response
 */
function parseDuneMetadataFromJson(data: any, duneId: string): DuneMetadata {
  return {
    id: duneId,
    name: data.name || data.dune || duneId,
    symbol: data.symbol || data.token_symbol,
    number: data.number || data.dune_number || '',
    supply: data.supply || data.total_supply || data.minted || '0',
    divisibility: data.divisibility !== undefined ? parseInt(data.divisibility, 10) : 0,
    cap: data.cap || data.per_mint_amount,
    turbo: data.turbo === true || data.turbo === 'true',
    premine: data.premine || data.premined || '0',
    mintAmount: data.mint_amount || data.amount,
    mintCap: data.mint_cap || data.max_mints,
    burned: data.burned || '0',
    etching: data.etching || data.etching_txid,
    terms: data.terms
  };
}

/**
 * Parse Dune metadata from HTML response
 */
function parseDuneMetadataFromHtml(html: string, duneId: string): DuneMetadata {
  // Basic HTML parsing - extract data from common patterns
  const metadata: DuneMetadata = {
    id: duneId,
    name: duneId,
    supply: '0',
    divisibility: 0
  };
  
  // Extract name
  const nameMatch = html.match(/<h1[^>]*>([^<]+)<\/h1>/i) || html.match(/name[:\s]+([A-Z•]+)/i);
  if (nameMatch) {
    metadata.name = nameMatch[1].trim();
  }
  
  // Extract supply
  const supplyMatch = html.match(/supply[:\s]+([0-9,]+)/i) || html.match(/minted[:\s]+([0-9,]+)/i);
  if (supplyMatch) {
    metadata.supply = supplyMatch[1].replace(/,/g, '');
  }
  
  // Extract divisibility
  const divisibilityMatch = html.match(/divisibility[:\s]+(\d+)/i) || html.match(/decimals[:\s]+(\d+)/i);
  if (divisibilityMatch) {
    metadata.divisibility = parseInt(divisibilityMatch[1], 10);
  }
  
  // Extract cap
  const capMatch = html.match(/cap[:\s]+([0-9,]+)/i) || html.match(/per[- ]mint[:\s]+([0-9,]+)/i);
  if (capMatch) {
    metadata.cap = capMatch[1].replace(/,/g, '');
  }
  
  // Extract turbo flag
  metadata.turbo = /turbo[:\s]+(true|yes)/i.test(html);
  
  // Extract premine
  const premineMatch = html.match(/premine[:\s]+([0-9,]+)/i);
  if (premineMatch) {
    metadata.premine = premineMatch[1].replace(/,/g, '');
  }
  
  return metadata;
}

/**
 * Fetch Dune balances for an address
 */
export async function fetchDuneBalances(address: string, source: 'v1' | 'v2' | 'ordifind' = 'v2'): Promise<DuneBalance[]> {
  let url: string;
  
  if (source === 'ordifind') {
    url = buildDunesApiUrl(WONKY_ORD_DUNES_ENDPOINTS.ordifindBalance(address), 'ordifind');
  } else {
    url = buildDunesApiUrl(WONKY_ORD_DUNES_ENDPOINTS.duneBalance(address), source);
  }
  
  try {
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      const data = await response.json();
      return parseDuneBalancesFromJson(data, source);
    }
    
    // HTML fallback
    const html = await response.text();
    return parseDuneBalancesFromHtml(html);
  } catch (error) {
    console.error(`Error fetching Dune balances for ${address} from ${source}:`, error);
    throw error;
  }
}

/**
 * Parse Dune balances from JSON response
 */
function parseDuneBalancesFromJson(data: any, source: string): DuneBalance[] {
  // Handle Ordifind format
  if (data && data.success === true && Array.isArray(data.data)) {
    return data.data.map((dune: any) => ({
      id: dune.id,
      name: dune.name,
      symbol: dune.symbol,
      balance: dune.balance?.toString() || '0',
      decimals: dune.decimals || 0,
      protocol: 'dunes',
      source: source
    }));
  }
  
  // Handle Wonky Ord format
  if (Array.isArray(data)) {
    return data.map((dune: any) => ({
      id: dune.dune_id || dune.id,
      name: dune.dune || dune.name,
      symbol: dune.symbol,
      balance: dune.total_balance?.toString() || dune.balance?.toString() || '0',
      decimals: dune.divisibility || dune.decimals || 0,
      protocol: 'dunes',
      source: source
    }));
  }
  
  return [];
}

/**
 * Parse Dune balances from HTML response
 */
function parseDuneBalancesFromHtml(html: string): DuneBalance[] {
  // Basic HTML parsing - this is a fallback and may not work for all cases
  const balances: DuneBalance[] = [];
  
  // Look for common HTML table patterns
  const rowRegex = /<tr[^>]*>.*?<\/tr>/gi;
  const rows = html.match(rowRegex) || [];
  
  for (const row of rows) {
    const cellRegex = /<td[^>]*>(.*?)<\/td>/gi;
    const cells: string[] = [];
    let match;
    
    while ((match = cellRegex.exec(row)) !== null) {
      cells.push(match[1].replace(/<[^>]+>/g, '').trim());
    }
    
    if (cells.length >= 3) {
      balances.push({
        id: cells[0] || 'unknown',
        name: cells[1] || 'unknown',
        balance: cells[2].replace(/,/g, '') || '0',
        decimals: 0,
        protocol: 'dunes'
      });
    }
  }
  
  return balances;
}

/**
 * Dunes protocol constants
 */
export const DUNES_CONSTANTS = {
  // Protocol identifier for Dogecoin Dunes (NOT Bitcoin Runes 'R')
  PROTOCOL_IDENTIFIER: 'D',
  
  // Maximum divisibility (decimal places)
  MAX_DIVISIBILITY: 18,
  
  // Minimum divisibility
  MIN_DIVISIBILITY: 0,
  
  // Name separator character (bullet)
  NAME_SEPARATOR: '•',
  
  // OP_RETURN marker for Dunes
  OP_RETURN_MARKER: 'D',
};

/**
 * Validate Dune name format
 * Names can contain letters, numbers, and bullet separator (•)
 */
export function isValidDuneName(name: string): boolean {
  // Allow alphanumeric and bullet character
  return /^[A-Z0-9•]+$/i.test(name);
}

/**
 * Validate divisibility value
 */
export function isValidDivisibility(divisibility: number): boolean {
  return Number.isInteger(divisibility) && 
         divisibility >= DUNES_CONSTANTS.MIN_DIVISIBILITY && 
         divisibility <= DUNES_CONSTANTS.MAX_DIVISIBILITY;
}

/**
 * Export utility functions
 */
export default {
  parseDuneId,
  createDuneId,
  isValidDuneId,
  formatDuneBalance,
  parseDuneBalance,
  buildDunesApiUrl,
  fetchDuneMetadata,
  fetchDuneBalances,
  isValidDuneName,
  isValidDivisibility,
  WONKY_ORD_DUNES_ENDPOINTS,
  DUNES_CONSTANTS,
};
