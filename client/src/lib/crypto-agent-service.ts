/**
 * Crypto.com AI Agent Service
 * Based on the crypto-com/cdc-ai-agent-client-ts repository
 * https://github.com/GreatApe42069/cdc-ai-agent-client-ts.git
 */
import { CHAIN_ID, DEFAULT_CHAIN_ID, getChainById } from '../constants/chain.constants';

// Define the client configuration interface
export interface CryptoAgentConfig {
  apiKey: string;
  apiUrl?: string;
  version?: string;
  defaultModel?: string;
  chainId?: number;
  useMagicLink?: boolean;
  magicLinkKey?: string;
  enableTracing?: boolean;
}

// Message format for AI Agent conversations
export interface CryptoAgentMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// Request parameters for chat completions
export interface CryptoAgentRequestParams {
  messages: CryptoAgentMessage[];
  model?: string;
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  allow_fallback?: boolean;
  stream?: boolean;
}

// Response format from the AI Agent API
export interface CryptoAgentResponse {
  id: string;
  model: string;
  created: number;
  object: string;
  choices: {
    index: number;
    message: CryptoAgentMessage;
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// Main client class for interacting with Crypto.com AI Agent
export class CryptoAgentClient {
  private apiKey: string;
  private apiUrl: string;
  private version: string;
  private defaultModel: string;
  private chainId: number;
  private useMagicLink: boolean;
  private magicLinkKey?: string;
  private enableTracing: boolean;

  /**
   * Constructor for CryptoAgentClient
   * @param config Configuration options for the client
   */
  constructor(config: CryptoAgentConfig) {
    this.apiKey = config.apiKey;
    this.apiUrl = config.apiUrl || 'https://api.crypto.com/v1/ai/agents';
    this.version = config.version || 'v1';
    this.defaultModel = config.defaultModel || 'crypto-agent-v1';
    this.chainId = config.chainId || DEFAULT_CHAIN_ID;
    this.useMagicLink = config.useMagicLink || false;
    this.magicLinkKey = config.magicLinkKey;
    this.enableTracing = config.enableTracing || false;
  }

  /**
   * Get authorization headers based on configuration
   * @returns Headers object with appropriate authorization
   */
  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Chain-Id': String(this.chainId)
    };

    if (this.useMagicLink && this.magicLinkKey) {
      // Use Magic Link authentication
      headers['X-Magic-Link-Key'] = this.magicLinkKey;
    } else {
      // Use standard Bearer token authentication
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }

    if (this.enableTracing) {
      headers['X-Enable-Tracing'] = 'true';
    }

    return headers;
  }

  /**
   * Send a completion request to the Crypto.com AI Agent API
   * @param params Request parameters including messages and model configurations
   * @returns The AI Agent response
   */
  async createChatCompletion(params: CryptoAgentRequestParams): Promise<CryptoAgentResponse> {
    const url = `${this.apiUrl}/${this.version}/chat/completions`;
    
    const requestBody = {
      model: params.model || this.defaultModel,
      messages: params.messages,
      temperature: params.temperature ?? 0.7,
      max_tokens: params.max_tokens ?? 500,
      top_p: params.top_p ?? 0.95,
      allow_fallback: params.allow_fallback ?? true,
      stream: params.stream ?? false
    };
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Crypto.com AI Agent API error (${response.status}): ${errorText}`);
    }
    
    return await response.json() as CryptoAgentResponse;
  }

  /**
   * Get available AI models from the Crypto.com AI Agent API
   * @returns List of available models
   */
  async listModels() {
    const url = `${this.apiUrl}/${this.version}/models`;
    
    const response = await fetch(url, {
      method: 'GET',
      headers: this.getAuthHeaders()
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to list models: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Get cryptocurrency market data via the AI agent
   * This method is specifically designed for crypto data retrieval
   * @param coinSymbol The symbol of the cryptocurrency (e.g., "DOGE")
   * @returns Market data for the specified cryptocurrency
   */
  async getCryptoMarketData(coinSymbol: string): Promise<any> {
    const url = `${this.apiUrl}/${this.version}/crypto/market-data`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ symbol: coinSymbol })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to fetch market data: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Get on-chain wallet information and analysis
   * @param address The wallet address to analyze
   * @param blockchain The blockchain to use (e.g., "Dogecoin", "Ethereum")
   * @returns Analysis of the wallet address
   */
  async getWalletAnalysis(address: string, blockchain: string): Promise<any> {
    const url = `${this.apiUrl}/${this.version}/wallet/analyze`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        address: address,
        blockchain: blockchain
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to analyze wallet: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Get blockchain transaction details
   * @param txId The transaction ID to lookup
   * @param blockchain The blockchain to use (e.g., "Dogecoin", "Ethereum")
   * @returns Transaction details
   */
  async getTransactionDetails(txId: string, blockchain: string): Promise<any> {
    const url = `${this.apiUrl}/${this.version}/blockchain/transaction`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        txId: txId,
        blockchain: blockchain
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to get transaction details: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Get DRC20 token information
   * @param ticker The token ticker/symbol
   * @returns Token information
   */
  async getDRC20TokenInfo(ticker: string): Promise<any> {
    const url = `${this.apiUrl}/${this.version}/drc20/token-info`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ ticker })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to get DRC20 token info: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Get DRC20 balance for a wallet address
   * @param address The wallet address
   * @returns DRC20 token balances
   */
  async getDRC20Balances(address: string): Promise<any> {
    const url = `${this.apiUrl}/${this.version}/drc20/balances`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ address })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to get DRC20 balances: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Get Dogecoin network status
   * Returns information about the current state of the Dogecoin network
   * @returns Network status information including difficulty, hashrate, etc.
   */
  async getDogeNetworkStatus(): Promise<any> {
    try {
      // Make sure we're using a Dogecoin chain ID before making this request
      const isDogecoinChain = this.chainId === 2000 || this.chainId === 2001 || 
        String(this.chainId).includes('568') || // DOGE-specific chain IDs may vary
        String(this.chainId).includes('3300'); // DOGE testnet 
        
      if (!isDogecoinChain) {
        console.warn('Warning: getDogeNetworkStatus called but current chain is not Dogecoin');
      }
      
      const response = await fetch(`${this.apiUrl}/${this.version}/doge/network/status`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to get Dogecoin network status: ${errorText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Failed to get Dogecoin network status:', error);
      throw error;
    }
  }
  
  /**
   * Get Dogecoin mempool information
   * Returns information about the current mempool state
   * @returns Mempool statistics and unconfirmed transaction data
   */
  async getDogeMempoolInfo(): Promise<any> {
    try {
      const response = await fetch(`${this.apiUrl}/${this.version}/doge/mempool/info`, {
        method: 'GET',
        headers: this.getAuthHeaders()
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to get Dogecoin mempool info: ${errorText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Failed to get Dogecoin mempool info:', error);
      throw error;
    }
  }
  
  /**
   * Get rich list information for Dogecoin
   * Returns information about the top addresses by balance
   * @param limit Number of addresses to return (default: 100)
   * @returns List of top Dogecoin addresses by balance
   */
  async getDogeRichList(limit: number = 100): Promise<any> {
    try {
      const response = await fetch(`${this.apiUrl}/${this.version}/doge/richlist`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ limit })
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to get Dogecoin rich list: ${errorText}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Failed to get Dogecoin rich list:', error);
      throw error;
    }
  }

  /**
   * Submit a signed transaction to the blockchain
   * @param signedTx The signed transaction hex
   * @param blockchain The blockchain to use (e.g., "Dogecoin", "Ethereum")
   * @returns Transaction submission result
   */
  async submitTransaction(signedTx: string, blockchain: string): Promise<any> {
    const url = `${this.apiUrl}/${this.version}/blockchain/submit-transaction`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        signedTx,
        blockchain
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to submit transaction: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Generate a Magic Link for secure authentication
   * This creates a one-time link that can be used to securely authenticate users
   * @param email User's email address
   * @param redirectUrl URL to redirect after authentication
   * @param expiresIn Time until link expires (in seconds)
   * @returns Magic Link details
   */
  async generateMagicLink(email: string, redirectUrl: string, expiresIn: number = 3600): Promise<any> {
    if (!this.magicLinkKey) {
      throw new Error("Magic Link Key not provided in client configuration");
    }

    const url = `${this.apiUrl}/${this.version}/auth/magic-link`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        email,
        redirectUrl,
        expiresIn
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to generate magic link: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Verify a Magic Link token
   * @param token Token from the Magic Link
   * @returns Verification result
   */
  async verifyMagicLinkToken(token: string): Promise<any> {
    if (!this.magicLinkKey) {
      throw new Error("Magic Link Key not provided in client configuration");
    }

    const url = `${this.apiUrl}/${this.version}/auth/verify-token`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({
        token
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to verify magic link token: ${errorText}`);
    }
    
    return await response.json();
  }

  /**
   * Sign data with Magic Link
   * @param message Data to sign
   * @param signerToken Authentication token for the signer
   * @returns Signed data
   */
  async signWithMagicLink(message: string, signerToken: string): Promise<any> {
    if (!this.magicLinkKey) {
      throw new Error("Magic Link Key not provided in client configuration");
    }

    const url = `${this.apiUrl}/${this.version}/auth/sign-message`;
    
    const headers = {
      ...this.getAuthHeaders(),
      'X-Signer-Token': signerToken
    };
    
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message
      })
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Failed to sign with Magic Link: ${errorText}`);
    }
    
    return await response.json();
  }
}

// Singleton instance of the client
let cryptoAgentClientInstance: CryptoAgentClient | null = null;

/**
 * Get or create the Crypto.com AI Agent client
 * @param config Configuration for the client
 * @returns The Crypto.com AI Agent client instance
 */
export function getCryptoAgentClient(config: CryptoAgentConfig): CryptoAgentClient {
  if (!cryptoAgentClientInstance) {
    cryptoAgentClientInstance = new CryptoAgentClient(config);
  } else if (config.apiKey !== cryptoAgentClientInstance['apiKey']) {
    // Create a new instance if the API key has changed
    cryptoAgentClientInstance = new CryptoAgentClient(config);
  }
  return cryptoAgentClientInstance;
}