/**
 * Rate Service - Centralized service for handling exchange rates and fee rates
 * This service ensures consistent rates across all components of the application.
 */

import { queryClient } from "./queryClient";

// Default values
const DEFAULT_EXCHANGE_RATE = 0.12; // USD/DOGE
const DEFAULT_FEE_RATE = 0.042; // DOGE/kB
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
  
  // Current rates
  private currentExchangeRate: number = DEFAULT_EXCHANGE_RATE;
  private currentFeeRate: number = DEFAULT_FEE_RATE;
  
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
    // Initialize with stored settings
    this.initializeFromSettings();
    
    // Listen for settings changes
    window.addEventListener('storage', this.handleStorageChange);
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
    if (e.key === 'doge_settings') {
      const settings = this.getSettings();
      
      // Update manual rates if needed
      if (settings.manualRateOverride && settings.manualExchangeRate) {
        const manualRate = parseFloat(settings.manualExchangeRate);
        if (!isNaN(manualRate) && manualRate > 0) {
          this.setExchangeRate(manualRate);
        }
      }
      
      if (settings.feeRateSettings?.manualFeeRateOverride && settings.feeRateSettings.baseFeeRate) {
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
    const frequency = parseInt(settings.exchangeUpdateFrequency || "180000", 10);
    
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
    const frequency = parseInt(settings.feeRateSettings?.feeUpdateFrequency || "30000", 10);
    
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
    
    try {
      // First try API endpoint
      const response = await fetch('/api/exchange-rate/doge');
      if (response.ok) {
        const data = await response.json();
        if (data && typeof data.rate === 'number' && data.rate > 0) {
          this.setExchangeRate(data.rate);
          return data.rate;
        }
      }

      // Fallback to manual/settings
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
      
      // Fetch from API
      const response = await fetch('/api/exchange-rate/doge');
      if (!response.ok) {
        throw new Error(`API responded with status: ${response.status}`);
      }
      
      const data = await response.json();
      if (data && typeof data.rate === 'number' && data.rate > 0) {
        this.setExchangeRate(data.rate);
        console.log(`Exchange rate updated: $${data.rate} (source: ${data.source})`);
        return data.rate;
      } else {
        console.error("Invalid exchange rate data:", data);
        return this.currentExchangeRate;
      }
    } catch (error) {
      console.error("Error fetching exchange rate:", error);
      return this.currentExchangeRate;
    } finally {
      this.lastExchangeRateUpdate = Date.now();
      this.exchangeRateUpdateInProgress = false;
    }
  }
  
  /**
   * Update the fee rate from API or simulation
   */
  public async updateFeeRate(): Promise<number> {
    // Skip if update is already in progress
    if (this.feeRateUpdateInProgress) {
      return this.currentFeeRate;
    }
    
    // Check if manual override is enabled
    const settings = this.getSettings();
    if (settings.feeRateSettings?.manualFeeRateOverride && settings.feeRateSettings.baseFeeRate) {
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
      
      // In a production app, this would call an API endpoint for fee rates
      // For now, we'll simulate network fee rates
      
      // Base rate from settings or default
      const baseRate = parseFloat(settings.feeRateSettings?.baseFeeRate || "0.042");
      
      // Simulate network congestion based on time of day and random factors
      const hour = new Date().getHours();
      let congestionFactor = 1.0;
      
      // Simulate peak hours
      if ((hour >= 8 && hour <= 10) || (hour >= 16 && hour <= 18)) {
        congestionFactor += 0.05; // 5% higher fees during peak hours
      }
      
      // Add random variation for realism
      const randomVariation = Math.random() * 0.2 - 0.1; // -10% to +10% variation
      const simulatedRate = baseRate * congestionFactor * (1 + randomVariation);
      const recommendedRate = parseFloat(simulatedRate.toFixed(4));
      
      this.setFeeRate(recommendedRate);
      console.log(`Fee rate updated: ${recommendedRate} DOGE/kB (simulated)`);
      
      return recommendedRate;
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
    
    // Only notify if rate has changed significantly (avoid unnecessary renders)
    if (Math.abs(oldRate - rate) / oldRate > 0.001) {
      this.notifyExchangeRateListeners(rate);
      
      // Update React Query cache for components using the query
      queryClient.setQueryData(['exchangeRate'], { 
        rate: rate,
        timestamp: Date.now()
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
    
    const oldRate = this.currentFeeRate;
    this.currentFeeRate = rate;
    
    // Only notify if rate has changed significantly
    if (Math.abs(oldRate - rate) / oldRate > 0.001) {
      this.notifyFeeRateListeners(rate);
      
      // Update React Query cache for components using the query
      queryClient.setQueryData(['feeRate'], { 
        rate: rate,
        timestamp: Date.now()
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
      this.exchangeRateListeners = this.exchangeRateListeners.filter(l => l !== listener);
    };
  }
  
  /**
   * Add a fee rate listener
   */
  public addFeeRateListener(listener: RateListener): () => void {
    this.feeRateListeners.push(listener);
    
    // Return function to remove listener
    return () => {
      this.feeRateListeners = this.feeRateListeners.filter(l => l !== listener);
    };
  }
  
  /**
   * Notify all exchange rate listeners
   */
  private notifyExchangeRateListeners(rate: number): void {
    this.exchangeRateListeners.forEach(listener => {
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
    this.feeRateListeners.forEach(listener => {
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
    
    window.removeEventListener('storage', this.handleStorageChange);
    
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
    usdToDoge: (amount: number) => rateService.usdToDoge(amount)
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
  
  const calculateFee = (sizeInBytes: number) => rateService.calculateFee(sizeInBytes);
  
  return { rate, isLoading, update, calculateFee };
}

// Import React for the hooks
import React from 'react';