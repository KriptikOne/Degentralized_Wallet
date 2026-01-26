# SPV Node DNS Seed Configuration & Peer Discovery

## Overview

This document details the DNS seed configuration and peer discovery mechanism for the Degentralized Wallet's SPV (Simplified Payment Verification) node implementation.

---

## DNS Seeds

### What are DNS Seeds?

DNS seeds are special domain names that resolve to IP addresses of active Dogecoin nodes. They provide a decentralized way to discover peers on the Dogecoin network without relying on hardcoded IP addresses.

### Configured DNS Seeds

The SPV node uses the following DNS seeds for peer discovery:

```typescript
const DOGECOIN_DNS_SEEDS = [
  'seed.multidoge.org',      // Primary MultiDoge seed
  'seed2.multidoge.org',     // Secondary MultiDoge seed
  'seed.dogecoin.com',       // Official Dogecoin seed
  'seed.doger.dogecoin.com', // Doger Dogecoin seed
];
```

### DNS Seed Characteristics

| DNS Seed | Provider | Reliability | Notes |
|----------|----------|-------------|-------|
| seed.multidoge.org | MultiDoge Project | High | Primary discovery source |
| seed2.multidoge.org | MultiDoge Project | High | Backup for primary |
| seed.dogecoin.com | Dogecoin Core | High | Official seed |
| seed.doger.dogecoin.com | Dogecoin Community | Medium | Community-maintained |

---

## Fallback Peer Addresses

In case DNS seed resolution fails, the SPV node uses hardcoded fallback peer addresses:

```typescript
const DOGECOIN_FALLBACK_PEERS = [
  '54.225.108.215:22556',  // US East
  '98.115.147.74:22556',   // US West
  '162.218.239.6:22556',   // Europe
  '185.194.140.60:22556',  // Asia
];
```

### Fallback Peer Selection Criteria

- **Geographic Distribution**: Peers located in different regions
- **Reliability**: Known stable nodes with high uptime
- **Service Flags**: Full node support with NETWORK service flag
- **Version**: Running recent Dogecoin Core versions

---

## Network Parameters

### Default Port
```typescript
const DOGECOIN_DEFAULT_PORT = 22556;
```

The Dogecoin mainnet uses port **22556** for P2P communication.

### Connection Limits
```typescript
const MAX_PEER_CONNECTIONS = 8;  // Maximum concurrent connections
const MIN_PEER_CONNECTIONS = 3;  // Minimum required for reliable operation
```

**Rationale**:
- **Max 8 connections**: Balances network participation with resource usage
- **Min 3 connections**: Ensures redundancy and network reliability

---

## Peer Discovery Process

### Discovery Flow

```
1. Check Cache
   └─> Cached peers exist & fresh? 
       ├─> YES: Use cached peers
       └─> NO: Continue to DNS

2. DNS Resolution
   └─> Query each DNS seed
       ├─> Success: Add peers to list
       └─> Failure: Try next seed

3. Fallback Peers
   └─> DNS failed completely?
       └─> YES: Use hardcoded fallback peers

4. Peer Selection
   └─> Sort by reliability & freshness
       └─> Select up to MAX_PEER_CONNECTIONS

5. Cache Results
   └─> Store discovered peers with timestamp
```

### Implementation Details

#### Frontend Discovery (`client/src/lib/spv/dns-seeds.ts`)

```typescript
/**
 * Discover peers from all available sources
 * Priority: cached > DNS > fallback
 */
export async function discoverPeers(): Promise<PeerAddress[]> {
  // 1. Try cached peers first (24-hour TTL)
  const cachedPeers = loadCachedPeers();
  if (cachedPeers.length >= MIN_PEER_CONNECTIONS) {
    return cachedPeers;
  }
  
  // 2. Try DNS discovery via backend
  const dnsPeers = await discoverPeersFromDNS();
  if (dnsPeers.length >= MIN_PEER_CONNECTIONS) {
    cachePeers(dnsPeers);
    return dnsPeers;
  }
  
  // 3. Fall back to hardcoded peers
  const fallbackPeers = getFallbackPeers();
  return [...cachedPeers, ...dnsPeers, ...fallbackPeers]
    .slice(0, MAX_PEER_CONNECTIONS);
}
```

#### Backend DNS Resolution (`server/routes.ts`)

```typescript
/**
 * DNS Seed Resolver Endpoint
 * GET /api/blockchain/dns-seeds
 */
app.get("/api/blockchain/dns-seeds", async (_req, res) => {
  const dns = await import('dns');
  const { promisify } = await import('util');
  const resolve4 = promisify(dns.resolve4);
  
  const peers: PeerAddress[] = [];
  
  // Resolve each DNS seed
  for (const seed of DNS_SEEDS) {
    try {
      const addresses = await resolve4(seed);
      for (const ip of addresses) {
        peers.push({
          ip,
          port: DOGECOIN_PORT,
          lastSeen: Date.now(),
          isReliable: true,
        });
      }
    } catch (error) {
      console.error(`Failed to resolve ${seed}:`, error);
      // Continue with next seed
    }
  }
  
  return res.json({ peers, count: peers.length });
});
```

---

## Peer Caching Strategy

### Cache Storage

Peers are cached in browser `localStorage` to reduce DNS queries and improve startup time.

```typescript
interface CachedPeerData {
  peers: PeerAddress[];
  timestamp: number;
}
```

### Cache Parameters

| Parameter | Value | Reason |
|-----------|-------|--------|
| TTL (Time To Live) | 24 hours | Balance freshness vs DNS load |
| Storage Key | `spv_cached_peers` | Namespaced for SPV node |
| Timestamp Key | `spv_cached_peers_timestamp` | Track cache age |

### Cache Invalidation

Cache is invalidated when:
1. **Age exceeds TTL**: Older than 24 hours
2. **Manual reset**: User resets SPV node
3. **Peer count too low**: Less than MIN_PEER_CONNECTIONS

---

## Peer Address Structure

### PeerAddress Interface

```typescript
interface PeerAddress {
  ip: string;           // IPv4 or IPv6 address
  port: number;         // Port number (default: 22556)
  lastSeen?: number;    // Timestamp of last successful connection
  isReliable?: boolean; // Known good peer flag
}
```

### Example Peer Objects

```json
{
  "ip": "54.225.108.215",
  "port": 22556,
  "lastSeen": 1706227765000,
  "isReliable": true
}
```

---

## DNS Resolution Technical Details

### Why Backend DNS Resolution?

**Browser Limitation**: Browsers cannot perform raw DNS queries due to CORS (Cross-Origin Resource Sharing) security policies.

**Solution**: Backend proxy resolves DNS seeds and returns IP addresses to the frontend.

### DNS Query Process

1. **Frontend Request**: `fetch('/api/blockchain/dns-seeds')`
2. **Backend Resolution**: Node.js `dns.resolve4()` for each seed
3. **Response**: JSON array of peer IP addresses
4. **Frontend Cache**: Store results in localStorage

### Error Handling

```typescript
// Graceful degradation on DNS failure
try {
  const dnsPeers = await discoverPeersFromDNS();
} catch (error) {
  console.error('DNS discovery failed:', error);
  // Fall back to hardcoded peers
  return getFallbackPeers();
}
```

---

## Cross-Reference: dogecoin-wallet Implementation

### Comparison with Reference Implementation

The Android dogecoin-wallet uses similar DNS seeds:

**dogecoin-wallet (Java)**:
```java
private static final String[] DNS_SEEDS = {
    "seed.multidoge.org",
    "seed2.multidoge.org"
};
```

**Our Implementation (TypeScript)**:
```typescript
const DOGECOIN_DNS_SEEDS = [
  'seed.multidoge.org',
  'seed2.multidoge.org',
  'seed.dogecoin.com',
  'seed.doger.dogecoin.com',
];
```

**Key Differences**:
1. **More Seeds**: We added 2 additional seeds for redundancy
2. **Browser-Compatible**: Backend proxy for DNS resolution
3. **Caching**: 24-hour localStorage cache (Android uses persistent storage)
4. **Fallback**: Hardcoded peers as last resort

---

## Testing & Monitoring

### Testing DNS Resolution

```bash
# Test DNS seed resolution manually
dig +short seed.multidoge.org
nslookup seed.dogecoin.com

# Test backend endpoint
curl http://localhost:5000/api/blockchain/dns-seeds
```

### Expected Output

```json
{
  "peers": [
    {"ip": "192.0.2.1", "port": 22556, "lastSeen": 1706227765000, "isReliable": true},
    {"ip": "192.0.2.2", "port": 22556, "lastSeen": 1706227765000, "isReliable": true},
    ...
  ],
  "count": 15
}
```

### Monitoring Peer Discovery

The SPV node UI displays peer discovery status:
- **Peers Connected**: Real-time count
- **Discovery Status**: DNS success/failure
- **Cache Status**: Age of cached peers

---

## Troubleshooting

### Common Issues

#### 1. No Peers Discovered

**Symptoms**:
- Peer count shows 0
- DNS resolution fails
- Fallback peers not loading

**Solutions**:
- Check network connectivity
- Verify backend is running (`/api/blockchain/dns-seeds`)
- Check browser console for errors
- Clear localStorage and retry
- Fallback peers should load automatically

#### 2. Slow Peer Discovery

**Symptoms**:
- Discovery takes >10 seconds
- Multiple DNS timeouts

**Solutions**:
- DNS seeds may be slow/unresponsive
- Increase DNS timeout (default: 5 seconds)
- Use cached peers if available
- Add more fallback peers

#### 3. Cached Peers Not Loading

**Symptoms**:
- Fresh DNS query every time
- Cache timestamp not updating

**Solutions**:
- Check localStorage quota
- Verify cache key names
- Check browser privacy settings
- Test cache functions in console

---

## Security Considerations

### DNS Spoofing

**Risk**: Attacker could spoof DNS responses to direct users to malicious nodes.

**Mitigation**:
1. **Multiple Seeds**: Query multiple DNS seeds
2. **Fallback Peers**: Hardcoded trusted peers
3. **Peer Verification**: Verify node version and services
4. **Timeout Limits**: Prevent DNS hijacking delays

### Privacy

**DNS Queries**: DNS resolution reveals interest in Dogecoin to ISP/DNS provider.

**Mitigation**:
1. **Backend Proxy**: Hide client IP from DNS provider
2. **Cache**: Reduce DNS query frequency
3. **DoH/DoT**: Consider DNS-over-HTTPS in future

### Peer Trust

**Risk**: Discovered peers could be malicious.

**Mitigation**:
1. **Merkle Proofs**: Verify all transactions cryptographically
2. **Multiple Peers**: Cross-check data from multiple sources
3. **Checkpoints**: Start from trusted checkpoint blocks
4. **Proof-of-Work**: Verify blockchain difficulty

---

## Future Enhancements

### Planned Improvements

1. **Peer Scoring**: Track peer reliability and latency
2. **Geographic Preference**: Prioritize nearby peers
3. **IPv6 Support**: Add AAAA record resolution
4. **DNS-over-HTTPS**: Enhanced privacy
5. **Peer Sharing**: Exchange peer lists with connected nodes
6. **Bloom Filter Coordination**: Coordinate filtering with peers

### Configuration Options

Future versions may allow users to:
- Add custom DNS seeds
- Add custom fallback peers
- Adjust connection limits
- Configure cache TTL
- Enable/disable DNS discovery

---

## API Reference

### Frontend Functions

#### `discoverPeers(): Promise<PeerAddress[]>`
Main peer discovery function. Returns array of peers.

#### `discoverPeersFromDNS(): Promise<PeerAddress[]>`
Queries backend DNS endpoint. Returns DNS-resolved peers.

#### `getFallbackPeers(): PeerAddress[]`
Returns hardcoded fallback peers.

#### `cachePeers(peers: PeerAddress[]): void`
Stores peers in localStorage with timestamp.

#### `loadCachedPeers(): PeerAddress[]`
Loads cached peers if fresh (< 24 hours old).

### Backend Endpoints

#### `GET /api/blockchain/dns-seeds`
Resolves all DNS seeds and returns peer list.

**Response**:
```json
{
  "peers": PeerAddress[],
  "count": number,
  "timestamp": number
}
```

---

## Best Practices

### For Developers

1. **Always Use DNS First**: Try DNS before fallback peers
2. **Cache Aggressively**: Reduce DNS load and improve performance
3. **Handle Failures Gracefully**: Never block on DNS resolution
4. **Log Discovery**: Track which method provided peers
5. **Test Offline**: Ensure fallback peers work

### For Node Operators

1. **Maintain DNS Seeds**: Keep DNS records up to date
2. **Monitor Availability**: Ensure high uptime
3. **Update IP Addresses**: Rotate when nodes change
4. **Support IPv6**: Enable dual-stack where possible

---

## Related Documentation

- [SPV_IMPLEMENTATION_SUMMARY.md](./SPV_IMPLEMENTATION_SUMMARY.md) - Overall SPV implementation
- [ARCHITECTURE.md](./ARCHITECTURE.md) - System architecture
- [CHANGELOG.md](./CHANGELOG.md) - Version history

---

## References

### Dogecoin Resources
- [Dogecoin Core](https://github.com/dogecoin/dogecoin) - Official implementation
- [MultiDoge](https://github.com/langerhans/multidoge) - SPV wallet reference
- [libdohj](https://github.com/dogecoin/libdohj) - Dogecoin Java library

### Bitcoin Resources (Compatible)
- [BIP37](https://github.com/bitcoin/bips/blob/master/bip-0037.mediawiki) - Connection Bloom Filtering
- [Bitcoin Developer Guide](https://developer.bitcoin.org/devguide/) - P2P network
- [bitcoinj](https://bitcoinj.org/) - Java SPV library

---

**Last Updated**: January 26, 2026  
**Version**: 1.0  
**Maintainer**: Degentralized Wallet Development Team

---

*Much discovery. Very peers. Wow!* 🐕🔍
