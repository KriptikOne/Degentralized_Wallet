/**
 * Constants for the DoggyFi snap integration
 */

// Primary snap ID
export const SNAP_ID = 'npm:@doggyfi-official/kobosu';

// Alternative snap IDs in case the primary one is not found
export const SNAP_ID_ALTERNATIVES = [
  'npm:@doggyfi/dogenap', 
  'npm:dogechain/doge-snap'
];

// Transaction-related constants
export const TX_CONSTANTS = {
  // Minimum fee rate in DOGE/kB to ensure fast confirmation 
  MIN_FEE_RATE: 0.02,
  
  // Dust threshold in Dogecoin satoshis (below this is considered dust)
  DUST_THRESHOLD: 1000000,
  
  // Maximum number of UTXOs to use in a transaction
  MAX_UTXOS: 100,
  
  // Transaction retry limits 
  MAX_RETRIES: 10,
  RETRY_DELAY: 2000  // 2 seconds between retries
};

// Connection-related constants
export const CONNECTION_CONSTANTS = {
  // Connection retry limits
  MAX_CONNECTION_ATTEMPTS: 10,
  
  // Cooldown times in milliseconds
  RECONNECT_COOLDOWN_BASE: 2000,  // 2 seconds base cooldown
  MAX_COOLDOWN: 30000,            // 30 seconds max cooldown
  
  // Storage keys
  STORAGE_PREFIX: 'doge_',
  
  // Connection timeout 
  CONNECTION_TIMEOUT: 15000,      // 15 seconds
  
  // Check interval for connection status
  CONNECTION_CHECK_INTERVAL: 30000  // 30 seconds
};