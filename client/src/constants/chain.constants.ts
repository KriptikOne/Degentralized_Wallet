/**
 * Chain Constants
 * 
 * This file contains constants for blockchain networks used in the application,
 * particularly for the Crypto.com AI Agent integration and wallet interactions.
 * 
 * It now includes chain data from chainid.network for comprehensive blockchain support.
 */
import { importChains } from "../utils/chain-importer";

export enum ChainType {
  EVM = 'evm',
  ZKEVM = 'zkevm',
  COSMOS = 'cosmos',
  BITCOIN = 'bitcoin',
  DOGECOIN = 'dogecoin'
}

export interface ChainInfo {
  id: number;
  name: string;
  shortName: string;
  type: ChainType;
  testnet: boolean;
  rpcUrl: string;
  explorerUrl: string;
  currencySymbol: string;
  currencyName: string;
  currencyDecimals: number;
  blockTimeInSeconds: number;
  blockExplorerTxLink: string;
  blockExplorerAddressLink: string;
}

// Chain IDs
export const CHAIN_ID = {
  // EVM Chains
  ETHEREUM_MAINNET: 1,
  ETHEREUM_SEPOLIA: 11155111,
  ETHEREUM_GOERLI: 5,
  
  // Cronos Chains
  CRONOS_MAINNET: 25,
  CRONOS_TESTNET: 338,
  
  // Cronos ZkEVM Chains
  CRONOS_ZKEVM_MAINNET: 388,
  CRONOS_ZKEVM_TESTNET: 240,
  
  // Non-EVM Chains (custom IDs for internal use)
  COSMOS_HUB: 10000,
  CRYPTO_ORG: 10001,
  BITCOIN: 20000,
  DOGECOIN: 20001
};

// Static chain configurations for core chains
export const STATIC_CHAINS: Record<number, ChainInfo> = {
  // Ethereum Mainnet
  [CHAIN_ID.ETHEREUM_MAINNET]: {
    id: CHAIN_ID.ETHEREUM_MAINNET,
    name: 'Ethereum Mainnet',
    shortName: 'Ethereum',
    type: ChainType.EVM,
    testnet: false,
    rpcUrl: 'https://ethereum.publicnode.com',
    explorerUrl: 'https://etherscan.io',
    currencySymbol: 'ETH',
    currencyName: 'Ethereum',
    currencyDecimals: 18,
    blockTimeInSeconds: 12,
    blockExplorerTxLink: 'https://etherscan.io/tx/',
    blockExplorerAddressLink: 'https://etherscan.io/address/'
  },
  
  // Ethereum Sepolia (testnet)
  [CHAIN_ID.ETHEREUM_SEPOLIA]: {
    id: CHAIN_ID.ETHEREUM_SEPOLIA,
    name: 'Ethereum Sepolia Testnet',
    shortName: 'Sepolia',
    type: ChainType.EVM,
    testnet: true,
    rpcUrl: 'https://rpc.sepolia.org',
    explorerUrl: 'https://sepolia.etherscan.io',
    currencySymbol: 'SEP',
    currencyName: 'Sepolia Ether',
    currencyDecimals: 18,
    blockTimeInSeconds: 12,
    blockExplorerTxLink: 'https://sepolia.etherscan.io/tx/',
    blockExplorerAddressLink: 'https://sepolia.etherscan.io/address/'
  },
  
  // Cronos Mainnet
  [CHAIN_ID.CRONOS_MAINNET]: {
    id: CHAIN_ID.CRONOS_MAINNET,
    name: 'Cronos Mainnet',
    shortName: 'Cronos',
    type: ChainType.EVM,
    testnet: false,
    rpcUrl: 'https://evm.cronos.org',
    explorerUrl: 'https://cronoscan.com',
    currencySymbol: 'CRO',
    currencyName: 'Cronos',
    currencyDecimals: 18,
    blockTimeInSeconds: 6,
    blockExplorerTxLink: 'https://cronoscan.com/tx/',
    blockExplorerAddressLink: 'https://cronoscan.com/address/'
  },
  
  // Cronos Testnet
  [CHAIN_ID.CRONOS_TESTNET]: {
    id: CHAIN_ID.CRONOS_TESTNET,
    name: 'Cronos Testnet',
    shortName: 'Cronos Testnet',
    type: ChainType.EVM,
    testnet: true,
    rpcUrl: 'https://evm-t3.cronos.org',
    explorerUrl: 'https://testnet.cronoscan.com',
    currencySymbol: 'tCRO',
    currencyName: 'Test Cronos',
    currencyDecimals: 18,
    blockTimeInSeconds: 6,
    blockExplorerTxLink: 'https://testnet.cronoscan.com/tx/',
    blockExplorerAddressLink: 'https://testnet.cronoscan.com/address/'
  },
  
  // Cronos ZkEVM Mainnet
  [CHAIN_ID.CRONOS_ZKEVM_MAINNET]: {
    id: CHAIN_ID.CRONOS_ZKEVM_MAINNET,
    name: 'Cronos zkEVM Mainnet',
    shortName: 'Cronos zkEVM',
    type: ChainType.ZKEVM,
    testnet: false,
    rpcUrl: 'https://zkevm-rpc.cronos.org',
    explorerUrl: 'https://zkevm.cronoscan.com',
    currencySymbol: 'CRO',
    currencyName: 'Cronos',
    currencyDecimals: 18,
    blockTimeInSeconds: 2,
    blockExplorerTxLink: 'https://zkevm.cronoscan.com/tx/',
    blockExplorerAddressLink: 'https://zkevm.cronoscan.com/address/'
  },
  
  // Cronos ZkEVM Testnet
  [CHAIN_ID.CRONOS_ZKEVM_TESTNET]: {
    id: CHAIN_ID.CRONOS_ZKEVM_TESTNET,
    name: 'Cronos zkEVM Testnet',
    shortName: 'Cronos zkEVM Testnet',
    type: ChainType.ZKEVM,
    testnet: true,
    rpcUrl: 'https://zkevm-testnet-rpc.cronos.org',
    explorerUrl: 'https://zkevm-testnet.cronoscan.com',
    currencySymbol: 'tCRO',
    currencyName: 'Test Cronos',
    currencyDecimals: 18,
    blockTimeInSeconds: 2,
    blockExplorerTxLink: 'https://zkevm-testnet.cronoscan.com/tx/',
    blockExplorerAddressLink: 'https://zkevm-testnet.cronoscan.com/address/'
  },
  
  // Dogecoin
  [CHAIN_ID.DOGECOIN]: {
    id: CHAIN_ID.DOGECOIN,
    name: 'Dogecoin Mainnet',
    shortName: 'Dogecoin',
    type: ChainType.DOGECOIN,
    testnet: false,
    rpcUrl: 'https://doge-rpc.example.com', // Would need real RPC
    explorerUrl: 'https://dogechain.info',
    currencySymbol: 'DOGE',
    currencyName: 'Dogecoin',
    currencyDecimals: 8,
    blockTimeInSeconds: 60,
    blockExplorerTxLink: 'https://dogechain.info/tx/',
    blockExplorerAddressLink: 'https://dogechain.info/address/'
  }
};

// Initialize with static chains first, will be extended with dynamic chains
export let CHAINS: Record<number, ChainInfo> = { ...STATIC_CHAINS };

// Default chain ID for the application
export const DEFAULT_CHAIN_ID = CHAIN_ID.CRONOS_ZKEVM_TESTNET;

// Get all mainnets
export const getMainnets = () => {
  return Object.values(CHAINS).filter(chain => !chain.testnet);
};

// Get all testnets
export const getTestnets = () => {
  return Object.values(CHAINS).filter(chain => chain.testnet);
};

// Get chain by ID
export const getChainById = (chainId: number): ChainInfo | undefined => {
  return CHAINS[chainId];
};

// Get chain by name
export const getChainByName = (name: string): ChainInfo | undefined => {
  return Object.values(CHAINS).find(
    chain => chain.name.toLowerCase() === name.toLowerCase() || 
             chain.shortName.toLowerCase() === name.toLowerCase()
  );
};

// Is testnet chain
export const isTestnet = (chainId: number): boolean => {
  return CHAINS[chainId]?.testnet || false;
};

// Is mainnet chain
export const isMainnet = (chainId: number): boolean => {
  return CHAINS[chainId] ? !CHAINS[chainId].testnet : false;
};

// Get explorer URL for transaction
export const getExplorerTxUrl = (chainId: number, txHash: string): string => {
  const chain = CHAINS[chainId];
  if (!chain) return '';
  return `${chain.blockExplorerTxLink}${txHash}`;
};

// Get explorer URL for address
export const getExplorerAddressUrl = (chainId: number, address: string): string => {
  const chain = CHAINS[chainId];
  if (!chain) return '';
  return `${chain.blockExplorerAddressLink}${address}`;
};

// Function to load all chains from chainid.network
export async function loadAllChains(
  excludeAPIKeys = true, 
  excludeLocalhost = true
): Promise<void> {
  try {
    const importedChains = await importChains(excludeAPIKeys, excludeLocalhost);
    
    // Merge imported chains with static chains, preferring our static definitions for core chains
    CHAINS = {
      ...importedChains,
      ...STATIC_CHAINS // Our static chains take precedence
    };
    
    console.log(`Loaded ${Object.keys(importedChains).length} chains from chainid.network`);
  } catch (error) {
    console.error('Failed to load chains from chainid.network:', error);
    // Fallback to static chains only
    CHAINS = { ...STATIC_CHAINS };
  }
}

// Immediately load chains on module import
loadAllChains().catch(error => {
  console.error('Error during chain loading:', error);
});