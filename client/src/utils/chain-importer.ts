/**
 * Chain Importer Utility
 * 
 * This utility fetches and processes blockchain network data from chainid.network
 * and transforms it into the format used by our application.
 */

import { 
  ChainInfo,
  ChainType,
  STATIC_CHAINS
} from "@/constants/chain.constants";

/**
 * Interface matching the structure of chains from chainid.network
 */
export interface ChainIdNetworkChain {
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
    const response = await fetch("https://chainid.network/chains.json");
    
    if (!response.ok) {
      throw new Error(`Error fetching chain data: ${response.statusText}`);
    }
    
    const data: ChainIdNetworkChain[] = await response.json();
    return data;
  } catch (error) {
    console.error("Failed to fetch chain data:", error);
    return [];
  }
}

/**
 * Convert chainid.network format to our application's ChainInfo format
 */
export function convertToChainInfo(chain: ChainIdNetworkChain): ChainInfo {
  // Determine the chain type based on the chain's name or other properties
  let chainType: ChainType;
  const chainNameLower = chain.name.toLowerCase();
  
  if (chainNameLower.includes("dogecoin") || chainNameLower.includes("doge")) {
    chainType = ChainType.DOGECOIN;
  } else if (chainNameLower.includes("bitcoin") || chainNameLower.includes("btc")) {
    chainType = ChainType.BITCOIN;
  } else if (chainNameLower.includes("cosmos") || chainNameLower.includes("ibc")) {
    chainType = ChainType.COSMOS;
  } else if (chainNameLower.includes("zkevm") || chain.chain.toLowerCase().includes("zkevm")) {
    chainType = ChainType.ZKEVM;
  } else {
    // Default to EVM for most chains
    chainType = ChainType.EVM;
  }
  
  // Get the first valid RPC URL (without placeholders like ${INFURA_API_KEY})
  const validRpcUrl = chain.rpc
    .filter(url => !url.includes("${") && !url.includes("localhost"))
    .shift() || chain.rpc[0] || "";
  
  // Get the first explorer URL or use the infoURL as fallback
  const explorer = chain.explorers && chain.explorers.length > 0
    ? chain.explorers[0].url
    : chain.infoURL;
  
  return {
    id: chain.chainId,
    name: chain.name,
    shortName: chain.shortName,
    type: chainType,
    testnet: chain.testnet || false,
    rpcUrl: validRpcUrl,
    explorerUrl: explorer,
    currencySymbol: chain.nativeCurrency.symbol,
    currencyName: chain.nativeCurrency.name,
    currencyDecimals: chain.nativeCurrency.decimals,
    blockTimeInSeconds: 15, // Default block time if not available
    blockExplorerTxLink: explorer + "/tx/$hash",
    blockExplorerAddressLink: explorer + "/address/$address"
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
      // Skip chains with invalid or empty RPC URLs
      if (!chain.rpc || chain.rpc.length === 0) return false;
      
      // Skip chains that require API keys if excludeAPIKeys is true
      if (excludeAPIKeys && chain.rpc.every(url => url.includes("${"))) return false;
      
      // Skip localhost chains if excludeLocalhost is true
      if (excludeLocalhost && chain.rpc.every(url => url.includes("localhost") || url.includes("127.0.0.1"))) return false;
      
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
  try {
    // Fetch chains from chainid.network
    const chainData = await fetchChainData();
    
    // Process and convert to our format
    const processedChains = processChains(chainData, excludeAPIKeys, excludeLocalhost);
    
    // Categorize chains - prioritize Dogecoin chains
    const dogechains: ChainInfo[] = [];
    const otherChains: ChainInfo[] = [];
    
    processedChains.forEach(chain => {
      // Check if it's a Dogecoin chain by name or other properties
      if (
        chain.name.toLowerCase().includes("doge") || 
        chain.shortName.toLowerCase().includes("doge") ||
        chain.currencySymbol.toLowerCase().includes("doge") ||
        chain.type === ChainType.DOGECOIN
      ) {
        dogechains.push(chain);
      } else {
        otherChains.push(chain);
      }
    });
    
    // Log how many Dogecoin chains we found
    console.log(`Found ${dogechains.length} Dogecoin chains from chainid.network`);
    
    // Convert to a record object with chain IDs as keys
    const chainRecord: Record<number, ChainInfo> = {};
    
    // Add all chains, with Dogecoin chains getting precedence in case of ID conflicts
    [...otherChains, ...dogechains].forEach(chain => {
      chainRecord[chain.id] = chain;
    });
    
    // Merge with our static chains, prioritizing our static definitions
    return { ...chainRecord, ...STATIC_CHAINS };
  } catch (error) {
    console.error("Error importing chains:", error);
    // Fall back to static chains if import fails
    return { ...STATIC_CHAINS };
  }
}