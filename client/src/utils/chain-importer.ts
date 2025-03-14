/**
 * Chain Importer Utility
 * 
 * This utility fetches and processes blockchain network data from chainid.network
 * and transforms it into the format used by our application.
 */

import { ChainInfo, ChainType } from "../constants/chain.constants";

// Type definition for chainid.network JSON format
interface ChainIdNetworkChain {
  name: string;
  chain: string;
  rpc: string[];
  faucets: string[];
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  infoURL: string;
  shortName: string;
  chainId: number;
  networkId: number;
  slip44?: number;
  explorers?: {
    name: string;
    url: string;
    standard: string;
  }[];
  icon?: string;
  status?: string;
  testnet?: boolean;
}

/**
 * Fetch chain data from chainid.network
 */
export async function fetchChainData(): Promise<ChainIdNetworkChain[]> {
  try {
    const response = await fetch('https://chainid.network/chains.json');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error('Error fetching chain data:', error);
    return [];
  }
}

/**
 * Convert chainid.network format to our application's ChainInfo format
 */
export function convertToChainInfo(chain: ChainIdNetworkChain): ChainInfo {
  // Determine chain type - most from chainid.network are EVM
  let chainType = ChainType.EVM;
  
  // Try to determine chain type from chain name or other properties
  const chainNameLower = chain.name.toLowerCase();
  if (chainNameLower.includes('zkevm')) {
    chainType = ChainType.ZKEVM;
  } else if (chainNameLower.includes('cosmos')) {
    chainType = ChainType.COSMOS;
  } else if (chainNameLower.includes('bitcoin')) {
    chainType = ChainType.BITCOIN;
  } else if (chainNameLower.includes('doge')) {
    chainType = ChainType.DOGECOIN;
  }

  // Get the first working RPC URL
  const rpcUrl = chain.rpc[0]?.replace('${INFURA_API_KEY}', '')
    .replace('${ALCHEMY_API_KEY}', '')
    .replace('${API_KEY}', '')
    .replace('${WEB3_API_KEY}', '')
    .replace('${YOUR_API_KEY}', '') || '';
  
  // Get explorer URL if available
  const explorerUrl = chain.explorers?.[0]?.url || chain.infoURL || '';
  
  // Default block time based on chain type
  let blockTimeInSeconds = 12; // Default: Ethereum-like
  if (chainType === ChainType.ZKEVM) blockTimeInSeconds = 2;
  else if (chainType === ChainType.COSMOS) blockTimeInSeconds = 6;
  else if (chainType === ChainType.BITCOIN) blockTimeInSeconds = 600;
  else if (chainType === ChainType.DOGECOIN) blockTimeInSeconds = 60;
  
  // Create block explorer links
  const blockExplorerTxLink = explorerUrl ? 
    `${explorerUrl.endsWith('/') ? explorerUrl : explorerUrl + '/'}tx/` : '';
  
  const blockExplorerAddressLink = explorerUrl ? 
    `${explorerUrl.endsWith('/') ? explorerUrl : explorerUrl + '/'}address/` : '';

  return {
    id: chain.chainId,
    name: chain.name,
    shortName: chain.shortName || chain.chain,
    type: chainType,
    testnet: chain.testnet || false,
    rpcUrl: rpcUrl,
    explorerUrl: explorerUrl,
    currencySymbol: chain.nativeCurrency.symbol,
    currencyName: chain.nativeCurrency.name,
    currencyDecimals: chain.nativeCurrency.decimals,
    blockTimeInSeconds: blockTimeInSeconds,
    blockExplorerTxLink: blockExplorerTxLink,
    blockExplorerAddressLink: blockExplorerAddressLink
  };
}

/**
 * Process and filter chains
 * @param excludeAPIKeys Remove chains with API key placeholders
 * @param excludeLocalhost Remove chains with localhost RPC URLs
 */
export function processChains(
  chains: ChainIdNetworkChain[], 
  excludeAPIKeys = true,
  excludeLocalhost = true
): ChainInfo[] {
  return chains
    .filter(chain => {
      // Filter out chains with no RPC endpoints
      if (!chain.rpc || chain.rpc.length === 0) return false;
      
      // Filter out chains with localhost URLs if requested
      if (excludeLocalhost && 
          chain.rpc.every(url => 
            url.includes('localhost') || 
            url.includes('127.0.0.1')
          )) {
        return false;
      }
      
      // Filter out chains that require API keys if requested
      if (excludeAPIKeys && 
          chain.rpc.every(url => 
            url.includes('${') || 
            url.includes('$API_KEY') ||
            url.includes('$INFURA') ||
            url.includes('$ALCHEMY')
          )) {
        return false;
      }
      
      return true;
    })
    .map(convertToChainInfo);
}

/**
 * Fetch and process chain data to be used in the application
 */
export async function importChains(
  excludeAPIKeys = true, 
  excludeLocalhost = true
): Promise<Record<number, ChainInfo>> {
  const chainData = await fetchChainData();
  const processedChains = processChains(chainData, excludeAPIKeys, excludeLocalhost);
  
  // Convert to Record<number, ChainInfo> format used by our application
  return processedChains.reduce((acc, chain) => {
    acc[chain.id] = chain;
    return acc;
  }, {} as Record<number, ChainInfo>);
}