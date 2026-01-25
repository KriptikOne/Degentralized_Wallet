/**
 * Rate Service
 * 
 * This service provides background fetching of exchange rates and network fee rates
 * to ensure they are always up-to-date and available, even when APIs are throttling requests.
 */

// Cache for exchange rates and fee rates to avoid API throttling
export interface RateCache {
  rate: number;
  timestamp: number;
  source: string;
}

export const exchangeRateCache: RateCache = {
  rate: 0.123, // Default/fallback value
  timestamp: 0,
  source: 'initial'
};

export const feeRateCache: RateCache = {
  rate: 0.042, // Default/fallback value
  timestamp: 0,
  source: 'initial'
};

// Time constants for cache validity and refresh
const CACHE_VALID_DURATION = 15 * 60 * 1000; // 15 minutes
const BACKGROUND_REFRESH_INTERVAL = 10 * 60 * 1000; // 10 minutes
const API_REQUEST_TIMEOUT = 6000; // 6 seconds

/**
 * Fetch the current Dogecoin exchange rate from multiple sources
 * @returns The exchange rate in USD or undefined if all APIs fail
 */
export async function fetchExchangeRate(): Promise<number | undefined> {
  try {
    // Try CoinGecko API first
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT);
      
      const cgResponse = await fetch("https://api.coingecko.com/api/v3/simple/price?ids=dogecoin&vs_currencies=usd", {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 Degentralized Wallet Application'
        },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (cgResponse.ok) {
        const cgData = await cgResponse.json() as Record<string, { usd: number }>;
        
        if (cgData && 'dogecoin' in cgData && typeof cgData.dogecoin?.usd === 'number') {
          const price = cgData.dogecoin.usd;
          console.log(`Background fetch: DOGE price from CoinGecko: $${price}`);
          
          // Update the cache
          exchangeRateCache.rate = price;
          exchangeRateCache.timestamp = Date.now();
          exchangeRateCache.source = "coingecko-api";
          
          return price;
        }
      } else {
        console.warn(`Background fetch: CoinGecko API responded with status: ${cgResponse.status}`);
      }
    } catch (cgError) {
      console.warn("Background fetch: Error fetching from CoinGecko API:", cgError);
    }
    
    // Try SoChain API
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT);
      
      const apiResponse = await fetch("https://sochain.com/api/v2/get_price/DOGE/USD", {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 Degentralized Wallet Application'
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
          const priceData = apiData.data.prices.find(p => p.price_base === "USD");
          if (priceData && priceData.price) {
            const price = parseFloat(priceData.price);
            if (!isNaN(price) && price > 0) {
              console.log(`Background fetch: DOGE price from SoChain: $${price}`);
              
              // Update the cache
              exchangeRateCache.rate = price;
              exchangeRateCache.timestamp = Date.now();
              exchangeRateCache.source = "sochain-api";
              
              return price;
            }
          }
        }
      }
    } catch (soChainError) {
      console.warn("Background fetch: Error fetching from SoChain API:", soChainError);
    }
    
    // Try Binance API as a final backup
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT);
      
      const binanceResponse = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=DOGEUSDT", {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Mozilla/5.0 Degentralized Wallet Application'
        },
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (binanceResponse.ok) {
        const binanceData = await binanceResponse.json() as { symbol?: string, price?: string };
        
        if (binanceData && binanceData.symbol === "DOGEUSDT" && binanceData.price) {
          const price = parseFloat(binanceData.price);
          if (!isNaN(price) && price > 0) {
            console.log(`Background fetch: DOGE price from Binance: $${price}`);
            
            // Update the cache
            exchangeRateCache.rate = price;
            exchangeRateCache.timestamp = Date.now();
            exchangeRateCache.source = "binance-api";
            
            return price;
          }
        }
      }
    } catch (binanceError) {
      console.warn("Background fetch: Error fetching from Binance API:", binanceError);
    }
    
    return undefined;
  } catch (error) {
    console.error("Background fetch: Exchange rate fetch failed:", error);
    return undefined;
  }
}

/**
 * Fetch the current Dogecoin fee rate estimate
 * @returns The estimated fee rate in DOGE/kB or undefined if the API fails
 */
export async function fetchFeeRate(): Promise<number | undefined> {
  try {
    // Try to estimate fee rate using CoinGecko market data
    try {
      // Use CoinGecko market data to estimate a reasonable fee rate
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_REQUEST_TIMEOUT);
      
      const response = await fetch('https://api.coingecko.com/api/v3/coins/dogecoin', {
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.json();
        
        if (data && data.market_data) {
          const volume24h = data.market_data.total_volume?.usd || 0;
          const marketCap = data.market_data.market_cap?.usd || 1;
          
          if (volume24h > 0) {
            // Calculate volume to market cap ratio (higher ratio suggests more network activity)
            const volumeToMarketCapRatio = volume24h / marketCap;
            
            // Base fee adjusts with network activity while staying within reasonable bounds
            // Typical Dogecoin fee is around 0.01-0.05 DOGE/kB
            const baseFeeInDoge = 0.01;
            const activityMultiplier = Math.min(1 + volumeToMarketCapRatio * 10, 5);
            const estimatedFeeRate = baseFeeInDoge * activityMultiplier;
            
            // Ensure the fee is reasonable (between 0.01 and 0.2 DOGE/kB)
            const feeRate = Math.min(Math.max(estimatedFeeRate, 0.01), 0.2);
            
            // Format to 4 decimal places for consistency
            const formattedRate = parseFloat(feeRate.toFixed(4));
            
            console.log(`Background fetch: Estimated DOGE fee rate: ${formattedRate} DOGE/kB`);
            
            // Update the cache
            feeRateCache.rate = formattedRate;
            feeRateCache.timestamp = Date.now();
            feeRateCache.source = "coingecko-api-market";
            
            return formattedRate;
          }
        }
      }
    } catch (apiError) {
      console.warn("Background fetch: CoinGecko API error for fee estimation:", apiError);
    }
    
    return undefined;
  } catch (error) {
    console.error("Background fetch: Fee rate fetch failed:", error);
    return undefined;
  }
}

/**
 * Check if a cached rate is still valid
 * @param cache The rate cache to check
 * @returns True if the cache is still valid, false otherwise
 */
function isCacheValid(cache: RateCache): boolean {
  const now = Date.now();
  return (
    cache.timestamp > 0 && 
    (now - cache.timestamp) < CACHE_VALID_DURATION &&
    cache.rate > 0
  );
}

/**
 * Initialize the rate service and start background refresh
 */
export function initRateService(): void {
  console.log('Rate service initializing...');
  
  // Perform an initial fetch
  Promise.all([
    fetchExchangeRate(),
    fetchFeeRate()
  ]).then(([exchangeRate, feeRate]) => {
    console.log('Initial rate fetch complete:', {
      exchangeRate: exchangeRate || 'failed',
      feeRate: feeRate || 'failed'
    });
  });
  
  // Set up the background refresh interval
  setInterval(async () => {
    console.log('Background rate refresh starting...');
    
    // Only refresh exchange rate if cache is invalid or nearly expired
    if (!isCacheValid(exchangeRateCache)) {
      const exchangeRate = await fetchExchangeRate();
      console.log('Background exchange rate refresh:', exchangeRate || 'failed');
    }
    
    // Only refresh fee rate if cache is invalid or nearly expired
    if (!isCacheValid(feeRateCache)) {
      const feeRate = await fetchFeeRate();
      console.log('Background fee rate refresh:', feeRate || 'failed');
    }
  }, BACKGROUND_REFRESH_INTERVAL);
}