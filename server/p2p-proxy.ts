/**
 * WebSocket P2P Proxy for SPV Node
 * Bridges browser SPV client to Dogecoin P2P network
 */

import { WebSocket, WebSocketServer } from 'ws';
import * as net from 'net';
import { EventEmitter } from 'events';

interface PeerConnection {
  ws: WebSocket;
  tcpSocket: net.Socket | null;
  peerAddress: string;
  peerPort: number;
  connected: boolean;
  lastActivity: number;
}

export class P2PProxyServer extends EventEmitter {
  private wss: WebSocketServer | null = null;
  private connections: Map<string, PeerConnection> = new Map();
  private readonly DOGECOIN_PORT = 22556;
  private readonly TIMEOUT_MS = 300000; // 5 minutes

  constructor(private port: number = 8080) {
    super();
  }

  /**
   * Start the WebSocket proxy server
   */
  start(): void {
    this.wss = new WebSocketServer({ port: this.port });

    this.wss.on('connection', (ws: WebSocket, req) => {
      const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      console.log(`[P2P Proxy] New client connected: ${clientId}`);

      const connection: PeerConnection = {
        ws,
        tcpSocket: null,
        peerAddress: '',
        peerPort: this.DOGECOIN_PORT,
        connected: false,
        lastActivity: Date.now(),
      };

      this.connections.set(clientId, connection);

      // Handle messages from browser client
      ws.on('message', (data: Buffer) => {
        this.handleClientMessage(clientId, data);
      });

      // Handle WebSocket close
      ws.on('close', () => {
        console.log(`[P2P Proxy] Client disconnected: ${clientId}`);
        this.closeConnection(clientId);
      });

      // Handle WebSocket errors
      ws.on('error', (error) => {
        console.error(`[P2P Proxy] WebSocket error for ${clientId}:`, error);
        this.closeConnection(clientId);
      });

      // Send ready message to client
      this.sendToClient(clientId, {
        type: 'ready',
        clientId,
      });
    });

    console.log(`[P2P Proxy] Server started on port ${this.port}`);
    this.startConnectionMonitor();
  }

  /**
   * Handle messages from browser client
   */
  private handleClientMessage(clientId: string, data: Buffer): void {
    const connection = this.connections.get(clientId);
    if (!connection) return;

    connection.lastActivity = Date.now();

    try {
      const message = JSON.parse(data.toString());

      switch (message.type) {
        case 'connect':
          this.connectToPeer(clientId, message.peerAddress, message.peerPort);
          break;

        case 'data':
          // Forward raw binary data to Dogecoin peer
          if (connection.tcpSocket && connection.connected) {
            const binaryData = Buffer.from(message.data, 'base64');
            connection.tcpSocket.write(binaryData);
          }
          break;

        case 'disconnect':
          this.closeConnection(clientId);
          break;

        case 'ping':
          this.sendToClient(clientId, { type: 'pong' });
          break;

        default:
          console.warn(`[P2P Proxy] Unknown message type: ${message.type}`);
      }
    } catch (error) {
      console.error(`[P2P Proxy] Error handling client message:`, error);
    }
  }

  /**
   * Connect to a Dogecoin peer via TCP
   */
  private connectToPeer(clientId: string, peerAddress: string, peerPort: number = this.DOGECOIN_PORT): void {
    const connection = this.connections.get(clientId);
    if (!connection) return;

    console.log(`[P2P Proxy] Connecting ${clientId} to peer ${peerAddress}:${peerPort}`);

    // Close existing connection if any
    if (connection.tcpSocket) {
      connection.tcpSocket.destroy();
    }

    // Create TCP connection to Dogecoin peer
    const socket = new net.Socket();
    connection.tcpSocket = socket;
    connection.peerAddress = peerAddress;
    connection.peerPort = peerPort;

    // Set timeout
    socket.setTimeout(this.TIMEOUT_MS);

    // Handle connection success
    socket.on('connect', () => {
      console.log(`[P2P Proxy] Connected to peer ${peerAddress}:${peerPort}`);
      connection.connected = true;
      this.sendToClient(clientId, {
        type: 'connected',
        peerAddress,
        peerPort,
      });
    });

    // Handle data from Dogecoin peer
    socket.on('data', (data: Buffer) => {
      connection.lastActivity = Date.now();
      // Forward binary data to browser client (base64 encoded)
      this.sendToClient(clientId, {
        type: 'data',
        data: data.toString('base64'),
        length: data.length,
      });
    });

    // Handle TCP errors
    socket.on('error', (error) => {
      console.error(`[P2P Proxy] TCP error for ${clientId}:`, error.message);
      connection.connected = false;
      this.sendToClient(clientId, {
        type: 'error',
        message: error.message,
      });
    });

    // Handle TCP close
    socket.on('close', () => {
      console.log(`[P2P Proxy] TCP connection closed for ${clientId}`);
      connection.connected = false;
      this.sendToClient(clientId, {
        type: 'disconnected',
      });
    });

    // Handle timeout
    socket.on('timeout', () => {
      console.log(`[P2P Proxy] TCP timeout for ${clientId}`);
      socket.destroy();
    });

    // Initiate connection
    socket.connect(peerPort, peerAddress);
  }

  /**
   * Send message to browser client
   */
  private sendToClient(clientId: string, message: any): void {
    const connection = this.connections.get(clientId);
    if (!connection || connection.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      connection.ws.send(JSON.stringify(message));
    } catch (error) {
      console.error(`[P2P Proxy] Error sending to client ${clientId}:`, error);
    }
  }

  /**
   * Close a connection
   */
  private closeConnection(clientId: string): void {
    const connection = this.connections.get(clientId);
    if (!connection) return;

    // Close TCP socket
    if (connection.tcpSocket) {
      connection.tcpSocket.destroy();
      connection.tcpSocket = null;
    }

    // Close WebSocket
    if (connection.ws.readyState === WebSocket.OPEN) {
      connection.ws.close();
    }

    this.connections.delete(clientId);
    console.log(`[P2P Proxy] Connection ${clientId} closed`);
  }

  /**
   * Monitor connections and close inactive ones
   */
  private startConnectionMonitor(): void {
    setInterval(() => {
      const now = Date.now();
      const clientIds = Array.from(this.connections.keys());
      for (const clientId of clientIds) {
        const connection = this.connections.get(clientId);
        if (!connection) continue;
        
        const inactiveTime = now - connection.lastActivity;
        if (inactiveTime > this.TIMEOUT_MS) {
          console.log(`[P2P Proxy] Closing inactive connection ${clientId}`);
          this.closeConnection(clientId);
        }
      }
    }, 60000); // Check every minute
  }

  /**
   * Stop the proxy server
   */
  stop(): void {
    // Close all connections
    const clientIds = Array.from(this.connections.keys());
    for (const clientId of clientIds) {
      this.closeConnection(clientId);
    }

    // Close WebSocket server
    if (this.wss) {
      this.wss.close(() => {
        console.log('[P2P Proxy] Server stopped');
      });
    }
  }

  /**
   * Get active connections count
   */
  getActiveConnectionsCount(): number {
    return this.connections.size;
  }
}

// Export singleton instance
export const p2pProxy = new P2PProxyServer(parseInt(process.env.P2P_PROXY_PORT || '8080'));
