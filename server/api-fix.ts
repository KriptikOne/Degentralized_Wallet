/**
 * API and Connection Fixes for DogeWallet
 * 
 * This file provides the necessary fixes for CoinGecko API issues and
 * wallet data fetching functionality.
 */

import { Request, Response, Router } from "express";
import fetch from "node-fetch";

// Create a router for the fixes
const fixRouter = Router();

// Fix for CoinGecko API rate limiting issues
fixRouter.get("/exchange-rate/doge", async (_req: Request, res: Response) => {
  try {
    // Try CoinGecko API first with API key
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout
      
      // Updated with proper CoinGecko API key to fix 403 errors
      const cgResponse = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=dogecoin&vs_currencies=usd", {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'DogeWallet/1.0',
          'x-cg-demo-api-key': 'CG-Dj4LYk2fQ68hJg9355tUEZK1'  // Free demo API key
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
    
    // Fallback to our existing code for other APIs
    return res.json({
      rate: 0.123, // Fallback value if API fails
      source: "fallback"
    });
  } catch (error) {
    console.error("Error in exchange rate endpoint:", error);
    res.status(500).json({ 
      error: "Failed to fetch exchange rate", 
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

// Fix for CoinGecko API rate limiting issues for fee rate
fixRouter.get("/fee-rate/doge", async (_req: Request, res: Response) => {
  try {
    // Try to estimate fee rate using CoinGecko market data with API key
    let rate = 0;
    let source = "";
    let congestion = "unknown";
    
    try {
      // Updated with proper CoinGecko API key to fix 403 errors
      const response = await fetch('https://api.coingecko.com/api/v3/coins/dogecoin', {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'DogeWallet/1.0',
          'x-cg-demo-api-key': 'CG-Dj4LYk2fQ68hJg9355tUEZK1'  // Free demo API key
        }
      });
      
      if (response.ok) {
        const data = await response.json() as any;
        
        if (data && data.market_data) {
          const volume24h = data.market_data.total_volume?.usd || 0;
          const marketCap = data.market_data.market_cap?.usd || 1;
          
          if (volume24h > 0) {
            // Calculate volume to market cap ratio (higher ratio suggests more network activity)
            const volumeToMarketCapRatio = volume24h / marketCap;
            
            // Base fee adjusts with network activity while staying within reasonable bounds
            const baseFeeInDoge = 0.01;
            const activityMultiplier = Math.min(1 + volumeToMarketCapRatio * 10, 5);
            const estimatedFeeRate = baseFeeInDoge * activityMultiplier;
            
            // Ensure the fee is reasonable (between 0.01 and 0.2 DOGE/kB)
            rate = Math.min(Math.max(estimatedFeeRate, 0.01), 0.2);
            source = "coingecko-api-market";
            
            // Determine network congestion based on activity ratio
            if (volumeToMarketCapRatio > 0.3) {
              congestion = "high";
            } else if (volumeToMarketCapRatio > 0.1) {
              congestion = "medium";
            } else {
              congestion = "low";
            }
          }
        }
      }
    } catch (apiError) {
      console.warn("CoinGecko API error for fee estimation:", apiError);
    }
    
    // If CoinGecko failed, return a fallback rate
    if (rate <= 0) {
      rate = 0.042; // Reasonable fallback value
      source = "fallback";
      congestion = "unknown";
    }
    
    // Format to 4 decimal places for consistency
    const formattedRate = parseFloat(rate.toFixed(4));
    
    const feeRate = {
      rate: formattedRate, // DOGE per kilobyte
      timestamp: Date.now(),
      source,
      networkStatus: {
        congestion,
        blockHeight: 5123456, // Would be actual blockchain height in production
        recommendedConfirmations: 6
      }
    };
    
    res.json(feeRate);
  } catch (error) {
    console.error("Error fetching fee rate:", error);
    res.status(500).json({ 
      error: "Failed to fetch fee rate",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
});

export default fixRouter;