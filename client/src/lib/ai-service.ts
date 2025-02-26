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
  };
  nodeSettings?: NodeSettings;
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
    const provider = settings.preferredAIProvider;
    let client;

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
          break;
        case "grok":
          client = await createOpenAIClient("https://api.x.ai/v1", apiKey);
          break;
        case "replit":
          client = await createOpenAIClient("https://api.replit.com/v2/ai", apiKey);
          break;
        default:
          throw new Error("Unsupported AI provider");
      }
    }

    const response = await client.chat.completions.create({
      model: provider === "grok" ? "grok-2-1212" : "gpt-4o",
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
  } catch (error) {
    console.error("AI Service Error:", error);
    throw error;
  }
}