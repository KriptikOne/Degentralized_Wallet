import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertWalletSchema, insertTransactionSchema, insertContactSchema } from "@shared/schema";
import { z } from "zod";
import fetch from "node-fetch";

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

  const httpServer = createServer(app);
  return httpServer;
}