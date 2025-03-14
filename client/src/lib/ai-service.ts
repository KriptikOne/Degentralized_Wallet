import OpenAI from "openai";
import { findMostRelevantContent, formatDogeResponse } from "./vector-search";
import { findBestResponse } from "./doge-guide-responses";
import { simulateWebSearch } from "./web-search-simulation";

export interface NodeSettings {
  rpcUrl: string;
  rpcUsername: string;
  rpcPassword: string;
  walletPath: string;
  network: string;
  feeRate: string;
  outputValue: string;
}

export interface AISettings {
  preferredAIProvider: string;
  aiMode?: "local" | "enhanced";
  apiKeys: {
    openai?: string;
    grok?: string;
    replit?: string;
    anthropic?: string;
    gemini?: string;
    claude?: string;
    perplexity?: string;
    mistral?: string;
    cryptoAgent?: string; // Crypto.com AI Agent API key
    custom?: string;
    customEndpoint?: string;
  };
  nodeSettings?: NodeSettings;
  currentModel?: string; // Used for model switcher in DogeSeekAI
  
  // Gemini-specific settings
  geminiSettings?: {
    model: string; // e.g., "gemini-1.5-flash", "gemini-1.5-pro", etc.
    useExchange: boolean; // Whether to use Gemini cryptocurrency exchange API
    temperatureOverride?: number; // Optional temperature override
    maxTokensOverride?: number; // Optional max tokens override
  };
  
  // Crypto.com AI Agent settings
  cryptoAgentSettings?: {
    model?: string; // Default model to use
    apiUrl?: string; // Custom API URL (optional)
    version?: string; // API version (optional)
    chainId?: number; // Blockchain chain ID (default: 240 for Cronos ZkEVM Testnet)
    useCryptoData?: boolean; // Whether to fetch crypto market data
    useWalletAnalysis?: boolean; // Whether to use wallet analysis capabilities
    useMagicLink?: boolean; // Use Magic Link authentication for increased security
    magicLinkKey?: string; // Magic Link API key
    enableTracing?: boolean; // Enable request tracing for debugging
  };
}

// Create OpenAI instance for each provider
const createOpenAIClient = async (baseURL: string, apiKey?: string) => {
  if (apiKey) {
    return new OpenAI({ baseURL, apiKey });
  }

  // If no API key provided, try to fetch the default Replit token
  try {
    const response = await fetch("/api/ai-token");
    if (!response.ok) {
      throw new Error("No API token available. Please configure an API token in settings.");
    }
    const { token } = await response.json();
    return new OpenAI({ baseURL, apiKey: token });
  } catch (error) {
    throw new Error("No API token available. Please configure an API token in settings.");
  }
};

export async function getAIResponse(message: string, settings: AISettings): Promise<string> {
  try {
    // Local fallback mode when no API keys are configured
    if (settings.aiMode === "local" || !hasAnyConfiguredAPIKey(settings)) {
      console.log("Using local AI mode");
      // First try vector search
      const vectorSearchResult = findMostRelevantContent(message);
      if (vectorSearchResult) {
        return formatDogeResponse(vectorSearchResult);
      }
      
      // Then try pre-defined responses
      const predefinedResponse = findBestResponse(message);
      if (predefinedResponse) {
        return predefinedResponse;
      }
      
      // Fallback to generic response
      return "Much sorry, I'm in local mode and don't have the answer to that question. Try enabling enhanced mode or configuring an AI provider API key in settings!";
    }
    
    // Enhanced mode with API
    // Check if a temporary model override is being used from the chat interface
    const provider = settings.currentModel || settings.preferredAIProvider;
    const endpoint = "/api/test-ai-provider";
    
    // Prepare request body based on provider
    const requestBody: any = {
      provider,
      message
    };
    
    // Add API key if needed
    if (provider !== "public") {
      const apiKey = settings.apiKeys[provider as keyof typeof settings.apiKeys];
      if (!apiKey) {
        throw new Error(`${provider} API key not configured`);
      }
      requestBody.apiKey = apiKey;
    }
    
    // Add custom endpoint for custom models
    if (provider === "custom") {
      if (!settings.apiKeys.customEndpoint) {
        throw new Error("Custom model endpoint not configured");
      }
      requestBody.endpoint = settings.apiKeys.customEndpoint;
    }
    
    // Add Gemini-specific settings
    if (provider === "gemini" && settings.geminiSettings) {
      // Add model parameter if specified
      if (settings.geminiSettings.model) {
        requestBody.model = settings.geminiSettings.model;
      }
      
      // Add exchange API flag if enabled
      if (settings.geminiSettings.useExchange === true) {
        requestBody.useExchange = true;
      }
      
      // Add optional parameters if provided
      if (settings.geminiSettings.temperatureOverride !== undefined) {
        requestBody.temperature = settings.geminiSettings.temperatureOverride;
      }
      
      if (settings.geminiSettings.maxTokensOverride !== undefined) {
        requestBody.maxTokens = settings.geminiSettings.maxTokensOverride;
      }
    }
    
    // Add Crypto.com AI Agent-specific settings
    if (provider === "cryptoAgent" && settings.cryptoAgentSettings) {
      // Use OpenAI API key for Crypto.com AI Agent (per documentation)
      const openAIKey = settings.apiKeys.openai;
      if (openAIKey) {
        requestBody.apiKey = openAIKey;
      }
      
      // Add model parameter if specified
      if (settings.cryptoAgentSettings.model) {
        requestBody.model = settings.cryptoAgentSettings.model;
      }
      
      // Add API URL if specified
      if (settings.cryptoAgentSettings.apiUrl) {
        requestBody.apiUrl = settings.cryptoAgentSettings.apiUrl;
      }
      
      // Add API version if specified
      if (settings.cryptoAgentSettings.version) {
        requestBody.version = settings.cryptoAgentSettings.version;
      }
      
      // Add cryptocurrency market data flag if enabled
      if (settings.cryptoAgentSettings.useCryptoData === true) {
        requestBody.useCryptoData = true;
        // Optionally include specific coin to query
        requestBody.coin = "DOGE";
      }
      
      // Add wallet analysis flag if enabled
      if (settings.cryptoAgentSettings.useWalletAnalysis === true) {
        requestBody.useWalletAnalysis = true;
        
        // Check if the message contains a wallet address
        // Simple regex to detect potential Dogecoin addresses
        const addressRegex = /D[a-zA-Z0-9]{20,40}/g;
        const matches = message.match(addressRegex);
        
        if (matches && matches.length > 0) {
          requestBody.walletAddress = matches[0];
          requestBody.blockchain = "Dogecoin";
        }
      }
      
      // Add chain ID configuration
      requestBody.chainId = settings.cryptoAgentSettings.chainId || 240; // Default to Cronos ZkEVM Testnet (240)
    }
    
    // Make the request to our unified API endpoint
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorData = await response.text();
      console.error(`AI API Error (${provider}):`, errorData);
      
      // Try web search simulation as fallback
      const webSearchResult = simulateWebSearch(message, settings);
      if (webSearchResult) {
        return webSearchResult;
      }
      
      throw new Error(`Error from ${provider} API: ${response.status}`);
    }
    
    const data = await response.json();
    console.log(`${provider} response received:`, data);
    
    // Format response based on source
    if (data.source === "gemini_exchange") {
      return `📊 Gemini Exchange Data:\n${data.response}`;
    } else if (data.source === "crypto_market_data") {
      return `📊 Crypto.com Market Data:\n${data.response}`;
    } else if (data.source === "crypto_wallet_analysis") {
      return `🔍 Wallet Analysis:\n${data.response}`;
    } else if (data.source === "crypto_ai_agent") {
      return data.response;
    }
    
    // Return the response text
    return data.response || "I apologize, but I couldn't generate a response at this time.";
  } catch (error) {
    console.error("AI Service Error:", error);
    
    // Try web search simulation as fallback for any error
    const webSearchResult = simulateWebSearch(message, settings);
    if (webSearchResult) {
      return webSearchResult;
    }
    
    throw error;
  }
}

// Helper function to check if any API key is configured
function hasAnyConfiguredAPIKey(settings: AISettings): boolean {
  if (!settings.apiKeys) return false;
  
  return Object.values(settings.apiKeys).some(key => 
    typeof key === 'string' && key.trim() !== ''
  );
}