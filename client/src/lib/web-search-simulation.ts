/**
 * Web search functionality for DogeSeekAI
 * This provides responses to common questions that would typically require web access
 * If API keys are configured, it can use external APIs for enhanced responses
 * Otherwise, it provides simulated responses and guidance on enabling full web search
 */

import { AISettings } from "@/lib/ai-service";

interface WebSearchPattern {
  pattern: RegExp;
  responseGenerator: () => string;
}

// Set of common patterns that would normally require web search
const webSearchPatterns: WebSearchPattern[] = [
  // Date and time related
  {
    pattern: /what('s| is) (the |)date|what day is (it|today)|today('s| is) date/i,
    responseGenerator: () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      };
      const dateStr = now.toLocaleDateString(undefined, options);
      return `Today is ${dateStr}! Very time! Such calendar! Wow!`;
    }
  },
  {
    pattern: /what('s| is) (the |)time|current time/i,
    responseGenerator: () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString(undefined, { 
        hour: '2-digit', 
        minute: '2-digit'
      });
      return `Current time is ${timeStr}! Much precision! Very clock! Wow!`;
    }
  },
  // Weather simulation
  {
    pattern: /what('s| is) (the |)weather|how('s| is) (the |)weather/i,
    responseGenerator: () => {
      const weatherConditions = ["sunny", "rainy", "cloudy", "snowy", "windy"];
      const temperatures = ["hot", "warm", "cool", "cold", "freezing"];
      const randomWeather = weatherConditions[Math.floor(Math.random() * weatherConditions.length)];
      const randomTemp = temperatures[Math.floor(Math.random() * temperatures.length)];
      
      return `I don't have real-time weather data, but imagine it's ${randomWeather} and ${randomTemp} outside! Much forecast! Very simulation! Wow! (For actual weather, please check a weather service)`;
    }
  },
  // Crypto prices simulation
  {
    pattern: /(dogecoin|doge)( price| value| worth)/i,
    responseGenerator: () => {
      const basePrice = 0.1;
      const variance = basePrice * 0.2; // 20% variance
      const simulatedPrice = (basePrice + (Math.random() * variance * 2 - variance)).toFixed(4);
      
      return `I don't have real-time price data, but let's pretend Dogecoin is worth $${simulatedPrice} right now! Much value! Such simulation! Wow! (For actual prices, please check a crypto exchange)`;
    }
  },
  // Search related
  {
    pattern: /search (the |)web|google|find online|look (up|for) online/i,
    responseGenerator: () => {
      return `I don't have internet access to search the web. Very offline! Much local! I'm a self-contained assistant that works entirely in your browser without external APIs. For web searches, please use a search engine. Wow!`;
    }
  }
];

// Helper function to check if API keys are configured
function hasConfiguredAPIKeys(settings?: AISettings): boolean {
  if (!settings) return false;
  
  // First check if we're in enhanced mode
  if (settings.aiMode !== 'enhanced') {
    return false;
  }
  
  // Check for the currently selected provider's API key
  const provider = settings.currentModel || settings.preferredAIProvider;
  const { apiKeys } = settings;
  
  switch (provider) {
    case 'openai':
      return !!apiKeys.openai;
    case 'anthropic':
      return !!apiKeys.anthropic;
    case 'claude':
      return !!apiKeys.claude;
    case 'gemini':
      return !!apiKeys.gemini;
    case 'grok':
      return !!apiKeys.grok;
    case 'perplexity':
      return !!apiKeys.perplexity;
    case 'mistral':
      return !!apiKeys.mistral;
    case 'replit':
      return !!apiKeys.replit;
    case 'cryptoAgent':
      return !!apiKeys.cryptoAgent;
    case 'custom':
      return !!apiKeys.custom && !!apiKeys.customEndpoint;
    case 'public':
      return true; // Public model is always available
    default:
      return false;
  }
}

/**
 * Checks if the input matches any web search patterns
 * @param input User query text
 * @param settings AI settings from user configuration
 * @returns Response if pattern matches, null otherwise
 */
export function simulateWebSearch(input: string, settings?: AISettings): string | null {
  // Check if this is specifically a web search query
  const isWebSearchQuery = /search (the |)web|google|find online|look (up|for) online/i.test(input);
  
  // If it's explicitly asking to search the web
  if (isWebSearchQuery) {
    // Check if API keys are configured
    if (hasConfiguredAPIKeys(settings)) {
      return `Searching the web for information... One moment please!`;
    } else {
      return `I don't have internet access to search the web. Very offline! Much local! I'm currently running in local mode without external API access.\n\nTo enable web search and advanced AI capabilities, please:\n\n1. Go to Settings\n2. Select Enhanced Mode\n3. Choose your preferred AI provider\n4. Enter your API key\n5. Save your settings\n\nWith Enhanced Mode enabled, I'll be able to search the web and provide more detailed responses. Wow!`;
    }
  }
  
  // For other types of queries that might match our patterns
  for (const pattern of webSearchPatterns) {
    if (pattern.pattern.test(input)) {
      // For date/time queries, we can still provide accurate responses without API
      if (pattern.pattern.source.includes('date') || pattern.pattern.source.includes('time')) {
        return pattern.responseGenerator();
      }
      
      // For weather/price queries that need real-time data, check if we have API access
      if (hasConfiguredAPIKeys(settings)) {
        return `Fetching the latest information for you... One moment please!`;
      } else {
        // Provide simulated response with explanation about enabling web access
        const baseResponse = pattern.responseGenerator();
        
        // Only add the explanation for weather and price patterns
        if (pattern.pattern.source.includes('weather') || pattern.pattern.source.includes('price')) {
          return baseResponse + "\n\nNote: This is simulated data as I'm running in local mode. To get real-time data, please configure API keys in Settings to enable web access.";
        }
        
        return baseResponse;
      }
    }
  }
  
  return null;
}