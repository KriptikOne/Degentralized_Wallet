/**
 * Developer fee configuration for the Degentralized Wallet
 * 
 * This file defines the configuration for optional developer fees
 * that can be attached to outgoing transactions.
 */

export interface DevFeeConfig {
  /**
   * Whether developer fees are enabled globally
   */
  enabled: boolean;
  
  /**
   * Maximum percentage of transaction amount to use for fees
   */
  maxPercentage: number;
  
  /**
   * Array of specific fee configurations
   */
  fees: DevFee[];
}

export interface DevFee {
  /**
   * Recipient Dogecoin address for the fee
   */
  address: string;
  
  /**
   * Fee percentage (0.01 = 1%)
   */
  percentage: number;
  
  /**
   * Minimum fee amount in DOGE (can be fractional)
   */
  minAmount?: number;
  
  /**
   * Maximum fee amount in DOGE (can be fractional) 
   */
  maxAmount?: number;
  
  /**
   * Whether this specific fee is active
   */
  active: boolean;
  
  /**
   * Optional description of what this fee supports
   */
  description?: string;
}

/**
 * Developer fee configuration
 * This can be adjusted based on application needs
 */
export const DEV_FEE_CONFIG: DevFeeConfig = {
  // Master switch for developer fees
  enabled: false,
  
  // Maximum percentage of transaction that can go to fees (0.02 = 2%)
  maxPercentage: 0.01,
  
  // Individual fee configurations
  fees: [
    {
      // Degentralized Dev support address
      address: "D9UcJkdirVLY11UtF77WnC8peg6xRYsogu",
      percentage: 0.005, // 0.5%
      minAmount: 0.1,    // Minimum 0.1 DOGE
      maxAmount: 10,     // Maximum 10 DOGE
      active: false,
      description: "Support Degentralized App development"
    },
    {
      // Degentralized Dev 2 support address
      address: "D9pqzxiiUke5eodEzMmxZAxpFcbvwuM4Hg",
      percentage: 0.003, // 0.3%
      minAmount: 0.05,   // Minimum 0.05 DOGE
      maxAmount: 5,      // Maximum 5 DOGE  
      active: false,
      description: "Support Degentralized App development"
    },
    {
      // Degentralized Dev support address
      address: "DBpLvNcR1Zj8B6dKJp4n3XEAT4FmRxbnJb",
      percentage: 0.002, // 0.2%
      minAmount: 0.05,   // Minimum 0.05 DOGE
      maxAmount: 3,      // Maximum 3 DOGE  
      active: false,
      description: "Support Degentralized App development"
    }
  ]
};