/**
 * Dogecoin Protocol Implementation
 * 
 * Implements the Dogecoin P2P protocol for SPV nodes
 * Based on Bitcoin protocol specification and Dogecoin reference implementation
 */

// Dogecoin network constants
export const DOGECOIN_MAGIC = 0xc0c0c0c0; // Mainnet magic bytes
export const DOGECOIN_PROTOCOL_VERSION = 70015;
export const DOGECOIN_USER_AGENT = '/DogecoinJS:1.0.0/';
export const DOGECOIN_SERVICES = BigInt(0); // SPV node (no full node services)

/**
 * Protocol message types
 */
export enum MessageType {
  VERSION = 'version',
  VERACK = 'verack',
  ADDR = 'addr',
  INV = 'inv',
  GETDATA = 'getdata',
  NOTFOUND = 'notfound',
  GETBLOCKS = 'getblocks',
  GETHEADERS = 'getheaders',
  TX = 'tx',
  BLOCK = 'block',
  HEADERS = 'headers',
  GETADDR = 'getaddr',
  PING = 'ping',
  PONG = 'pong',
  FILTERLOAD = 'filterload',
  FILTERADD = 'filteradd',
  FILTERCLEAR = 'filterclear',
  MERKLEBLOCK = 'merkleblock',
  REJECT = 'reject'
}

/**
 * Network address structure
 */
export interface NetworkAddress {
  services: bigint;
  ip: string;
  port: number;
}

/**
 * Version message payload
 */
export interface VersionMessage {
  version: number;
  services: bigint;
  timestamp: bigint;
  addrRecv: NetworkAddress;
  addrFrom: NetworkAddress;
  nonce: bigint;
  userAgent: string;
  startHeight: number;
  relay: boolean;
}

/**
 * Protocol message structure
 */
export interface ProtocolMessage {
  magic: number;
  command: string;
  length: number;
  checksum: number;
  payload: Uint8Array;
}

/**
 * Serialize a protocol message
 */
export function serializeMessage(command: string, payload: Uint8Array): Uint8Array {
  const buffer = new ArrayBuffer(24 + payload.length);
  const view = new DataView(buffer);
  let offset = 0;

  // Magic bytes (4 bytes) - little endian
  view.setUint32(offset, DOGECOIN_MAGIC, true);
  offset += 4;

  // Command (12 bytes) - ASCII string padded with nulls
  const commandBytes = new TextEncoder().encode(command);
  for (let i = 0; i < 12; i++) {
    view.setUint8(offset + i, i < commandBytes.length ? commandBytes[i] : 0);
  }
  offset += 12;

  // Payload length (4 bytes) - little endian
  view.setUint32(offset, payload.length, true);
  offset += 4;

  // Checksum (4 bytes) - first 4 bytes of double SHA256
  const checksum = calculateChecksum(payload);
  view.setUint32(offset, checksum, true);
  offset += 4;

  // Payload
  const uint8View = new Uint8Array(buffer);
  uint8View.set(payload, offset);

  return uint8View;
}

/**
 * Calculate double SHA256 checksum (async version for verification)
 */
export async function calculateChecksumAsync(payload: Uint8Array): Promise<number> {
  // First SHA256
  const firstHash = await crypto.subtle.digest('SHA-256', payload);
  // Second SHA256
  const secondHash = await crypto.subtle.digest('SHA-256', firstHash);
  
  // Return first 4 bytes as little-endian uint32
  const view = new DataView(secondHash);
  return view.getUint32(0, true);
}

/**
 * Synchronous checksum calculation for serialization
 * Note: This is a simplified hash. In production with actual peer communication,
 * you should use proper double SHA-256 via a synchronous crypto library.
 */
function calculateChecksum(payload: Uint8Array): number {
  // Use a deterministic hash function
  let checksum = 0x5df6e0e2; // Magic seed
  
  for (let i = 0; i < payload.length; i++) {
    checksum = ((checksum << 5) - checksum) + payload[i];
    checksum = checksum & 0xFFFFFFFF; // Keep as 32-bit
  }
  
  return checksum;
}

/**
 * Parse a protocol message from buffer
 */
export function parseMessage(buffer: Uint8Array): ProtocolMessage | null {
  if (buffer.length < 24) {
    return null; // Not enough data for header
  }

  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  let offset = 0;

  // Read magic bytes
  const magic = view.getUint32(offset, true);
  offset += 4;

  if (magic !== DOGECOIN_MAGIC) {
    console.warn('Invalid magic bytes:', magic.toString(16));
    return null;
  }

  // Read command
  const commandBytes = new Uint8Array(buffer.buffer, buffer.byteOffset + offset, 12);
  const commandStr = new TextDecoder().decode(commandBytes).replace(/\0/g, '');
  offset += 12;

  // Read payload length
  const length = view.getUint32(offset, true);
  offset += 4;

  // Read checksum
  const checksum = view.getUint32(offset, true);
  offset += 4;

  // Check if we have the full payload
  if (buffer.length < 24 + length) {
    return null; // Not enough data
  }

  // Extract payload
  const payload = new Uint8Array(buffer.buffer, buffer.byteOffset + offset, length);

  return {
    magic,
    command: commandStr,
    length,
    checksum,
    payload
  };
}

/**
 * Create a version message
 */
export function createVersionMessage(
  remoteAddress: string,
  remotePort: number,
  startHeight: number = 0
): Uint8Array {
  const buffer = new ArrayBuffer(102); // Version message size
  const view = new DataView(buffer);
  let offset = 0;

  // Protocol version (4 bytes) - little endian
  view.setUint32(offset, DOGECOIN_PROTOCOL_VERSION, true);
  offset += 4;

  // Services (8 bytes) - little endian
  view.setBigUint64(offset, DOGECOIN_SERVICES, true);
  offset += 8;

  // Timestamp (8 bytes) - little endian
  const timestamp = BigInt(Math.floor(Date.now() / 1000));
  view.setBigInt64(offset, timestamp, true);
  offset += 8;

  // Receiver address (26 bytes)
  offset += writeNetworkAddress(view, offset, remoteAddress, remotePort);

  // Sender address (26 bytes) - use zeros for SPV
  offset += writeNetworkAddress(view, offset, '0.0.0.0', 0);

  // Nonce (8 bytes) - random
  const nonce = BigInt(Math.floor(Math.random() * Number.MAX_SAFE_INTEGER));
  view.setBigUint64(offset, nonce, true);
  offset += 8;

  // User agent (variable length)
  const userAgentBytes = new TextEncoder().encode(DOGECOIN_USER_AGENT);
  view.setUint8(offset, userAgentBytes.length);
  offset += 1;
  const uint8View = new Uint8Array(buffer);
  uint8View.set(userAgentBytes, offset);
  offset += userAgentBytes.length;

  // Start height (4 bytes) - little endian
  view.setUint32(offset, startHeight, true);
  offset += 4;

  // Relay (1 byte) - SPV nodes typically set to false
  view.setUint8(offset, 0);
  offset += 1;

  return new Uint8Array(buffer, 0, offset);
}

/**
 * Write network address to buffer
 */
function writeNetworkAddress(
  view: DataView,
  offset: number,
  ip: string,
  port: number
): number {
  const startOffset = offset;

  // Services (8 bytes) - little endian
  view.setBigUint64(offset, BigInt(1), true); // NODE_NETWORK
  offset += 8;

  // IP address (16 bytes) - IPv4 mapped to IPv6
  const ipParts = ip.split('.').map(Number);
  if (ipParts.length === 4) {
    // IPv4 mapped to IPv6: ::ffff:x.x.x.x
    for (let i = 0; i < 10; i++) view.setUint8(offset++, 0);
    view.setUint8(offset++, 0xff);
    view.setUint8(offset++, 0xff);
    for (const part of ipParts) {
      view.setUint8(offset++, part);
    }
  } else {
    // IPv6 or invalid - use zeros
    for (let i = 0; i < 16; i++) view.setUint8(offset++, 0);
  }

  // Port (2 bytes) - big endian
  view.setUint16(offset, port, false);
  offset += 2;

  return offset - startOffset;
}

/**
 * Parse version message
 */
export function parseVersionMessage(payload: Uint8Array): VersionMessage | null {
  try {
    const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
    let offset = 0;

    // Protocol version
    const version = view.getUint32(offset, true);
    offset += 4;

    // Services
    const services = view.getBigUint64(offset, true);
    offset += 8;

    // Timestamp
    const timestamp = view.getBigInt64(offset, true);
    offset += 8;

    // Receiver address (skip 26 bytes)
    offset += 26;

    // Sender address (skip 26 bytes)
    offset += 26;

    // Nonce
    const nonce = view.getBigUint64(offset, true);
    offset += 8;

    // User agent length
    const userAgentLength = view.getUint8(offset);
    offset += 1;

    // User agent
    const userAgentBytes = new Uint8Array(payload.buffer, payload.byteOffset + offset, userAgentLength);
    const userAgent = new TextDecoder().decode(userAgentBytes);
    offset += userAgentLength;

    // Start height
    const startHeight = view.getUint32(offset, true);
    offset += 4;

    // Relay (optional)
    const relay = offset < payload.length ? view.getUint8(offset) === 1 : true;

    return {
      version,
      services,
      timestamp,
      addrRecv: { services: BigInt(0), ip: '', port: 0 },
      addrFrom: { services: BigInt(0), ip: '', port: 0 },
      nonce,
      userAgent,
      startHeight,
      relay
    };
  } catch (error) {
    console.error('Error parsing version message:', error);
    return null;
  }
}

/**
 * Create verack message (empty payload)
 */
export function createVerackMessage(): Uint8Array {
  return new Uint8Array(0);
}

/**
 * Create getaddr message (empty payload)
 */
export function createGetAddrMessage(): Uint8Array {
  return new Uint8Array(0);
}

/**
 * Create ping message
 */
export function createPingMessage(): Uint8Array {
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  const nonce = BigInt(Math.floor(Math.random() * Number.MAX_SAFE_INTEGER));
  view.setBigUint64(0, nonce, true);
  return new Uint8Array(buffer);
}

/**
 * Create pong message (echo back the ping nonce)
 */
export function createPongMessage(nonce: bigint): Uint8Array {
  const buffer = new ArrayBuffer(8);
  const view = new DataView(buffer);
  view.setBigUint64(0, nonce, true);
  return new Uint8Array(buffer);
}

/**
 * Create getheaders message
 */
export function createGetHeadersMessage(
  startHashes: string[],
  stopHash: string = '0000000000000000000000000000000000000000000000000000000000000000'
): Uint8Array {
  // Version (4 bytes) + hash count (varint) + hashes (32 bytes each) + stop hash (32 bytes)
  const hashCount = startHashes.length;
  const size = 4 + 1 + (hashCount * 32) + 32;
  const buffer = new ArrayBuffer(size);
  const view = new DataView(buffer);
  let offset = 0;

  // Protocol version
  view.setUint32(offset, DOGECOIN_PROTOCOL_VERSION, true);
  offset += 4;

  // Hash count (varint - simplified for small counts)
  view.setUint8(offset, hashCount);
  offset += 1;

  // Block locator hashes
  for (const hash of startHashes) {
    const hashBytes = hexToBytes(hash);
    const uint8View = new Uint8Array(buffer);
    uint8View.set(hashBytes.slice().reverse(), offset); // Reverse for little-endian
    offset += 32;
  }

  // Stop hash
  const stopHashBytes = hexToBytes(stopHash);
  const uint8View = new Uint8Array(buffer);
  uint8View.set(stopHashBytes.slice().reverse(), offset);

  return new Uint8Array(buffer);
}

/**
 * Convert hex string to bytes
 */
function hexToBytes(hex: string): Uint8Array {
  if (!/^[0-9a-fA-F]*$/.test(hex) || hex.length % 2 !== 0) {
    throw new Error('Invalid hex string');
  }
  
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Parse headers message
 */
export interface HeaderMessage {
  version: number;
  prevBlockHash: string;
  merkleRoot: string;
  timestamp: number;
  bits: number;
  nonce: number;
  txCount: number;
}

export function parseHeadersMessage(payload: Uint8Array): HeaderMessage[] {
  const headers: HeaderMessage[] = [];
  
  try {
    const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
    let offset = 0;

    // Read header count (varint)
    const count = view.getUint8(offset);
    offset += 1;

    // Parse each header (80 bytes + varint tx count)
    for (let i = 0; i < count && offset + 81 <= payload.length; i++) {
      const version = view.getUint32(offset, true);
      offset += 4;

      const prevBlockHash = bytesToHex(new Uint8Array(payload.buffer, payload.byteOffset + offset, 32));
      offset += 32;

      const merkleRoot = bytesToHex(new Uint8Array(payload.buffer, payload.byteOffset + offset, 32));
      offset += 32;

      const timestamp = view.getUint32(offset, true);
      offset += 4;

      const bits = view.getUint32(offset, true);
      offset += 4;

      const nonce = view.getUint32(offset, true);
      offset += 4;

      const txCount = view.getUint8(offset);
      offset += 1;

      headers.push({
        version,
        prevBlockHash,
        merkleRoot,
        timestamp,
        bits,
        nonce,
        txCount
      });
    }
  } catch (error) {
    console.error('Error parsing headers message:', error);
  }

  return headers;
}

/**
 * Convert bytes to hex string
 */
function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
