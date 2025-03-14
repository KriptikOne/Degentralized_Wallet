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
    custom?: string;
    customEndpoint?: string;
  };
  nodeSettings?: NodeSettings;
  currentModel?: string; // Used for model switcher in DogeSeekAI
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
      throw new Error(`Error from ${provider} API: ${response.status}`);
    }
    
    const data = await response.json();
    console.log(`${provider} response received:`, data);
    
    // Return the response text
    return data.response || "I apologize, but I couldn't generate a response at this time.";
  } catch (error) {
    console.error("AI Service Error:", error);
    throw error;
  }
}