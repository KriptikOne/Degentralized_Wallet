/**
 * Crypto.com AI Agent Service
 * Based on the crypto-com/cdc-ai-agent-client-ts repository
 * https://github.com/GreatApe42069/cdc-ai-agent-client-ts.git
 */

// Define the client configuration interface
export interface CryptoAgentConfig {
  apiKey: string;
  apiUrl?: string;
  version?: string;
  defaultModel?: string;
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

  /**
   * Constructor for CryptoAgentClient
   * @param config Configuration options for the client
   */
  constructor(config: CryptoAgentConfig) {
    this.apiKey = config.apiKey;
    this.apiUrl = config.apiUrl || 'https://api.crypto.com/v1/ai/agents';
    this.version = config.version || 'v1';
    this.defaultModel = config.defaultModel || 'crypto-agent-v1';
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
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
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
      headers: {
        'Authorization': `Bearer ${this.apiKey}`
      }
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
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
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
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`
      },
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