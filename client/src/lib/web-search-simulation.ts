/**
 * Simple web search simulation for DogeSeekAI
 * This provides responses to common questions that would typically require web access
 * without actually making external API calls
 */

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
    pattern: /search (the |)web|google|find online/i,
    responseGenerator: () => {
      return `I don't have internet access to search the web. Very offline! Much local! I'm a self-contained assistant that works entirely in your browser without external APIs. For web searches, please use a search engine. Wow!`;
    }
  }
];

/**
 * Checks if the input matches any web search patterns
 * @param input User query text
 * @returns Response if pattern matches, null otherwise
 */
export function simulateWebSearch(input: string): string | null {
  for (const pattern of webSearchPatterns) {
    if (pattern.pattern.test(input)) {
      return pattern.responseGenerator();
    }
  }
  return null;
}