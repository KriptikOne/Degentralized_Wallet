import React from 'react';
import { queryClient } from './queryClient';

const DEFAULT_EXCHANGE_RATE = 0.12;
const DEFAULT_FEE_RATE = 0.042;
const EXCHANGE_RATE_CACHE_TIME = 180000; // 3 minutes
const FEE_RATE_CACHE_TIME = 30000; // 30 seconds

type RateListener = (rate: number) => void;

interface RateSettings {
  manualRateOverride?: boolean;
  manualExchangeRate?: string;
  exchangeUpdateFrequency?: string;
  feeRateSettings?: {
    manualFeeRateOverride?: boolean;
    baseFeeRate?: string;
    preferSimulatedFeeRate?: boolean;
    feeUpdateFrequency?: string;
  };
  exchangeRateAPIKeys?: {
    coingecko?: string;
    sochain?: string;
    blockchair?: string;
    binance?: string;
  };
}

class RateService {
  private static instance: RateService;
  private currentExchangeRate: number = DEFAULT_EXCHANGE_RATE;
  private currentFeeRate: number = DEFAULT_FEE_RATE;
  private lastExchangeRateUpdate: number = 0;
  private lastFeeRateUpdate: number = 0;
  private exchangeRateInterval: NodeJS.Timeout | null = null;
  private feeRateInterval: NodeJS.Timeout | null = null;
  private exchangeRateListeners: RateListener[] = [];
  private feeRateListeners: RateListener[] = [];
  private exchangeRateUpdateInProgress: boolean = false;
  private feeRateUpdateInProgress: boolean = false;

  private constructor() {
    this.initializeFromSettings();
    window.addEventListener('storage', this.handleStorageChange);
  }

  public static getInstance(): RateService {
    if (!RateService.instance) {
      RateService.instance = new RateService();
    }
    return RateService.instance;
  }

  private initializeFromSettings(): void {
    try {
      const settings = this.getSettings();
      this.setupExchangeRateInterval(settings);
      this.setupFeeRateInterval(settings);
      this.updateExchangeRate();
      this.updateFeeRate();
    } catch (error) {
      console.error("Error initializing RateService:", error);
    }
  }

  private handleStorageChange = (e: StorageEvent): void => {
    if (e.key === 'doge_settings') {
      const settings = this.getSettings();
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
      this.setupExchangeRateInterval(settings);
      this.setupFeeRateInterval(settings);
    }
  };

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

  private setupExchangeRateInterval(settings: RateSettings): void {
    if (this.exchangeRateInterval) {
      clearInterval(this.exchangeRateInterval);
      this.exchangeRateInterval = null;
    }
    if (settings.manualRateOverride) return;

    const frequency = parseInt(settings.exchangeUpdateFrequency || "180000", 10);
    this.exchangeRateInterval = setInterval(() => {
      this.updateExchangeRate();
    }, frequency);
  }

  private setupFeeRateInterval(settings: RateSettings): void {
    if (this.feeRateInterval) {
      clearInterval(this.feeRateInterval);
      this.feeRateInterval = null;
    }
    if (settings.feeRateSettings?.manualFeeRateOverride) return;

    const frequency = parseInt(settings.feeRateSettings?.feeUpdateFrequency || "30000", 10);
    this.feeRateInterval = setInterval(() => {
      this.updateFeeRate();
    }, frequency);
  }

  public async updateExchangeRate(): Promise<number> {
    if (this.exchangeRateUpdateInProgress) {
      return this.currentExchangeRate;
    }

    try {
      this.exchangeRateUpdateInProgress = true;
      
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

    // Try API first
    try {
      const response = await fetch('/api/exchange-rate/doge');
      if (response.ok) {
        const data = await response.json();
        if (data && typeof data.rate === 'number' && data.rate > 0) {
          this.setExchangeRate(data.rate);
          console.log(`Exchange rate updated: $${data.rate} (source: ${data.source})`);
          return data.rate;
        }
      }
    } catch (error) {
      console.error("API exchange rate fetch failed:", error);
    }

    // Fallback to default if API fails
    console.log(`Using default exchange rate: $${DEFAULT_EXCHANGE_RATE}`);
    this.setExchangeRate(DEFAULT_EXCHANGE_RATE);
    return DEFAULT_EXCHANGE_RATE;

    } finally {
      this.lastExchangeRateUpdate = Date.now();
      this.exchangeRateUpdateInProgress = false;
    }
  }

  public async updateFeeRate(): Promise<number> {
    if (this.feeRateUpdateInProgress) {
      return this.currentFeeRate;
    }

    try {
      this.feeRateUpdateInProgress = true;
      const settings = this.getSettings();

      // Check manual override
      if (settings.feeRateSettings?.manualFeeRateOverride && settings.feeRateSettings.baseFeeRate) {
        const manualRate = parseFloat(settings.feeRateSettings.baseFeeRate);
        if (!isNaN(manualRate) && manualRate > 0) {
          this.setFeeRate(manualRate);
          return manualRate;
        }
      }

      // Check cache time
      const now = Date.now();
      if (now - this.lastFeeRateUpdate < FEE_RATE_CACHE_TIME) {
        return this.currentFeeRate;
      }

      // Use simulated network fee rates
      const baseRate = parseFloat(settings.feeRateSettings?.baseFeeRate || "0.042");
      const hour = new Date().getHours();
      let congestionFactor = 1.0;

      if ((hour >= 8 && hour <= 10) || (hour >= 16 && hour <= 18)) {
        congestionFactor += 0.05;
      }

      const randomVariation = Math.random() * 0.2 - 0.1;
      const simulatedRate = baseRate * congestionFactor * (1 + randomVariation);
      const recommendedRate = parseFloat(simulatedRate.toFixed(4));

      this.setFeeRate(recommendedRate);
      console.log(`Fee rate updated: ${recommendedRate} DOGE/kB (simulated)`);
      return recommendedRate;

    } finally {
      this.lastFeeRateUpdate = Date.now();
      this.feeRateUpdateInProgress = false;
    }
  }

  public getExchangeRate(): number {
    return this.currentExchangeRate;
  }

  public getFeeRate(): number {
    return this.currentFeeRate;
  }

  private setExchangeRate(rate: number): void {
    if (rate <= 0 || isNaN(rate)) {
      console.error("Invalid exchange rate:", rate);
      return;
    }

    const oldRate = this.currentExchangeRate;
    this.currentExchangeRate = rate;

    if (Math.abs(oldRate - rate) / oldRate > 0.001) {
      this.notifyExchangeRateListeners(rate);
      queryClient.setQueryData(['exchangeRate'], { 
        rate: rate,
        timestamp: Date.now()
      });
    }
  }

  private setFeeRate(rate: number): void {
    if (rate <= 0 || isNaN(rate)) {
      console.error("Invalid fee rate:", rate);
      return;
    }

    const oldRate = this.currentFeeRate;
    this.currentFeeRate = rate;

    if (Math.abs(oldRate - rate) / oldRate > 0.001) {
      this.notifyFeeRateListeners(rate);
      queryClient.setQueryData(['feeRate'], { 
        rate: rate,
        timestamp: Date.now()
      });
    }
  }

  public addExchangeRateListener(listener: RateListener): () => void {
    this.exchangeRateListeners.push(listener);
    return () => {
      this.exchangeRateListeners = this.exchangeRateListeners.filter(l => l !== listener);
    };
  }

  public addFeeRateListener(listener: RateListener): () => void {
    this.feeRateListeners.push(listener);
    return () => {
      this.feeRateListeners = this.feeRateListeners.filter(l => l !== listener);
    };
  }

  private notifyExchangeRateListeners(rate: number): void {
    this.exchangeRateListeners.forEach(listener => {
      try {
        listener(rate);
      } catch (error) {
        console.error("Error in exchange rate listener:", error);
      }
    });
  }

  private notifyFeeRateListeners(rate: number): void {
    this.feeRateListeners.forEach(listener => {
      try {
        listener(rate);
      } catch (error) {
        console.error("Error in fee rate listener:", error);
      }
    });
  }

  public dogeToUsd(amount: number): number {
    return amount * this.currentExchangeRate;
  }

  public usdToDoge(amount: number): number {
    return amount / this.currentExchangeRate;
  }

  public calculateFee(sizeInBytes: number): number {
    const sizeInKB = sizeInBytes / 1024;
    return this.currentFeeRate * sizeInKB;
  }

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

export const rateService = RateService.getInstance();

export function useExchangeRate() {
  const [rate, setRate] = React.useState<number>(rateService.getExchangeRate());
  const [isLoading, setIsLoading] = React.useState<boolean>(false);

  React.useEffect(() => {
    const cleanup = rateService.addExchangeRateListener(setRate);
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

export function useFeeRate() {
  const [rate, setRate] = React.useState<number>(rateService.getFeeRate());
  const [isLoading, setIsLoading] = React.useState<boolean>(false);

  React.useEffect(() => {
    const cleanup = rateService.addFeeRateListener(setRate);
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