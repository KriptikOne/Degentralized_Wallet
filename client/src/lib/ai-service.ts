import OpenAI from "openai";

interface AISettings {
  preferredAIProvider: string;
  apiKeys: {
    openai?: string;
    grok?: string;
    replit?: string;
  };
}

// Create OpenAI instance for each provider
const createOpenAIClient = (baseURL: string, apiKey?: string) => {
  if (!apiKey && !import.meta.env.VITE_REPLIT_AI_TOKEN) {
    throw new Error("No API token available. Please configure an API token in settings or contact the administrator to set up the default Replit AI service.");
  }

  return new OpenAI({ 
    baseURL,
    apiKey: apiKey || import.meta.env.VITE_REPLIT_AI_TOKEN
  });
};

export async function getAIResponse(message: string, settings: AISettings): Promise<string> {
  try {
    const provider = settings.preferredAIProvider;
    let client;

    if (provider === "public" || !provider) {
      // Use Replit's AI by default
      client = createOpenAIClient("https://api.replit.com/v2/ai");
    } else {
      const apiKey = settings.apiKeys[provider as keyof typeof settings.apiKeys];
      if (!apiKey) {
        throw new Error(`${provider} API key not configured`);
      }

      switch (provider) {
        case "openai":
          client = createOpenAIClient("https://api.openai.com/v1", apiKey);
          break;
        case "grok":
          client = createOpenAIClient("https://api.x.ai/v1", apiKey);
          break;
        case "replit":
          client = createOpenAIClient("https://api.replit.com/v2/ai", apiKey);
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