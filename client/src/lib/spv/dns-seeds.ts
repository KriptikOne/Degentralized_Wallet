/**
 * DNS Seeds for Dogecoin Network Peer Discovery
 * 
 * DNS seeds are used to discover initial peers for the SPV node.
 * These seeds return A records with IP addresses of active Dogecoin nodes.
 */

export const DOGECOIN_DNS_SEEDS = [
  'seed.dogecoin.com',
  'seed.multidoge.org',
  'seed2.multidoge.org',
  'seed.doger.dogecoin.com',
] as const;

/**
 * Hardcoded peer addresses as fallback when DNS resolution fails
 * Format: "ip:port"
 */
export const DOGECOIN_FALLBACK_PEERS = [
  '54.225.108.215:22556',
  '98.115.147.74:22556',
  '162.218.239.6:22556',
  '185.194.140.60:22556',
] as const;

/**
 * Default Dogecoin network port
 */
export const DOGECOIN_DEFAULT_PORT = 22556;

/**
 * Maximum number of peers to maintain connections with
 */
export const MAX_PEER_CONNECTIONS = 8;

/**
 * Minimum number of peers required for reliable operation
 */
export const MIN_PEER_CONNECTIONS = 3;

/**
 * Peer discovery interface
 */
export interface PeerAddress {
  ip: string;
  port: number;
  lastSeen?: number;
  isReliable?: boolean;
}

/**
 * Discover peers from DNS seeds via backend proxy
 * (Browsers cannot make raw DNS queries due to CORS)
 */
export async function discoverPeersFromDNS(): Promise<PeerAddress[]> {
  try {
    const response = await fetch('/api/blockchain/dns-seeds');
    if (!response.ok) {
      throw new Error('Failed to discover peers from DNS');
    }
    const data = await response.json();
    return data.peers || [];
  } catch (error) {
    console.error('DNS peer discovery failed:', error);
    return getFallbackPeers();
  }
}

/**
 * Get fallback peers when DNS discovery fails
 */
export function getFallbackPeers(): PeerAddress[] {
  return DOGECOIN_FALLBACK_PEERS.map(peer => {
    const [ip, portStr] = peer.split(':');
    return {
      ip,
      port: parseInt(portStr, 10),
      isReliable: true,
      lastSeen: Date.now(),
    };
  });
}

/**
 * Store discovered peers in localStorage for future use
 */
export function cachePeers(peers: PeerAddress[]): void {
  try {
    localStorage.setItem('spv_cached_peers', JSON.stringify(peers));
    localStorage.setItem('spv_cached_peers_timestamp', Date.now().toString());
  } catch (error) {
    console.error('Failed to cache peers:', error);
  }
}

/**
 * Load previously discovered peers from cache
 * Returns peers that were seen in the last 24 hours
 */
export function loadCachedPeers(): PeerAddress[] {
  try {
    const cachedPeers = localStorage.getItem('spv_cached_peers');
    const timestamp = localStorage.getItem('spv_cached_peers_timestamp');
    
    if (!cachedPeers || !timestamp) {
      return [];
    }
    
    const age = Date.now() - parseInt(timestamp, 10);
    const MAX_AGE = 24 * 60 * 60 * 1000; // 24 hours
    
    if (age > MAX_AGE) {
      return [];
    }
    
    return JSON.parse(cachedPeers);
  } catch (error) {
    console.error('Failed to load cached peers:', error);
    return [];
  }
}

/**
 * Get a list of peers from all available sources
 * Priority: cached > DNS > fallback
 */
export async function discoverPeers(): Promise<PeerAddress[]> {
  // Try cached peers first
  const cachedPeers = loadCachedPeers();
  if (cachedPeers.length >= MIN_PEER_CONNECTIONS) {
    return cachedPeers;
  }
  
  // Try DNS discovery
  const dnsPeers = await discoverPeersFromDNS();
  if (dnsPeers.length >= MIN_PEER_CONNECTIONS) {
    cachePeers(dnsPeers);
    return dnsPeers;
  }
  
  // Fall back to hardcoded peers
  const fallbackPeers = getFallbackPeers();
  return [...cachedPeers, ...dnsPeers, ...fallbackPeers].slice(0, MAX_PEER_CONNECTIONS);
}
