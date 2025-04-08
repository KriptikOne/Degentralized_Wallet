/**
 * Rate Service - Centralized service for handling exchange rates and fee rates
 * This service ensures consistent rates across all components of the application.
 */

import React from "react";
import { queryClient } from "./queryClient";

// Initial default values
const INITIAL_EXCHANGE_RATE = 0.12; // USD/DOGE - Initial value before first API fetch
const INITIAL_FEE_RATE = 0.02; // DOGE/kB - Initial value before first API fetch

// Cache and storage keys
const STORAGE_KEY_LAST_EXCHANGE_RATE = "doge_last_exchange_rate";
const STORAGE_KEY_LAST_FEE_RATE = "doge_last_fee_rate";
const EXCHANGE_RATE_CACHE_TIME = 5 * 60 * 1000; // 5 minutes
const FEE_RATE_CACHE_TIME = 2 * 60 * 1000; // 2 minutes

// Interface for settings object
interface RateSettings {
  // Exchange rate settings
  manualRateOverride?: boolean;
  manualExchangeRate?: string;
  exchangeUpdateFrequency?: string;

  // Fee rate settings
  feeRateSettings?: {
    manualFeeRateOverride?: boolean;
    baseFeeRate?: string;
    preferSimulatedFeeRate?: boolean;
    feeUpdateFrequency?: string;
  };

  // API keys for rate services
  exchangeRateAPIKeys?: {
    coingecko?: string;
    sochain?: string;
    blockchair?: string;
    binance?: string;
  };
}

// Event listener for rate updates
type RateListener = (rate: number) => void;

class RateService {
  private static instance: RateService;

  // Current rates - initialize with stored values or defaults
  private currentExchangeRate: number;
  private currentFeeRate: number;

  // Last update timestamps
  private lastExchangeRateUpdate: number = 0;
  private lastFeeRateUpdate: number = 0;

  // Update intervals
  private exchangeRateInterval: NodeJS.Timeout | null = null;
  private feeRateInterval: NodeJS.Timeout | null = null;

  // Event listeners
  private exchangeRateListeners: RateListener[] = [];
  private feeRateListeners: RateListener[] = [];

  // Update in progress flags
  private exchangeRateUpdateInProgress: boolean = false;
  private feeRateUpdateInProgress: boolean = false;

  // Private constructor for singleton pattern
  private constructor() {
    // Initialize rates from localStorage or use initial defaults
    const storedExchangeRate = localStorage.getItem(
      STORAGE_KEY_LAST_EXCHANGE_RATE,
    );
    const storedFeeRate = localStorage.getItem(STORAGE_KEY_LAST_FEE_RATE);

    this.currentExchangeRate = storedExchangeRate
      ? parseFloat(storedExchangeRate)
      : INITIAL_EXCHANGE_RATE;
    this.currentFeeRate = storedFeeRate
      ? parseFloat(storedFeeRate)
      : INITIAL_FEE_RATE;

    console.log(`Initial exchange rate loaded: $${this.currentExchangeRate}`);
    console.log(`Initial fee rate loaded: ${this.currentFeeRate} DOGE/kB`);

    // Initialize with stored settings
    this.initializeFromSettings();

    // Listen for settings changes
    window.addEventListener("storage", this.handleStorageChange);
  }

  /**
   * Get the singleton instance of the RateService
   */
  public static getInstance(): RateService {
    if (!RateService.instance) {
      RateService.instance = new RateService();
    }
    return RateService.instance;
  }

  /**
   * Initialize the service from stored settings
   */
  private initializeFromSettings(): void {
    try {
      const settings = this.getSettings();

      // Set up initial intervals based on settings
      this.setupExchangeRateInterval(settings);
      this.setupFeeRateInterval(settings);

      // Fetch initial rates
      this.updateExchangeRate();
      this.updateFeeRate();
    } catch (error) {
      console.error("Error initializing RateService:", error);
    }
  }

  /**
   * Handle storage changes (when settings are updated)
   */
  private handleStorageChange = (e: StorageEvent): void => {
    if (e.key === "doge_settings") {
      const settings = this.getSettings();

      // Update manual rates if needed
      if (settings.manualRateOverride && settings.manualExchangeRate) {
        const manualRate = parseFloat(settings.manualExchangeRate);
        if (!isNaN(manualRate) && manualRate > 0) {
          this.setExchangeRate(manualRate);
        }
      }

      if (
        settings.feeRateSettings?.manualFeeRateOverride &&
        settings.feeRateSettings.baseFeeRate
      ) {
        const manualFeeRate = parseFloat(settings.feeRateSettings.baseFeeRate);
        if (!isNaN(manualFeeRate) && manualFeeRate > 0) {
          this.setFeeRate(manualFeeRate);
        }
      }

      // Update intervals
      this.setupExchangeRateInterval(settings);
      this.setupFeeRateInterval(settings);
    }
  };

  /**
   * Get current settings from localStorage
   */
  private getSettings(): RateSettings {
    try {
      const savedSettings = localStorage.getItem("doge_settings");
      if (savedSettings) {
        return JSON.parse(savedSettings);
      }
    } catch (error) {
      console.error("Error parsing settings:", error);
    }
    return {};
  }

  /**
   * Set up exchange rate update interval
   */
  private setupExchangeRateInterval(settings: RateSettings): void {
    // Clear existing interval
    if (this.exchangeRateInterval) {
      clearInterval(this.exchangeRateInterval);
      this.exchangeRateInterval = null;
    }

    // Don't set up interval if manual override is enabled
    if (settings.manualRateOverride) {
      return;
    }

    // Parse update frequency
    const frequency = parseInt(
      settings.exchangeUpdateFrequency || "180000",
      10,
    );

    // Set up new interval
    this.exchangeRateInterval = setInterval(() => {
      this.updateExchangeRate();
    }, frequency);
  }

  /**
   * Set up fee rate update interval
   */
  private setupFeeRateInterval(settings: RateSettings): void {
    // Clear existing interval
    if (this.feeRateInterval) {
      clearInterval(this.feeRateInterval);
      this.feeRateInterval = null;
    }

    // Don't set up interval if manual override is enabled
    if (settings.feeRateSettings?.manualFeeRateOverride) {
      return;
    }

    // Parse update frequency
    const frequency = parseInt(
      settings.feeRateSettings?.feeUpdateFrequency || "30000",
      10,
    );

    // Set up new interval
    this.feeRateInterval = setInterval(() => {
      this.updateFeeRate();
    }, frequency);
  }

  /**
   * Update the exchange rate from API
   */
  public async updateExchangeRate(): Promise<number> {
    // Skip if update is already in progress
    if (this.exchangeRateUpdateInProgress) {
      return this.currentExchangeRate;
    }

    // Check if manual override is enabled
    const settings = this.getSettings();
    if (settings.manualRateOverride && settings.manualExchangeRate) {
      const manualRate = parseFloat(settings.manualExchangeRate);
      if (!isNaN(manualRate) && manualRate > 0) {
        this.setExchangeRate(manualRate);
        return manualRate;
      }
    }

    // Check if we need to update (cache time)
    const now = Date.now();
    if (now - this.lastExchangeRateUpdate < EXCHANGE_RATE_CACHE_TIME) {
      return this.currentExchangeRate;
    }

    try {
      this.exchangeRateUpdateInProgress = true;

      // Try multiple sources in sequence to ensure we get a rate

      // 1. First try our backend API
      try {
        const response = await fetch("/api/exchange-rate/doge");
        if (response.ok) {
          const data = await response.json();
          if (data && typeof data.rate === "number" && data.rate > 0) {
            this.setExchangeRate(data.rate);
            console.log(
              `Exchange rate updated: $${data.rate} (source: ${data.source || "backend API"})`,
            );
            return data.rate;
          }
        }
      } catch (apiError) {
        console.warn(
          "Backend API unavailable, falling back to CoinGecko:",
          apiError,
        );
      }

      // 2. Try CoinGecko API Simple Price endpoint (with or without API key)
      try {
        const apiKey = settings.exchangeRateAPIKeys?.coingecko || "";
        const cgUrl = apiKey
          ? `https://api.coingecko.com/api/v3/simple/price?ids=dogecoin&vs_currencies=usd&x_cg_api_key=${apiKey}`
          : "https://api.coingecko.com/api/v3/simple/price?ids=dogecoin&vs_currencies=usd";

        const response = await fetch(cgUrl);
        if (response.ok) {
          const data = await response.json();
          if (data.dogecoin && data.dogecoin.usd && !isNaN(data.dogecoin.usd)) {
            const rate = parseFloat(data.dogecoin.usd);
            this.setExchangeRate(rate);
            console.log(
              `Exchange rate updated: $${rate} (source: CoinGecko Simple Price API)`,
            );
            return rate;
          }
        }
      } catch (cgError) {
        console.warn(
          "CoinGecko Simple Price API failed, trying detailed endpoint:",
          cgError,
        );
      }

      // 3. Try CoinGecko API Coins endpoint as a fallback (more detailed but may have stricter rate limits)
      try {
        const apiKey = settings.exchangeRateAPIKeys?.coingecko || "";
        const cgCoinsUrl = apiKey
          ? `https://api.coingecko.com/api/v3/coins/dogecoin?x_cg_api_key=${apiKey}`
          : "https://api.coingecko.com/api/v3/coins/dogecoin";

        const response = await fetch(cgCoinsUrl);
        if (response.ok) {
          const data = await response.json();
          if (
            data &&
            data.market_data &&
            data.market_data.current_price &&
            typeof data.market_data.current_price.usd === "number" &&
            data.market_data.current_price.usd > 0
          ) {
            const rate = parseFloat(data.market_data.current_price.usd);
            this.setExchangeRate(rate);
            console.log(
              `Exchange rate updated: $${rate} (source: CoinGecko Coins API)`,
            );
            return rate;
          }
        }
      } catch (coinsError) {
        console.warn(
          "CoinGecko Coins API failed, trying global data:",
          coinsError,
        );
      }

      // 4. Try CoinGecko Global API as final fallback (for rough estimation)
      try {
        const response = await fetch("https://api.coingecko.com/api/v3/global");
        if (response.ok) {
          const data = await response.json();
          if (
            data &&
            data.data &&
            data.data.total_market_cap &&
            data.data.total_market_cap.usd &&
            data.data.market_cap_percentage &&
            data.data.market_cap_percentage.dogecoin
          ) {
            // Calculate Dogecoin price from global data
            const totalMarketCap = data.data.total_market_cap.usd;
            const dogePercentage =
              data.data.market_cap_percentage.dogecoin / 100;
            const dogeMarketCap = totalMarketCap * dogePercentage;

            // Use roughly estimated supply for calculation
            const estimatedSupply = 140000000000; // Approximate Dogecoin supply
            const estimatedPrice = dogeMarketCap / estimatedSupply;

            if (estimatedPrice > 0) {
              // Round to reasonable precision
              const roundedPrice = parseFloat(estimatedPrice.toFixed(6));
              this.setExchangeRate(roundedPrice);
              console.log(
                `Exchange rate estimated: $${roundedPrice} (source: CoinGecko Global API)`,
              );
              return roundedPrice;
            }
          }
        }
      } catch (globalError) {
        console.warn("CoinGecko Global API failed:", globalError);
      }

      // 5. If all else fails, keep using the current rate
      console.log(
        `No new exchange rate available, using current rate: $${this.currentExchangeRate}`,
      );
      return this.currentExchangeRate;
    } catch (error) {
      console.error("Error fetching exchange rate:", error);
      return this.currentExchangeRate;
    } finally {
      this.lastExchangeRateUpdate = Date.now();
      this.exchangeRateUpdateInProgress = false;
    }
  }

  /**
   * Update the fee rate from API
   */
  public async updateFeeRate(): Promise<number> {
    // Skip if update is already in progress
    if (this.feeRateUpdateInProgress) {
      return this.currentFeeRate;
    }

    // Check if manual override is enabled
    const settings = this.getSettings();
    if (
      settings.feeRateSettings?.manualFeeRateOverride &&
      settings.feeRateSettings.baseFeeRate
    ) {
      const manualRate = parseFloat(settings.feeRateSettings.baseFeeRate);
      if (!isNaN(manualRate) && manualRate > 0) {
        this.setFeeRate(manualRate);
        return manualRate;
      }
    }

    // Check if we need to update (cache time)
    const now = Date.now();
    if (now - this.lastFeeRateUpdate < FEE_RATE_CACHE_TIME) {
      return this.currentFeeRate;
    }

    try {
      this.feeRateUpdateInProgress = true;

      // Try multiple sources in sequence to ensure we get a rate

      // 1. First try our backend API
      try {
        const response = await fetch("/api/fee-rate/doge");
        if (response.ok) {
          const data = await response.json();
          if (data && typeof data.rate === "number" && data.rate > 0) {
            this.setFeeRate(data.rate);
            console.log(
              `Fee rate updated: ${data.rate} DOGE/kB (source: ${data.source || "backend API"})`,
            );
            return data.rate;
          }
        }
      } catch (apiError) {
        console.warn(
          "Backend API unavailable for fee rate, trying direct sources:",
          apiError,
        );
      }

      // 2. Try CoinGecko API to estimate fee rate from market data
      try {
        const apiKey = settings.exchangeRateAPIKeys?.coingecko || "";
        // Use Dogecoin market data from CoinGecko to estimate fee rate
        const cgUrl = apiKey
          ? `https://api.coingecko.com/api/v3/coins/dogecoin?x_cg_api_key=${apiKey}`
          : "https://api.coingecko.com/api/v3/coins/dogecoin";

        const response = await fetch(cgUrl);
        if (response.ok) {
          const data = await response.json();

          // Use market data from CoinGecko to estimate a reasonable fee rate
          // - Volume and market cap can be indicators of network activity
          // - We'll use a formula based on 24h trading volume to estimate network congestion
          if (data && data.market_data) {
            const volume24h = data.market_data.total_volume?.usd || 0;
            const marketCap = data.market_data.market_cap?.usd || 1;
            const price = data.market_data.current_price?.usd || 0.1;

            if (volume24h > 0 && price > 0) {
              // Calculate volume to market cap ratio (higher ratio suggests more network activity)
              const volumeToMarketCapRatio = volume24h / marketCap;

              // Base fee adjusts with network activity while staying within reasonable bounds
              // Typical Dogecoin fee is around 0.01-0.05 DOGE/kB
              const baseFeeInDoge = 0.01;
              const activityMultiplier = Math.min(
                1 + volumeToMarketCapRatio * 10,
                5,
              );
              const estimatedFeeRate = baseFeeInDoge * activityMultiplier;

              // Ensure the fee is reasonable (between 0.01 and 0.2 DOGE/kB)
              const normalizedRate = Math.min(
                Math.max(estimatedFeeRate, 0.01),
                0.2,
              );
              const roundedRate = parseFloat(normalizedRate.toFixed(4));

              this.setFeeRate(roundedRate);
              console.log(
                `Fee rate updated: ${roundedRate} DOGE/kB (source: CoinGecko market activity)`,
              );
              return roundedRate;
            }
          }
        }
      } catch (coingeckoError) {
        console.warn(
          "CoinGecko API failed for fee rate estimation:",
          coingeckoError,
        );
      }

      // 3. Try CoinGecko Global Market Data as another approach
      try {
        const response = await fetch("https://api.coingecko.com/api/v3/global");
        if (response.ok) {
          const data = await response.json();
          if (data && data.data) {
            // Use global market metrics to estimate network congestion
            const totalMarketCap = data.data.total_market_cap?.usd || 1;
            const totalVolume = data.data.total_volume?.usd || 0;
            const marketCapPercentage =
              data.data.market_cap_percentage?.dogecoin || 0;

            if (totalMarketCap > 0 && marketCapPercentage > 0) {
              // Calculate Dogecoin's relative activity in the market
              const globalActivityRatio = totalVolume / totalMarketCap;
              const dogeMarketShare = marketCapPercentage / 100;

              // Base fee with adjustment for Dogecoin's relative market activity
              const baseFeeInDoge = 0.01;
              const activityMultiplier = Math.min(
                1 + globalActivityRatio * dogeMarketShare * 20,
                4,
              );
              const estimatedFeeRate = baseFeeInDoge * activityMultiplier;

              // Ensure the fee is reasonable
              const normalizedRate = Math.min(
                Math.max(estimatedFeeRate, 0.01),
                0.2,
              );
              const roundedRate = parseFloat(normalizedRate.toFixed(4));

              this.setFeeRate(roundedRate);
              console.log(
                `Fee rate updated: ${roundedRate} DOGE/kB (source: CoinGecko global market data)`,
              );
              return roundedRate;
            }
          }
        }
      } catch (globalDataError) {
        console.warn(
          "CoinGecko global market data API failed:",
          globalDataError,
        );
      }

      // 4. If all else fails, use reasonable default from settings or fallback
      const baseRate = parseFloat(
        settings.feeRateSettings?.baseFeeRate || "0.042",
      );
      if (!isNaN(baseRate) && baseRate > 0) {
        this.setFeeRate(baseRate);
        console.log(`Fee rate fallback to base rate: ${baseRate} DOGE/kB`);
        return baseRate;
      }

      // If we get here, just use current rate until next refresh
      console.log(
        `Fee rate kept at current value: ${this.currentFeeRate} DOGE/kB`,
      );
      return this.currentFeeRate;
    } catch (error) {
      console.error("Error updating fee rate:", error);
      return this.currentFeeRate;
    } finally {
      this.lastFeeRateUpdate = Date.now();
      this.feeRateUpdateInProgress = false;
    }
  }

  /**
   * Get the current exchange rate
   */
  public getExchangeRate(): number {
    return this.currentExchangeRate;
  }

  /**
   * Get the current fee rate
   */
  public getFeeRate(): number {
    return this.currentFeeRate;
  }

  /**
   * Set the exchange rate and notify listeners
   */
  private setExchangeRate(rate: number): void {
    if (rate <= 0 || isNaN(rate)) {
      console.error("Invalid exchange rate:", rate);
      return;
    }

    const oldRate = this.currentExchangeRate;
    this.currentExchangeRate = rate;

    // Store the valid rate in localStorage for future fallback
    try {
      localStorage.setItem(STORAGE_KEY_LAST_EXCHANGE_RATE, rate.toString());
    } catch (error) {
      console.warn("Failed to save exchange rate to localStorage:", error);
    }

    // Only notify if rate has changed significantly (avoid unnecessary renders)
    if (Math.abs(oldRate - rate) / oldRate > 0.001) {
      this.notifyExchangeRateListeners(rate);

      // Update React Query cache for components using the query
      queryClient.setQueryData(["exchangeRate"], {
        rate: rate,
        timestamp: Date.now(),
      });
    }
  }

  /**
   * Set the fee rate and notify listeners
   */
  private setFeeRate(rate: number): void {
    if (rate <= 0 || isNaN(rate)) {
      console.error("Invalid fee rate:", rate);
      return;
    }

    // Store the valid rate in localStorage for future fallback
    try {
      localStorage.setItem(STORAGE_KEY_LAST_FEE_RATE, rate.toString());
    } catch (error) {
      console.warn("Failed to save fee rate to localStorage:", error);
    }

    const oldRate = this.currentFeeRate;
    this.currentFeeRate = rate;

    // Only notify if rate has changed significantly
    if (Math.abs(oldRate - rate) / oldRate > 0.001) {
      this.notifyFeeRateListeners(rate);

      // Update React Query cache for components using the query
      queryClient.setQueryData(["feeRate"], {
        rate: rate,
        timestamp: Date.now(),
      });
    }
  }

  /**
   * Add an exchange rate listener
   */
  public addExchangeRateListener(listener: RateListener): () => void {
    this.exchangeRateListeners.push(listener);

    // Return function to remove listener
    return () => {
      this.exchangeRateListeners = this.exchangeRateListeners.filter(
        (l) => l !== listener,
      );
    };
  }

  /**
   * Add a fee rate listener
   */
  public addFeeRateListener(listener: RateListener): () => void {
    this.feeRateListeners.push(listener);

    // Return function to remove listener
    return () => {
      this.feeRateListeners = this.feeRateListeners.filter(
        (l) => l !== listener,
      );
    };
  }

  /**
   * Notify all exchange rate listeners
   */
  private notifyExchangeRateListeners(rate: number): void {
    this.exchangeRateListeners.forEach((listener) => {
      try {
        listener(rate);
      } catch (error) {
        console.error("Error in exchange rate listener:", error);
      }
    });
  }

  /**
   * Notify all fee rate listeners
   */
  private notifyFeeRateListeners(rate: number): void {
    this.feeRateListeners.forEach((listener) => {
      try {
        listener(rate);
      } catch (error) {
        console.error("Error in fee rate listener:", error);
      }
    });
  }

  /**
   * Convert DOGE to USD
   */
  public dogeToUsd(amount: number): number {
    return amount * this.currentExchangeRate;
  }

  /**
   * Convert USD to DOGE
   */
  public usdToDoge(amount: number): number {
    return amount / this.currentExchangeRate;
  }

  /**
   * Calculate transaction fee based on size
   */
  public calculateFee(sizeInBytes: number): number {
    // Convert to kilobytes
    const sizeInKB = sizeInBytes / 1024;
    return this.currentFeeRate * sizeInKB;
  }

  /**
   * Clean up resources
   */
  public cleanup(): void {
    if (this.exchangeRateInterval) {
      clearInterval(this.exchangeRateInterval);
    }

    if (this.feeRateInterval) {
      clearInterval(this.feeRateInterval);
    }

    window.removeEventListener("storage", this.handleStorageChange);

    this.exchangeRateListeners = [];
    this.feeRateListeners = [];
  }
}

// Export singleton instance
export const rateService = RateService.getInstance();

// Custom hook for exchange rate
export function useExchangeRate() {
  const [rate, setRate] = React.useState<number>(rateService.getExchangeRate());
  const [isLoading, setIsLoading] = React.useState<boolean>(false);

  React.useEffect(() => {
    // Set up listener
    const cleanup = rateService.addExchangeRateListener(setRate);

    // Initial fetch if needed
    const fetchRate = async () => {
      setIsLoading(true);
      await rateService.updateExchangeRate();
      setIsLoading(false);
    };

    fetchRate();

    return cleanup;
  }, []);

  const update = async () => {
    setIsLoading(true);
    const newRate = await rateService.updateExchangeRate();
    setIsLoading(false);
    return newRate;
  };

  const convert = {
    dogeToUsd: (amount: number) => rateService.dogeToUsd(amount),
    usdToDoge: (amount: number) => rateService.usdToDoge(amount),
  };

  return { rate, isLoading, update, convert };
}

// Custom hook for fee rate
export function useFeeRate() {
  const [rate, setRate] = React.useState<number>(rateService.getFeeRate());
  const [isLoading, setIsLoading] = React.useState<boolean>(false);

  React.useEffect(() => {
    // Set up listener
    const cleanup = rateService.addFeeRateListener(setRate);

    // Initial fetch if needed
    const fetchRate = async () => {
      setIsLoading(true);
      await rateService.updateFeeRate();
      setIsLoading(false);
    };

    fetchRate();

    return cleanup;
  }, []);

  const update = async () => {
    setIsLoading(true);
    const newRate = await rateService.updateFeeRate();
    setIsLoading(false);
    return newRate;
  };

  const calculateFee = (sizeInBytes: number) =>
    rateService.calculateFee(sizeInBytes);

  return { rate, isLoading, update, calculateFee };
}
