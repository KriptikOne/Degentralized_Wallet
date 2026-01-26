/**
 * Peer Manager for SPV Node
 * 
 * Manages connections to Dogecoin peers via WebSocket proxy
 */

import {
  serializeMessage,
  parseMessage,
  createVersionMessage,
  createVerackMessage,
  createGetAddrMessage,
  createPingMessage,
  createPongMessage,
  createGetHeadersMessage,
  parseVersionMessage,
  parseHeadersMessage,
  MessageType,
  type VersionMessage,
  type HeaderMessage
} from './dogecoin-protocol';

// Maximum buffer size to prevent memory exhaustion (10MB)
const MAX_BUFFER_SIZE = 10 * 1024 * 1024;

/**
 * Peer connection state
 */
export enum PeerState {
  DISCONNECTED = 'disconnected',
  CONNECTING = 'connecting',
  CONNECTED = 'connected',
  HANDSHAKING = 'handshaking',
  READY = 'ready',
  ERROR = 'error'
}

/**
 * Peer information
 */
export interface PeerInfo {
  id: string;
  address: string;
  port: number;
  state: PeerState;
  version?: number;
  userAgent?: string;
  startHeight?: number;
  services?: bigint;
  lastSeen: number;
  latency: number;
}

/**
 * Event types for peer manager
 */
export type PeerEventHandler = {
  onPeerConnected?: (peer: PeerInfo) => void;
  onPeerDisconnected?: (peer: PeerInfo) => void;
  onPeerReady?: (peer: PeerInfo) => void;
  onPeerError?: (peer: PeerInfo, error: string) => void;
  onHeadersReceived?: (peer: PeerInfo, headers: HeaderMessage[]) => void;
  onMessage?: (peer: PeerInfo, command: string, payload: Uint8Array) => void;
};

/**
 * Peer connection wrapper
 */
class PeerConnection {
  private ws: WebSocket | null = null;
  private messageBuffer: Uint8Array = new Uint8Array(0);
  private pingInterval: number | null = null;
  
  constructor(
    public info: PeerInfo,
    private proxyUrl: string,
    private handlers: PeerEventHandler
  ) {}

  /**
   * Connect to peer via WebSocket proxy
   */
  async connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.info.state = PeerState.CONNECTING;
        
        // Connect to P2P proxy server
        this.ws = new WebSocket(this.proxyUrl);
        
        this.ws.binaryType = 'arraybuffer';
        
        this.ws.onopen = () => {
          console.log(`[PeerManager] WebSocket connected to proxy`);
        };
        
        this.ws.onmessage = (event) => {
          this.handleProxyMessage(event.data);
        };
        
        this.ws.onerror = (error) => {
          console.error(`[PeerManager] WebSocket error:`, error);
          this.info.state = PeerState.ERROR;
          this.handlers.onPeerError?.(this.info, 'WebSocket error');
          reject(error);
        };
        
        this.ws.onclose = () => {
          console.log(`[PeerManager] WebSocket closed`);
          this.info.state = PeerState.DISCONNECTED;
          this.handlers.onPeerDisconnected?.(this.info);
          if (this.pingInterval) {
            clearInterval(this.pingInterval);
            this.pingInterval = null;
          }
        };
        
        // Wait for proxy ready message
        const readyHandler = (event: MessageEvent) => {
          try {
            const message = JSON.parse(event.data);
            if (message.type === 'ready') {
              console.log(`[PeerManager] Proxy ready, connecting to peer`);
              this.ws?.removeEventListener('message', readyHandler);
              
              // Request connection to Dogecoin peer
              this.sendToProxy({
                type: 'connect',
                peerAddress: this.info.address,
                peerPort: this.info.port
              });
              
              resolve();
            }
          } catch (err) {
            // Not JSON, ignore
          }
        };
        
        this.ws.addEventListener('message', readyHandler);
        
      } catch (error) {
        this.info.state = PeerState.ERROR;
        this.handlers.onPeerError?.(this.info, String(error));
        reject(error);
      }
    });
  }

  /**
   * Handle messages from proxy
   */
  private handleProxyMessage(data: any): void {
    // Check if it's a JSON control message
    if (typeof data === 'string') {
      try {
        const message = JSON.parse(data);
        this.handleControlMessage(message);
        return;
      } catch (err) {
        // Not JSON
      }
    }
    
    // Binary data from peer
    if (data instanceof ArrayBuffer) {
      this.handlePeerData(new Uint8Array(data));
    }
  }

  /**
   * Handle control messages from proxy
   */
  private handleControlMessage(message: any): void {
    switch (message.type) {
      case 'connected':
        console.log(`[PeerManager] Connected to peer ${this.info.address}`);
        this.info.state = PeerState.CONNECTED;
        this.handlers.onPeerConnected?.(this.info);
        this.startHandshake();
        break;
        
      case 'disconnected':
        console.log(`[PeerManager] Disconnected from peer ${this.info.address}`);
        this.info.state = PeerState.DISCONNECTED;
        this.handlers.onPeerDisconnected?.(this.info);
        break;
        
      case 'error':
        console.error(`[PeerManager] Peer error:`, message.error);
        this.info.state = PeerState.ERROR;
        this.handlers.onPeerError?.(this.info, message.error);
        break;
    }
  }

  /**
   * Handle binary data from peer
   */
  private handlePeerData(data: Uint8Array): void {
    // Check buffer size limit
    if (this.messageBuffer.length + data.length > MAX_BUFFER_SIZE) {
      console.warn('[PeerManager] Buffer size limit exceeded, disconnecting peer');
      this.disconnect();
      return;
    }
    
    // Append to buffer
    const newBuffer = new Uint8Array(this.messageBuffer.length + data.length);
    newBuffer.set(this.messageBuffer);
    newBuffer.set(data, this.messageBuffer.length);
    this.messageBuffer = newBuffer;
    
    // Try to parse messages
    this.parseMessages();
  }

  /**
   * Parse protocol messages from buffer
   */
  private parseMessages(): void {
    while (this.messageBuffer.length >= 24) {
      const message = parseMessage(this.messageBuffer);
      
      if (!message) {
        break; // Not enough data yet
      }
      
      // Remove parsed message from buffer
      const messageSize = 24 + message.length;
      this.messageBuffer = this.messageBuffer.slice(messageSize);
      
      // Handle message
      this.handleProtocolMessage(message.command, message.payload);
    }
  }

  /**
   * Handle protocol messages
   */
  private handleProtocolMessage(command: string, payload: Uint8Array): void {
    this.info.lastSeen = Date.now();
    
    console.log(`[PeerManager] Received ${command} message from ${this.info.address}`);
    
    switch (command) {
      case MessageType.VERSION:
        this.handleVersion(payload);
        break;
        
      case MessageType.VERACK:
        this.handleVerack();
        break;
        
      case MessageType.PING:
        this.handlePing(payload);
        break;
        
      case MessageType.HEADERS:
        this.handleHeaders(payload);
        break;
        
      default:
        // Pass to custom handler
        this.handlers.onMessage?.(this.info, command, payload);
    }
  }

  /**
   * Handle version message
   */
  private handleVersion(payload: Uint8Array): void {
    const versionMsg = parseVersionMessage(payload);
    if (versionMsg) {
      this.info.version = versionMsg.version;
      this.info.userAgent = versionMsg.userAgent;
      this.info.startHeight = versionMsg.startHeight;
      this.info.services = versionMsg.services;
      
      console.log(`[PeerManager] Peer version:`, versionMsg);
      
      // Send verack
      this.sendMessage(MessageType.VERACK, createVerackMessage());
    }
  }

  /**
   * Handle verack message
   */
  private handleVerack(): void {
    console.log(`[PeerManager] Handshake complete with ${this.info.address}`);
    this.info.state = PeerState.READY;
    this.handlers.onPeerReady?.(this.info);
    
    // Start ping interval
    this.startPingInterval();
    
    // Request peer addresses
    this.sendMessage(MessageType.GETADDR, createGetAddrMessage());
  }

  /**
   * Handle ping message
   */
  private handlePing(payload: Uint8Array): void {
    // Validate payload length
    if (payload.length < 8) {
      console.warn('[PeerManager] Invalid ping payload length');
      return;
    }
    
    // Extract nonce and send pong
    const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
    const nonce = view.getBigUint64(0, true);
    this.sendMessage(MessageType.PONG, createPongMessage(nonce));
  }

  /**
   * Handle headers message
   */
  private handleHeaders(payload: Uint8Array): void {
    const headers = parseHeadersMessage(payload);
    console.log(`[PeerManager] Received ${headers.length} headers`);
    this.handlers.onHeadersReceived?.(this.info, headers);
  }

  /**
   * Start handshake with peer
   */
  private startHandshake(): void {
    this.info.state = PeerState.HANDSHAKING;
    
    // Send version message
    const versionPayload = createVersionMessage(
      this.info.address,
      this.info.port,
      0 // SPV nodes don't know block height yet
    );
    
    this.sendMessage(MessageType.VERSION, versionPayload);
  }

  /**
   * Start ping interval to keep connection alive
   */
  private startPingInterval(): void {
    this.pingInterval = window.setInterval(() => {
      if (this.info.state === PeerState.READY) {
        this.sendMessage(MessageType.PING, createPingMessage());
      }
    }, 60000); // Ping every minute
  }

  /**
   * Send protocol message to peer
   */
  sendMessage(command: string, payload: Uint8Array): void {
    const message = serializeMessage(command, payload);
    this.sendToPeer(message);
  }

  /**
   * Send binary data to peer via proxy
   */
  private sendToPeer(data: Uint8Array): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      console.error(`[PeerManager] Cannot send, WebSocket not open`);
      return;
    }
    
    // Send as base64 in JSON message to proxy
    const base64Data = btoa(Array.from(data).map(b => String.fromCharCode(b)).join(''));
    this.sendToProxy({
      type: 'data',
      data: base64Data
    });
  }

  /**
   * Send message to proxy
   */
  private sendToProxy(message: any): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }
    
    this.ws.send(JSON.stringify(message));
  }

  /**
   * Request headers from peer
   */
  requestHeaders(startHashes: string[], stopHash?: string): void {
    if (!Array.isArray(startHashes) || startHashes.length === 0) {
      throw new Error('startHashes must be a non-empty array');
    }
    
    const payload = createGetHeadersMessage(startHashes, stopHash);
    this.sendMessage(MessageType.GETHEADERS, payload);
  }

  /**
   * Disconnect from peer
   */
  disconnect(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.info.state = PeerState.DISCONNECTED;
  }
}

/**
 * Peer Manager - manages multiple peer connections
 */
export class PeerManager {
  private peers: Map<string, PeerConnection> = new Map();
  private proxyUrl: string;
  private handlers: PeerEventHandler;
  
  constructor(proxyUrl: string = 'ws://localhost:8080', handlers: PeerEventHandler = {}) {
    this.proxyUrl = proxyUrl;
    this.handlers = handlers;
  }

  /**
   * Connect to a peer
   */
  async connectToPeer(address: string, port: number = 22556): Promise<PeerInfo> {
    const peerId = `${address}:${port}`;
    
    // Check if already connected
    if (this.peers.has(peerId)) {
      const existing = this.peers.get(peerId)!;
      return existing.info;
    }
    
    // Create new peer connection
    const peerInfo: PeerInfo = {
      id: peerId,
      address,
      port,
      state: PeerState.DISCONNECTED,
      lastSeen: Date.now(),
      latency: 0
    };
    
    const connection = new PeerConnection(peerInfo, this.proxyUrl, this.handlers);
    this.peers.set(peerId, connection);
    
    try {
      await connection.connect();
      return peerInfo;
    } catch (error) {
      this.peers.delete(peerId);
      throw error;
    }
  }

  /**
   * Request headers from a specific peer
   */
  requestHeaders(peerId: string, startHashes: string[], stopHash?: string): void {
    const peer = this.peers.get(peerId);
    if (peer && peer.info.state === PeerState.READY) {
      peer.requestHeaders(startHashes, stopHash);
    }
  }

  /**
   * Disconnect from a peer
   */
  disconnectPeer(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.disconnect();
      this.peers.delete(peerId);
    }
  }

  /**
   * Disconnect from all peers
   */
  disconnectAll(): void {
    for (const [, peer] of Array.from(this.peers)) {
      peer.disconnect();
    }
    this.peers.clear();
  }

  /**
   * Get all connected peers
   */
  getConnectedPeers(): PeerInfo[] {
    const peers: PeerInfo[] = [];
    this.peers.forEach(p => {
      if (p.info.state === PeerState.READY) {
        peers.push(p.info);
      }
    });
    return peers;
  }

  /**
   * Get peer by ID
   */
  getPeer(peerId: string): PeerInfo | undefined {
    return this.peers.get(peerId)?.info;
  }

  /**
   * Get total peer count
   */
  getPeerCount(): number {
    return this.peers.size;
  }
}
