import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertWalletSchema, insertTransactionSchema, insertContactSchema, insertInscriptionSchema } from "@shared/schema";
import { z } from "zod";
import fetch from "node-fetch";
import path from "path";
import { fileURLToPath } from "url";
import axios from "axios";

// Create __dirname equivalent for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function registerRoutes(app: Express): Server {
  // AI Token route
  app.get("/api/ai-token", (_req, res) => {
    const token = process.env.REPLIT_AI_TOKEN;
    if (!token) {
      res.status(404).json({ message: "AI token not configured" });
      return;
    }
    res.json({ token });
  });
  
  // Unified test endpoint for all providers
  app.post("/api/test-ai-provider", async (req, res) => {
    try {
      const { provider, message, apiKey, endpoint } = req.body;
      
      if (!provider) {
        return res.status(400).json({ error: "Provider is required" });
      }
      
      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }
      
      if (!apiKey && provider !== "public") {
        return res.status(400).json({ error: "API key is required for non-public providers" });
      }
      
      // Forward to the appropriate provider-specific endpoint
      let targetEndpoint;
      switch (provider) {
        case "openai":
          targetEndpoint = "/api/test-openai";
          break;
        case "anthropic":
        case "claude":
          targetEndpoint = "/api/test-anthropic";
          break;
        case "gemini":
          targetEndpoint = "/api/test-gemini";
          break;
        case "grok":
          targetEndpoint = "/api/test-grok";
          break;
        case "perplexity":
          targetEndpoint = "/api/test-perplexity";
          break;
        case "mistral":
          targetEndpoint = "/api/test-mistral";
          break;
        case "replit":
          targetEndpoint = "/api/test-replit";
          break;
        case "cryptoAgent":
          targetEndpoint = "/api/test-crypto-agent";
          break;
        case "custom":
          targetEndpoint = "/api/test-custom";
          break;
        case "public":
          // Use Replit's public token
          targetEndpoint = "/api/test-replit";
          // Use the Replit token from environment
          req.body.apiKey = process.env.REPLIT_AI_TOKEN;
          break;
        default:
          return res.status(400).json({ error: "Unsupported provider" });
      }
      
      // Forward the request to the appropriate endpoint
      const response = await fetch(`http://localhost:5000${targetEndpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(req.body)
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        return res.status(response.status).json({ 
          error: `Error from ${provider} API`, 
          details: errorData 
        });
      }
      
      const data = await response.json();
      return res.json(data);
    } catch (error) {
      console.error(`Error in unified test endpoint:`, error);
      return res.status(500).json({ error: "Error testing AI provider", details: String(error) });
    }
  });
  
  // Test Gemini API endpoint
  app.post("/api/test-gemini", async (req, res) => {
    try {
      const { message, apiKey, model, useExchange } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      // Use Gemini Crypto Exchange API if requested
      if (useExchange === true) {
        try {
          // This endpoint is for the Gemini cryptocurrency exchange
          // Documentation: https://docs.gemini.com/rest-api/
          const exchangeResponse = await fetch('https://api.gemini.com/v1/pubticker/dogeUSD', {
            method: 'GET',
            headers: {
              'X-GEMINI-APIKEY': apiKey,
              'Content-Type': 'application/json'
            }
          });
          
          if (!exchangeResponse.ok) {
            const errorData = await exchangeResponse.text();
            console.error("Gemini Exchange API error:", errorData);
            return res.status(exchangeResponse.status).json({ 
              error: "Gemini Exchange API error", 
              details: errorData 
            });
          }
          
          const exchangeData = await exchangeResponse.json() as any;
          console.log("Gemini Exchange data received", exchangeData);
          
          // Format the crypto exchange data into a response
          const formattedResponse = `Current Dogecoin price: $${exchangeData.last}
Last traded at: ${new Date(exchangeData.volume.timestamp).toLocaleString()}
24h Volume: ${exchangeData.volume.DOGE} DOGE
Bid: $${exchangeData.bid}
Ask: $${exchangeData.ask}`;
          
          return res.json({
            response: formattedResponse,
            exchangeData: exchangeData,
            source: "gemini_exchange"
          });
        } catch (exchangeError) {
          console.error("Error accessing Gemini Exchange API:", exchangeError);
          return res.status(500).json({ 
            error: "Error accessing Gemini Exchange API", 
            details: String(exchangeError)
          });
        }
      }
      
      // Otherwise use Gemini AI models
      // Select appropriate Gemini model - default to gemini-1.5-flash if model isn't specified
      const geminiModel = model || "gemini-1.5-flash";
      
      // Validate model name to ensure it's a Gemini model
      if (!geminiModel.startsWith("gemini-")) {
        return res.status(400).json({ error: "Invalid Gemini model name" });
      }
      
      console.log(`Using Gemini model: ${geminiModel}`);
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: "You are DogeSeekAI, a helpful assistant focused on Dogecoin wallet operations and cryptocurrency. Keep responses concise and relevant to cryptocurrency management."
              },
              {
                text: message
              }
            ]
          }],
          // Add optional additional generation parameters
          generationConfig: {
            temperature: 0.7,
            topP: 0.95,
            topK: 40
          },
          safetySettings: [
            {
              category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_HATE_SPEECH",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_HARASSMENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            },
            {
              category: "HARM_CATEGORY_DANGEROUS_CONTENT",
              threshold: "BLOCK_MEDIUM_AND_ABOVE"
            }
          ]
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Gemini API error:", errorData);
        return res.status(response.status).json({ error: "Gemini API error", details: errorData });
      }
      
      const data = await response.json() as any;
      console.log("Gemini response received from model:", geminiModel);
      
      // Extract the response text from Gemini's response format
      if (data.candidates && data.candidates.length > 0 && 
          data.candidates[0].content && data.candidates[0].content.parts && 
          data.candidates[0].content.parts.length > 0) {
        return res.json({ 
          response: data.candidates[0].content.parts[0].text,
          model: geminiModel,
          raw: data,
          source: "gemini_ai"
        });
      } else {
        return res.status(500).json({ error: "Unexpected Gemini API response format", data });
      }
    } catch (error) {
      console.error("Error testing Gemini API:", error);
      return res.status(500).json({ error: "Error testing Gemini API", details: String(error) });
    }
  });
  
  // Test OpenAI API endpoint
  app.post("/api/test-openai", async (req, res) => {
    try {
      const { message, apiKey, model = "gpt-4-turbo-preview" } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model, // Use the provided model parameter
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
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("OpenAI API error:", errorData);
        return res.status(response.status).json({ error: "OpenAI API error", details: errorData });
      }
      
      const data = await response.json() as any;
      console.log("OpenAI response received");
      
      return res.json({ 
        response: data.choices[0].message.content,
        raw: data
      });
    } catch (error) {
      console.error("Error testing OpenAI API:", error);
      return res.status(500).json({ error: "Error testing OpenAI API", details: String(error) });
    }
  });
  
  // Test Anthropic API endpoint
  app.post("/api/test-anthropic", async (req, res) => {
    try {
      const { message, apiKey, model = "claude-3-opus-20240229" } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify({
          model: model,
          system: "You are DogeSeekAI, a helpful assistant focused on Dogecoin wallet operations. Keep responses concise and relevant to cryptocurrency management.",
          messages: [
            {
              role: "user",
              content: message
            }
          ],
          max_tokens: 1000
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Anthropic API error:", errorData);
        return res.status(response.status).json({ error: "Anthropic API error", details: errorData });
      }
      
      const data = await response.json() as any;
      console.log("Anthropic response received");
      
      return res.json({ 
        response: data.content[0].text,
        raw: data
      });
    } catch (error) {
      console.error("Error testing Anthropic API:", error);
      return res.status(500).json({ error: "Error testing Anthropic API", details: String(error) });
    }
  });
  
  // Test Mistral API endpoint
  app.post("/api/test-mistral", async (req, res) => {
    try {
      const { message, apiKey } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      const response = await fetch("https://api.mistral.ai/v1/chat/completions", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "mistral-large-latest",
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
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Mistral API error:", errorData);
        return res.status(response.status).json({ error: "Mistral API error", details: errorData });
      }
      
      const data = await response.json() as any;
      console.log("Mistral response received");
      
      return res.json({ 
        response: data.choices[0].message.content,
        raw: data
      });
    } catch (error) {
      console.error("Error testing Mistral API:", error);
      return res.status(500).json({ error: "Error testing Mistral API", details: String(error) });
    }
  });
  
  // Test Perplexity API endpoint
  app.post("/api/test-perplexity", async (req, res) => {
    try {
      const { message, apiKey } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      const response = await fetch("https://api.perplexity.ai/chat/completions", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "mistral-8x7b-instruct",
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
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Perplexity API error:", errorData);
        return res.status(response.status).json({ error: "Perplexity API error", details: errorData });
      }
      
      const data = await response.json() as any;
      console.log("Perplexity response received");
      
      return res.json({ 
        response: data.choices[0].message.content,
        raw: data
      });
    } catch (error) {
      console.error("Error testing Perplexity API:", error);
      return res.status(500).json({ error: "Error testing Perplexity API", details: String(error) });
    }
  });
  
  // Test Grok API endpoint
  app.post("/api/test-grok", async (req, res) => {
    try {
      const { message, apiKey } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      const response = await fetch("https://api.x.ai/v1/chat/completions", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "grok-2-1212",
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
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Grok API error:", errorData);
        return res.status(response.status).json({ error: "Grok API error", details: errorData });
      }
      
      const data = await response.json() as any;
      console.log("Grok response received");
      
      return res.json({ 
        response: data.choices[0].message.content,
        raw: data
      });
    } catch (error) {
      console.error("Error testing Grok API:", error);
      return res.status(500).json({ error: "Error testing Grok API", details: String(error) });
    }
  });
  
  // Test Replit AI endpoint
  app.post("/api/test-replit", async (req, res) => {
    try {
      const { message, apiKey } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      const response = await fetch("https://api.replit.com/v2/ai/chat/completions", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "replit-code-v1.5-3b", // Default Replit model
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
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Replit API error:", errorData);
        return res.status(response.status).json({ error: "Replit API error", details: errorData });
      }
      
      const data = await response.json() as any;
      console.log("Replit response received");
      
      return res.json({ 
        response: data.choices[0].message.content,
        raw: data
      });
    } catch (error) {
      console.error("Error testing Replit API:", error);
      return res.status(500).json({ error: "Error testing Replit API", details: String(error) });
    }
  });
  
  // Test Crypto.com AI Agent endpoint
  app.post("/api/test-crypto-agent", async (req, res) => {
    try {
      const { 
        message, 
        apiKey, 
        model, 
        useCryptoData, 
        useWalletAnalysis, 
        apiUrl, 
        version,
        useMagicLink,
        magicLinkKey,
        enableTracing
      } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      // Set the default API URL and version
      const baseApiUrl = apiUrl || "https://api.crypto.com/v1/ai/agents";
      const apiVersion = version || "v1";
      
      // Prepare headers based on authentication method
      const getHeaders = () => {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json'
        };
        
        if (useMagicLink && magicLinkKey) {
          headers['X-Magic-Link-Key'] = magicLinkKey;
        } else {
          headers['Authorization'] = `Bearer ${apiKey}`;
        }
        
        if (enableTracing) {
          headers['X-Enable-Tracing'] = 'true';
        }
        
        return headers;
      };
      
      // If wallet analysis is requested, handle that request
      if (useWalletAnalysis === true && req.body.walletAddress) {
        try {
          const walletAddress = req.body.walletAddress;
          const blockchain = req.body.blockchain || "Dogecoin";
          
          // Call the wallet analysis endpoint
          const analysisUrl = `${baseApiUrl}/${apiVersion}/wallet/analyze`;
          const analysisResponse = await fetch(analysisUrl, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
              address: walletAddress,
              blockchain: blockchain
            })
          });
          
          if (!analysisResponse.ok) {
            const errorData = await analysisResponse.text();
            console.error("Crypto.com Wallet Analysis error:", errorData);
            return res.status(analysisResponse.status).json({ 
              error: "Crypto.com Wallet Analysis error", 
              details: errorData 
            });
          }
          
          const analysisData = await analysisResponse.json() as any;
          console.log("Crypto.com Wallet Analysis received:", analysisData);
          
          // Format the wallet analysis into a readable response
          const formattedResponse = `Wallet Analysis for ${walletAddress} on ${blockchain}:\n\n` +
            `Balance: ${analysisData.balance} ${analysisData.currency}\n` +
            `Transaction Count: ${analysisData.stats.txCount}\n` +
            `First Transaction: ${new Date(analysisData.stats.firstTx.timestamp).toLocaleString()}\n` +
            `Last Transaction: ${new Date(analysisData.stats.lastTx.timestamp).toLocaleString()}\n\n` +
            `Risk Assessment: ${analysisData.riskScore.level} (${analysisData.riskScore.score}/100)\n` +
            `${analysisData.riskScore.summary}`;
          
          return res.json({
            response: formattedResponse,
            analysisData: analysisData,
            source: "crypto_wallet_analysis"
          });
        } catch (analysisError) {
          console.error("Error with wallet analysis:", analysisError);
          // Fall back to standard AI completion if wallet analysis fails
        }
      }
      
      // Check for Magic Link authentication requests
      if (useMagicLink === true && magicLinkKey && req.body.generateMagicLink) {
        try {
          const { email, redirectUrl, expiresIn } = req.body;
          
          if (!email) {
            return res.status(400).json({ 
              error: "Email is required for Magic Link generation" 
            });
          }
          
          // Call the Magic Link generation endpoint
          const magicLinkUrl = `${baseApiUrl}/${apiVersion}/auth/magic-link`;
          const magicLinkResponse = await fetch(magicLinkUrl, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
              email,
              redirectUrl: redirectUrl || "https://dogecoin-wallet.replit.app/auth/callback",
              expiresIn: expiresIn || 3600 // 1 hour default
            })
          });
          
          if (!magicLinkResponse.ok) {
            const errorData = await magicLinkResponse.text();
            console.error("Magic Link generation error:", errorData);
            return res.status(magicLinkResponse.status).json({ 
              error: "Magic Link generation error", 
              details: errorData 
            });
          }
          
          const magicLinkData = await magicLinkResponse.json() as any;
          console.log("Magic Link generated:", magicLinkData);
          
          return res.json({
            response: `Magic Link sent to ${email}. Please check your email to authenticate.`,
            source: "crypto_magic_link",
            data: {
              email,
              linkId: magicLinkData.linkId,
              expiresAt: magicLinkData.expiresAt
            }
          });
        } catch (magicLinkError) {
          console.error("Error generating Magic Link:", magicLinkError);
          // Fall back to standard authentication if Magic Link fails
        }
      }
      
      // Check for transaction details requests
      if (req.body.txId) {
        try {
          const txId = req.body.txId;
          const blockchain = req.body.blockchain || "Dogecoin";
          
          // Call the transaction details endpoint
          const txDetailsUrl = `${baseApiUrl}/${apiVersion}/blockchain/transaction`;
          const txDetailsResponse = await fetch(txDetailsUrl, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
              txId: txId,
              blockchain: blockchain
            })
          });
          
          if (!txDetailsResponse.ok) {
            const errorData = await txDetailsResponse.text();
            console.error("Transaction details error:", errorData);
            return res.status(txDetailsResponse.status).json({ 
              error: "Transaction details error", 
              details: errorData 
            });
          }
          
          const txData = await txDetailsResponse.json() as any;
          console.log("Transaction details received:", txData);
          
          // Format the transaction details into a readable response
          const formattedResponse = `Transaction Details: ${txId.substring(0, 10)}...${txId.substring(txId.length - 10)}\n\n` +
            `Status: ${txData.confirmed ? 'Confirmed' : 'Pending'}\n` +
            `Confirmations: ${txData.confirmations}\n` +
            `Block Height: ${txData.blockHeight || 'N/A'}\n` +
            `Amount: ${txData.amount} ${blockchain}\n` +
            `Fee: ${txData.fee} ${blockchain}\n` +
            `Time: ${new Date(txData.timestamp * 1000).toLocaleString()}\n\n` +
            `From: ${txData.inputs.length} input(s)\n` +
            `To: ${txData.outputs.length} output(s)`;
          
          return res.json({
            response: formattedResponse,
            txData: txData,
            source: "crypto_transaction_details"
          });
        } catch (txDetailsError) {
          console.error("Error fetching transaction details:", txDetailsError);
          // Fall back to standard AI completion if transaction details fails
        }
      }
      
      // Check for DRC20 token info requests
      if (req.body.drc20Ticker) {
        try {
          const ticker = req.body.drc20Ticker;
          
          // Call the DRC20 token info endpoint
          const tokenInfoUrl = `${baseApiUrl}/${apiVersion}/drc20/token-info`;
          const tokenInfoResponse = await fetch(tokenInfoUrl, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
              ticker
            })
          });
          
          if (!tokenInfoResponse.ok) {
            const errorData = await tokenInfoResponse.text();
            console.error("DRC20 token info error:", errorData);
            return res.status(tokenInfoResponse.status).json({ 
              error: "DRC20 token info error", 
              details: errorData 
            });
          }
          
          const tokenData = await tokenInfoResponse.json() as any;
          console.log("DRC20 token info received:", tokenData);
          
          // Format the token info into a readable response
          const formattedResponse = `DRC20 Token: ${tokenData.ticker}\n\n` +
            `Total Supply: ${tokenData.supply}\n` +
            `Max Supply: ${tokenData.limit}\n` +
            `Minted: ${tokenData.minted} (${((tokenData.minted / tokenData.limit) * 100).toFixed(2)}%)\n` +
            `Holders: ${tokenData.holders}\n` +
            `Deployer: ${tokenData.deployer.slice(0, 10)}...${tokenData.deployer.slice(-10)}\n` +
            `Inscription ID: ${tokenData.inscriptionId}\n` +
            `Deployed: ${new Date(tokenData.timestamp).toLocaleString()}`;
          
          return res.json({
            response: formattedResponse,
            tokenData: tokenData,
            source: "crypto_drc20_info"
          });
        } catch (tokenInfoError) {
          console.error("Error fetching DRC20 token info:", tokenInfoError);
          // Fall back to standard AI completion if token info fails
        }
      }
      
      // If crypto market data is requested, handle that request
      if (useCryptoData === true) {
        try {
          const coinSymbol = req.body.coin || "DOGE";
          
          // Call the crypto market data endpoint
          const marketDataUrl = `${baseApiUrl}/${apiVersion}/crypto/market-data`;
          const marketDataResponse = await fetch(marketDataUrl, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
              symbol: coinSymbol
            })
          });
          
          if (!marketDataResponse.ok) {
            const errorData = await marketDataResponse.text();
            console.error("Crypto.com Market Data error:", errorData);
            return res.status(marketDataResponse.status).json({ 
              error: "Crypto.com Market Data error", 
              details: errorData 
            });
          }
          
          const marketData = await marketDataResponse.json() as any;
          console.log("Crypto.com Market Data received:", marketData);
          
          // Format the market data into a readable response
          const formattedResponse = `${marketData.name} (${marketData.symbol}) Market Data:\n\n` +
            `Current Price: $${marketData.price.usd}\n` +
            `24h Change: ${marketData.price_change_24h}%\n` +
            `Market Cap: $${marketData.market_cap.usd}\n` +
            `Volume (24h): $${marketData.volume_24h.usd}\n` +
            `Circulating Supply: ${marketData.circulating_supply} ${marketData.symbol}\n` +
            `Last Updated: ${new Date(marketData.last_updated).toLocaleString()}`;
          
          return res.json({
            response: formattedResponse,
            marketData: marketData,
            source: "crypto_market_data"
          });
        } catch (marketDataError) {
          console.error("Error with market data:", marketDataError);
          // Fall back to standard AI completion if market data fails
        }
      }
      
      // Use standard AI completion for all other cases
      // Select appropriate model if specified
      const agentModel = model || "crypto-agent-v1";
      
      console.log(`Using Crypto.com AI Agent model: ${agentModel}`);
      
      // Prepare the completion request URL
      const completionUrl = `${baseApiUrl}/${apiVersion}/chat/completions`;
      
      const response = await fetch(completionUrl, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          model: agentModel,
          messages: [
            {
              role: "system",
              content: "You are DogeSeekAI, a helpful assistant focused on Dogecoin wallet operations and cryptocurrency information. Keep responses concise and relevant to cryptocurrency management."
            },
            {
              role: "user",
              content: message
            }
          ],
          temperature: 0.7,
          max_tokens: 500,
          top_p: 0.95,
          allow_fallback: true
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Crypto.com AI Agent error:", errorData);
        return res.status(response.status).json({ 
          error: "Crypto.com AI Agent error", 
          details: errorData 
        });
      }
      
      const data = await response.json() as any;
      console.log("Crypto.com AI Agent response received from model:", agentModel);
      
      // Extract the response text from the agent's response format
      if (data.choices && data.choices.length > 0 && data.choices[0].message) {
        return res.json({ 
          response: data.choices[0].message.content,
          model: agentModel,
          raw: data,
          source: "crypto_ai_agent"
        });
      } else {
        return res.status(500).json({ 
          error: "Unexpected Crypto.com AI Agent response format", 
          data 
        });
      }
    } catch (error) {
      console.error("Error testing Crypto.com AI Agent:", error);
      return res.status(500).json({ 
        error: "Error testing Crypto.com AI Agent", 
        details: String(error) 
      });
    }
  });
  
  // Test Custom Model endpoint
  app.post("/api/test-custom", async (req, res) => {
    try {
      const { message, apiKey, endpoint } = req.body;
      
      if (!apiKey) {
        return res.status(400).json({ error: "API key is required" });
      }
      
      if (!endpoint) {
        return res.status(400).json({ error: "Endpoint URL is required" });
      }
      
      // Assume OpenAI-compatible API format by default
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "custom-model", // This should be configured based on the endpoint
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
        })
      });
      
      if (!response.ok) {
        const errorData = await response.text();
        console.error("Custom API error:", errorData);
        return res.status(response.status).json({ error: "Custom API error", details: errorData });
      }
      
      const data = await response.json() as any;
      console.log("Custom model response received");
      
      // Try to extract response from standard OpenAI format first
      if (data && 
          typeof data === 'object' && 
          'choices' in data && 
          Array.isArray(data.choices) &&
          data.choices.length > 0 &&
          typeof data.choices[0] === 'object' &&
          data.choices[0] !== null &&
          'message' in data.choices[0] &&
          typeof data.choices[0].message === 'object' &&
          data.choices[0].message !== null &&
          'content' in data.choices[0].message &&
          typeof data.choices[0].message.content === 'string') {
        return res.json({ 
          response: data.choices[0].message.content,
          raw: data
        });
      }
      
      // If not in standard format, return the raw data and let client handle it
      return res.json({ 
        response: "Response received in non-standard format. See raw response for details.",
        raw: data
      });
    } catch (error) {
      console.error("Error testing Custom API:", error);
      return res.status(500).json({ error: "Error testing Custom API", details: String(error) });
    }
  });

  // Wallet routes
  app.get("/api/wallets", async (_req, res) => {
    const wallets = await storage.listWallets();
    res.json(wallets);
  });

  app.get("/api/wallets/:id", async (req, res) => {
    const wallet = await storage.getWallet(parseInt(req.params.id));
    if (!wallet) {
      res.status(404).json({ message: "Wallet not found" });
      return;
    }
    res.json(wallet);
  });

  app.post("/api/wallets", async (req, res) => {
    try {
      const wallet = insertWalletSchema.parse(req.body);
      const created = await storage.createWallet(wallet);
      res.status(201).json(created);
    } catch (e) {
      if (e instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid wallet data", errors: e.errors });
        return;
      }
      throw e;
    }
  });

  // Transaction routes
  app.get("/api/wallets/:id/transactions", async (req, res) => {
    const transactions = await storage.getTransactions(parseInt(req.params.id));
    res.json(transactions);
  });

  app.post("/api/transactions", async (req, res) => {
    try {
      const transaction = insertTransactionSchema.parse(req.body);
      const created = await storage.createTransaction(transaction);
      res.status(201).json(created);
    } catch (e) {
      if (e instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid transaction data", errors: e.errors });
        return;
      }
      throw e;
    }
  });

  // Inscription routes
  app.get("/api/wallets/:id/inscriptions", async (req, res) => {
    const inscriptions = await storage.getInscriptions(parseInt(req.params.id));
    res.json(inscriptions);
  });

  // Contact routes
  app.get("/api/wallets/:id/contacts", async (req, res) => {
    const contacts = await storage.listContacts(parseInt(req.params.id));
    res.json(contacts);
  });

  app.get("/api/contacts/:id", async (req, res) => {
    const contact = await storage.getContact(parseInt(req.params.id));
    if (!contact) {
      res.status(404).json({ message: "Contact not found" });
      return;
    }
    res.json(contact);
  });

  app.post("/api/contacts", async (req, res) => {
    try {
      const contact = insertContactSchema.parse(req.body);
      const created = await storage.createContact(contact);
      res.status(201).json(created);
    } catch (e) {
      if (e instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid contact data", errors: e.errors });
        return;
      }
      throw e;
    }
  });

  app.get("/api/contacts/search", async (req, res) => {
    const { walletId, query } = req.query;
    if (!walletId || typeof walletId !== 'string') {
      res.status(400).json({ message: "walletId is required" });
      return;
    }

    const parsedWalletId = parseInt(walletId);
    if (typeof query === 'string') {
      // Try to find by name first
      const contactByName = await storage.getContactByName(query, parsedWalletId);
      if (contactByName) {
        res.json(contactByName);
        return;
      }
      // Then try by address
      const contactByAddress = await storage.getContactByAddress(query, parsedWalletId);
      if (contactByAddress) {
        res.json(contactByAddress);
        return;
      }
    }
    res.status(404).json({ message: "Contact not found" });
  });

  app.delete("/api/contacts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteContact(id);
      res.status(204).end();
    } catch (e) {
      console.error("Error deleting contact:", e);
      res.status(500).json({ message: "Failed to delete contact" });
    }
  });
  
  // Exchange rate API endpoint
  app.get("/api/exchange-rate/doge", async (_req, res) => {
    try {
      // Try multiple API sources for price data
      
      // Try CoinGecko API first
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
        
        const cgResponse = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=dogecoin&vs_currencies=usd", {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0 DogeWallet Application'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (cgResponse.ok) {
          const cgData = await cgResponse.json() as Record<string, { usd: number }>;
          
          if (cgData && 'dogecoin' in cgData && typeof cgData.dogecoin?.usd === 'number') {
            const price = cgData.dogecoin.usd;
            console.log(`Fetched DOGE price from CoinGecko: $${price}`);
            return res.json({ 
              rate: price,
              source: "coingecko-api" 
            });
          }
        } else {
          console.error(`CoinGecko API responded with status: ${cgResponse.status}`);
        }
      } catch (cgError) {
        console.error("Error fetching from CoinGecko API:", cgError);
      }
      
      // Try SoChain API
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
        
        const apiResponse = await fetch("https://sochain.com/api/v2/get_price/DOGE/USD", {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0 DogeWallet Application'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (apiResponse.ok) {
          const apiData = await apiResponse.json() as { 
            status?: string, 
            data?: { 
              prices?: Array<{price_base: string, price: string}>
            } 
          };
          
          if (apiData?.status === "success" && apiData?.data?.prices) {
            const prices = apiData.data.prices;
            const sochainPrice = prices.find(p => p.price_base === "sochain");
            
            if (sochainPrice && typeof sochainPrice.price === 'string') {
              const price = parseFloat(sochainPrice.price);
              console.log(`Fetched DOGE price from SoChain API: $${price}`);
              return res.json({ 
                rate: price,
                source: "sochain-api" 
              });
            }
          } else {
            console.error("SoChain API response missing expected data structure:", apiData);
          }
        } else {
          console.error(`SoChain API responded with status: ${apiResponse.status}`);
        }
      } catch (apiError) {
        console.error("Error fetching from SoChain API:", apiError);
      }
      
      // Try Binance API
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
        
        const binanceResponse = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=DOGEUSDT", {
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'Mozilla/5.0 DogeWallet Application'
          },
          signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (binanceResponse.ok) {
          const binanceData = await binanceResponse.json() as { symbol?: string, price?: string };
          
          if (binanceData && typeof binanceData.price === 'string') {
            const price = parseFloat(binanceData.price);
            console.log(`Fetched DOGE price from Binance API: $${price}`);
            return res.json({ 
              rate: price,
              source: "binance-api" 
            });
          }
        } else {
          console.error(`Binance API responded with status: ${binanceResponse.status}`);
        }
      } catch (binanceError) {
        console.error("Error fetching from Binance API:", binanceError);
      }
      
      // Fallback to HTML parsing from SoChain
      try {
        const response = await fetch("https://sochain.com/DOGE");
        const html = await response.text();
        
        // First pattern: look for "Price" followed by a value in USD
        const priceRegex = /Price\s*<\/div>\s*<div[^>]*>\s*([\d.]+)\s*USD/i;
        const match = html.match(priceRegex);
        
        if (match && match[1]) {
          const price = parseFloat(match[1]);
          console.log(`Parsed DOGE price from HTML: $${price}`);
          return res.json({ 
            rate: price,
            source: "sochain-html-primary" 
          });
        }
        
        // Try an alternative regex pattern
        const altPriceRegex = /<span[^>]*id="price"[^>]*>\s*([\d.]+)\s*<\/span>/i;
        const altMatch = html.match(altPriceRegex);
        
        if (altMatch && altMatch[1]) {
          const price = parseFloat(altMatch[1]);
          console.log(`Parsed DOGE price from HTML (alt method): $${price}`);
          return res.json({ 
            rate: price,
            source: "sochain-html-alt" 
          });
        }
      } catch (htmlError) {
        console.error("Error parsing HTML:", htmlError);
      }
      
      // Static fallback rate as last resort
      console.log("All exchange rate sources failed, using fallback rate.");
      return res.json({ 
        rate: 0.12, 
        source: "default-fallback" 
      });
    } catch (error) {
      console.error("Error fetching exchange rate:", error);
      return res.status(500).json({ 
        rate: 0.12, 
        error: "Failed to fetch exchange rate",
        source: "error-fallback" 
      });
    }
  });

  // Fee rate API endpoint
  app.get("/api/fee-rate/doge", async (_req, res) => {
    try {
      // In a production environment, this would fetch from a Dogecoin node
      // For now, we'll provide a simulated fee rate based on network factors
      
      // Base rate (in DOGE per kB)
      const baseRate = 0.042;
      
      // Simulate network congestion based on time of day and random factors
      const hour = new Date().getHours();
      let congestionFactor = 1.0;
      
      // Simulate peak hours
      if ((hour >= 8 && hour <= 10) || (hour >= 16 && hour <= 18)) {
        congestionFactor += 0.05; // 5% higher fees during peak hours
      }
      
      // Add random variation for realism
      const randomVariation = Math.random() * 0.2 - 0.1; // -10% to +10% variation
      const recommendedRate = parseFloat((baseRate * congestionFactor * (1 + randomVariation)).toFixed(4));
      
      console.log(`Calculated DOGE fee rate: ${recommendedRate} DOGE/kB (simulated)`);
      
      return res.json({
        rate: recommendedRate,
        units: "DOGE/kB",
        source: "node-simulation"
      });
    } catch (error) {
      console.error("Error calculating fee rate:", error);
      return res.status(500).json({
        rate: 0.042,
        units: "DOGE/kB",
        error: "Failed to calculate fee rate",
        source: "fallback"
      });
    }
  });

  // Health check endpoints
  app.get("/api/health", (_req, res) => {
    res.json({ 
      status: "healthy",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development"
    });
  });
  
  // Debug endpoint
  app.get("/api/debug", (_req, res) => {
    const memoryUsage = process.memoryUsage();
    res.json({
      status: "debug",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
      uptime: process.uptime(),
      memory: {
        rss: Math.round(memoryUsage.rss / 1024 / 1024) + "MB",
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024) + "MB",
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024) + "MB"
      },
      versions: {
        node: process.version,
        v8: process.versions.v8
      }
    });
  });

  // Mobile health check with minimal response
  app.get("/text/health", (_req, res) => {
    res.set('Content-Type', 'text/plain');
    res.send('healthy');
  });

  // Mobile debug endpoint with minimal text response
  app.get("/text/debug", (_req, res) => {
    res.set('Content-Type', 'text/plain');
    const memUsage = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
    res.send(`healthy\nuptime: ${Math.round(process.uptime())}s\nmem: ${memUsage}MB`);
  });
  
  // Direct path to check connection status (works without needing SSL)
  app.get("/connection", (req, res) => {
    res.set('Content-Type', 'text/plain');
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.set('Pragma', 'no-cache');
    res.set('Expires', '0');
    
    const timestamp = new Date().toISOString();
    const uptime = Math.round(process.uptime());
    const memUsage = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
    
    res.send(`DogeWallet Connection Test: Success\nTimestamp: ${timestamp}\nUptime: ${uptime}s\nMemory: ${memUsage}MB`);
  });
  
  // Special route for handling SSL errors in mobile Replit webview
  app.get("/no-ssl", (req, res) => {
    res.sendFile(path.join(__dirname, '../public/no-ssl.html'));
  });
  
  // Basic connection check for mobile Replit webview
  app.get("/replit-check", (req, res) => {
    res.sendFile(path.join(__dirname, '../public/replit-check.html'));
  });
  
  // Loading page for initial app load with Doge theme
  app.get("/loading", (req, res) => {
    res.sendFile(path.join(__dirname, '../public/doge-loading.html'));
  });
  
  // SSL error fallback page
  app.get("/ssl-check", (req, res) => {
    // Get user agent for debugging
    const userAgent = req.headers['user-agent'] || '';
    const protocol = req.headers['x-forwarded-proto'] as string || req.protocol;
    const isMobile = (req as any).isMobile || false;
    const isReplitApp = (req as any).isReplitApp || false;
    
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests">
        <title>DogeWallet SSL Check</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #f9d14b;
            color: #333;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            padding: 20px;
            text-align: center;
          }
          .logo {
            width: 120px;
            height: 120px;
            margin-bottom: 20px;
          }
          h1 {
            font-size: 24px;
            margin-bottom: 10px;
          }
          p {
            font-size: 16px;
            line-height: 1.5;
            margin-bottom: 20px;
          }
          .button {
            background-color: #ff8c00;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            font-size: 16px;
            cursor: pointer;
            text-decoration: none;
            margin-top: 10px;
            display: inline-block;
          }
          .buttons {
            display: flex;
            flex-direction: column;
            gap: 10px;
            margin: 20px 0;
          }
          .status {
            margin-top: 30px;
            font-size: 14px;
            color: #666;
          }
          .debug-info {
            margin-top: 20px;
            padding: 10px;
            background: rgba(255,255,255,0.5);
            border-radius: 8px;
            font-size: 12px;
            text-align: left;
          }
        </style>
      </head>
      <body>
        <div class="logo">
          <svg viewBox="0 0 24 24" fill="#ff8c00">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/>
            <circle cx="12" cy="12" r="5" fill="#ff8c00"/>
          </svg>
        </div>
        <h1>DogeWallet Connection Check</h1>
        <p>Testing secure connection to wallet server...</p>
        
        <div class="buttons">
          <a href="/" class="button">Go to DogeWallet</a>
          <a href="/text/health" class="button">Check Connection</a>
          <a href="https://doge-wallet.replit.dev" class="button">Open in External Browser</a>
        </div>
        
        <div class="status" id="status">Status: Checking connection...</div>
        
        <div class="debug-info">
          <strong>Debug Info:</strong><br>
          Protocol: ${protocol}<br>
          Mobile: ${isMobile ? 'Yes' : 'No'}<br>
          Replit App: ${isReplitApp ? 'Yes' : 'No'}<br>
          User-Agent: ${userAgent.substring(0, 50)}...
        </div>
        
        <script>
          // Try to fetch the health endpoint to check connection
          fetch('/text/health')
            .then(response => response.text())
            .then(data => {
              document.getElementById('status').textContent = 'Status: Connected! ' + data;
              
              // Redirect after successful connection
              // Only redirect if we're not in the Replit mobile webview (which has SSL issues)
              const isReplitWebview = ${!!(isMobile && isReplitApp)};
              if (!isReplitWebview) {
                setTimeout(() => {
                  window.location.href = '/';
                }, 2000);
              } else {
                document.getElementById('status').textContent += 
                  ' - For best experience, use "Open in External Browser" button.';
              }
            })
            .catch(error => {
              document.getElementById('status').textContent = 'Status: Connection issue. ' + error.message;
            });
        </script>
      </body>
      </html>
    `;
    res.send(html);
  });
  
  // Handle error routes with specific SSL info for mobile
  app.get("/mobile-error", (req, res) => {
    // Serve our static mobile error page
    res.sendFile(path.join(__dirname, '../public/mobile-error.html'));
  });
  
  // Dogecoin-themed error page for all error types
  app.get("/doge-error", (req, res) => {
    res.sendFile(path.join(__dirname, '../public/doge-error.html'));
  });
  
  // Add a general error handler route
  app.use((req, res, next) => {
    // Only intercept for error status codes 
    const startTime = Date.now();
    
    // Store the original methods
    const originalStatus = res.status;
    const originalSend = res.send;
    const originalJson = res.json;
    const originalEnd = res.end;
    
    // Override the status method
    res.status = function(code: number) {
      res.statusCode = code;
      return originalStatus.call(res, code);
    };
    
    // If it's an error response, we might want to redirect to our error page
    const handleErrorResponse = () => {
      // Skip redirects, already redirected responses, or non-HTML requests
      if (res.headersSent || res.statusCode < 400 || 
          req.path.startsWith('/api/') || req.path.startsWith('/text/') ||
          req.path === '/doge-error' || req.path === '/ssl-check') {
        return;
      }
      
      // For mobile users or non-API requests with error status
      const userAgent = req.headers['user-agent'] || '';
      const isMobile = /Mobile|Android|iPhone|iPad|iPod|Windows Phone/i.test(userAgent);
      const isReplitApp = /Replit|replit.com/i.test(userAgent);
      
      if (res.statusCode >= 400) {
        let errorType = 'Server Error';
        if (res.statusCode === 404) errorType = 'Not Found';
        else if (res.statusCode === 403) errorType = 'Forbidden';
        else if (res.statusCode === 401) errorType = 'Unauthorized';
        else if (res.statusCode >= 400 && res.statusCode < 500) errorType = 'Client Error';
        
        const redirectUrl = `/doge-error?type=${encodeURIComponent(errorType)}&message=${encodeURIComponent('Status code: ' + res.statusCode)}`;
        
        // If it's a Replit webview with SSL issues, use special treatment
        if (isMobile && isReplitApp && (req.path === '/' || req.path === '/index.html')) {
          return res.redirect('/ssl-check');
        }
        
        // Otherwise use our Doge error page
        return res.redirect(redirectUrl);
      }
    };
    
    // Override response methods to catch errors
    res.send = function(body?: any) {
      handleErrorResponse();
      return originalSend.call(res, body);
    };
    
    res.json = function(body?: any) {
      handleErrorResponse();
      return originalJson.call(res, body);
    };
    
    // Override the end method
    res.end = function(this: any, chunk?: any, encodingOrCallback?: BufferEncoding | (() => void), callback?: () => void) {
      const actualEncoding = typeof encodingOrCallback === 'string' ? encodingOrCallback as BufferEncoding : undefined;
      const actualCallback = typeof encodingOrCallback === 'function' ? encodingOrCallback : callback;
      handleErrorResponse();
      // Pass arguments using our properly typed variables
      if (chunk === undefined && actualEncoding === undefined && actualCallback === undefined) {
        return originalEnd.call(this, null);  // Pass null as first argument
      } else if (actualEncoding === undefined && actualCallback === undefined) {
        return originalEnd.call(this, chunk, null, null);  // Pass null for missing parameters
      } else if (actualCallback === undefined) {
        return originalEnd.call(this, chunk, actualEncoding as BufferEncoding, null);  // Pass null for callback
      } else {
        return originalEnd.call(this, chunk, actualEncoding as BufferEncoding, actualCallback);
      }
    };
    
    next();
  });
  
  // API endpoint for Chain data from chainid.network
  app.get("/api/chains", async (_req, res) => {
    try {
      // Import the CHAINS object from the relative path
      const { CHAINS, getMainnets, getTestnets } = await import("../client/src/constants/chain.constants");
      
      // Return all chains, with options to filter
      res.json({
        chains: CHAINS,
        mainnets: getMainnets(),
        testnets: getTestnets(),
        count: Object.keys(CHAINS).length
      });
    } catch (error) {
      console.error("Error fetching chain data:", error);
      res.status(500).json({ error: "Failed to load blockchain network data" });
    }
  });
  
  // API endpoint for specific chain by ID
  app.get("/api/chains/:chainId", async (req, res) => {
    try {
      const chainId = parseInt(req.params.chainId);
      if (isNaN(chainId)) {
        return res.status(400).json({ error: "Chain ID must be a number" });
      }
      
      // Import the getChainById function
      const { getChainById } = await import("../client/src/constants/chain.constants");
      const chain = getChainById(chainId);
      
      if (!chain) {
        return res.status(404).json({ error: "Chain not found" });
      }
      
      res.json(chain);
    } catch (error) {
      console.error(`Error fetching chain with ID ${req.params.chainId}:`, error);
      res.status(500).json({ error: "Failed to load chain data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}