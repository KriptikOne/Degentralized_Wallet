/**
 * Degentralized Wallet Settings Fix Script
 * 
 * This script helps fix settings for the DogeSeekAI model switching button
 * It enables enhanced mode and configures demo models for testing the interface
 */

// Check if the settings already exist
const savedSettings = localStorage.getItem("doge_settings");

// Default settings with enhanced mode and demo API keys
const defaultSettings = {
  preferredAIProvider: "public",
  aiMode: "enhanced",  // Set to enhanced mode by default
  apiKeys: {
    // Demo API keys with placeholder values for testing UI
    openai: "demo-key-openai",
    anthropic: "demo-key-anthropic",
    replit: "demo-key-replit"
  },
  nodeSettings: {
    rpcUrl: "https://doge-rpc.example.com",
    rpcUsername: "",
    rpcPassword: "",
    walletPath: "/wallet/data",
    network: "mainnet",
    feeRate: "0.02",
    outputValue: "0.01"
  },
  // Set the current model to public by default
  currentModel: "public",
  // Gemini-specific settings with defaults
  geminiSettings: {
    model: "gemini-1.5-flash",
    useExchange: false
  }
};

// If settings exist, update them rather than replacing
if (savedSettings) {
  try {
    const parsedSettings = JSON.parse(savedSettings);
    
    // Ensure enhanced mode is enabled
    parsedSettings.aiMode = "enhanced";
    
    // Add demo API keys if none exist
    parsedSettings.apiKeys = parsedSettings.apiKeys || {};
    
    // Add at least 3 demo API keys if they don't exist
    if (!parsedSettings.apiKeys.openai) {
      parsedSettings.apiKeys.openai = "demo-key-openai";
    }
    if (!parsedSettings.apiKeys.anthropic) {
      parsedSettings.apiKeys.anthropic = "demo-key-anthropic";
    }
    if (!parsedSettings.apiKeys.replit) {
      parsedSettings.apiKeys.replit = "demo-key-replit";
    }
    
    // Save the updated settings
    localStorage.setItem("doge_settings", JSON.stringify(parsedSettings));
    console.log("Degentralized Wallet settings updated for AI model switching");
    
  } catch (e) {
    console.error("Error updating settings:", e);
    // If parsing fails, set default settings
    localStorage.setItem("doge_settings", JSON.stringify(defaultSettings));
    console.log("Degentralized Wallet settings reset to defaults");
  }
} else {
  // If no settings exist, create default ones
  localStorage.setItem("doge_settings", JSON.stringify(defaultSettings));
  console.log("Degentralized Wallet settings initialized with defaults");
}

// Notify the page that settings have changed
window.dispatchEvent(new Event("storage"));

// Show confirmation
alert("DogeSeekAI settings updated. The model switching button should now be visible!");