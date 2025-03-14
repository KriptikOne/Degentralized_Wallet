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
    let client;
    let modelName = "gpt-4o"; // Default model

    if (provider === "public" || !provider) {
      // Use Replit's AI by default
      client = await createOpenAIClient("https://api.replit.com/v2/ai");
    } else {
      const apiKey = settings.apiKeys[provider as keyof typeof settings.apiKeys];
      if (!apiKey) {
        throw new Error(`${provider} API key not configured`);
      }

      switch (provider) {
        case "openai":
          client = await createOpenAIClient("https://api.openai.com/v1", apiKey);
          modelName = "gpt-4o";
          break;
        case "anthropic":
          client = await createOpenAIClient("https://api.anthropic.com/v1", apiKey);
          modelName = "claude-3-opus-20240229";
          break;
        case "claude":
          client = await createOpenAIClient("https://api.anthropic.com/v1", apiKey);
          modelName = "claude-3-sonnet-20240229";
          break;
        case "gemini":
          client = await createOpenAIClient("https://generativelanguage.googleapis.com/v1beta", apiKey);
          modelName = "gemini-2.0-flash"; // Updated to latest Gemini model version
          break;
        case "grok":
          client = await createOpenAIClient("https://api.x.ai/v1", apiKey);
          modelName = "grok-2-1212";
          break;
        case "perplexity":
          client = await createOpenAIClient("https://api.perplexity.ai", apiKey);
          modelName = "mistral-8x7b-instruct";
          break;
        case "mistral":
          client = await createOpenAIClient("https://api.mistral.ai/v1", apiKey);
          modelName = "mistral-large-latest";
          break;
        case "replit":
          client = await createOpenAIClient("https://api.replit.com/v2/ai", apiKey);
          modelName = "replit-code-v1.5-3b";
          break;
        case "custom":
          if (!settings.apiKeys.customEndpoint) {
            throw new Error("Custom model endpoint not configured");
          }
          client = await createOpenAIClient(settings.apiKeys.customEndpoint, apiKey);
          modelName = "custom-model"; // This should be configured based on the custom endpoint
          break;
        default:
          throw new Error("Unsupported AI provider");
      }
    }

    // Check if we're using Gemini, which requires a different API format
    if (provider === "gemini") {
      try {
        // Make direct API call to Gemini
        const geminiApiKey = settings.apiKeys.gemini;
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${geminiApiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [
                {
                  text: "You are DogeSeekAI, a helpful assistant focused on Dogecoin wallet operations. Keep responses concise and relevant to cryptocurrency management."
                },
                {
                  text: message
                }
              ]
            }]
          })
        });
        
        if (!response.ok) {
          throw new Error(`Gemini API error: ${response.status}`);
        }
        
        const data = await response.json();
        console.log("Gemini response:", data);
        
        // Extract the response text from Gemini's response format
        if (data.candidates && data.candidates.length > 0 && 
            data.candidates[0].content && data.candidates[0].content.parts && 
            data.candidates[0].content.parts.length > 0) {
          return data.candidates[0].content.parts[0].text;
        } else {
          throw new Error("Unexpected Gemini API response format");
        }
      } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
      }
    } else {
      // Use OpenAI-compatible chat completions API for other providers
      const response = await client.chat.completions.create({
        model: modelName,
        messages: [
          {
            role: "system",
            content: "You are DogeSeekAI, a helpful assistant focused on Dogecoin wallet operations. Keep responses concise and relevant to cryptocurrency management."
          },
          {
            role: "user",
            content: message
          }
        ]
      });

      return response.choices[0].message.content || "I apologize, but I couldn't generate a response at this time.";
    }
  } catch (error) {
    console.error("AI Service Error:", error);
    throw error;
  }
}