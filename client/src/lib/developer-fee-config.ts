// client/src/lib/developer-fee-config.ts
/**
 * Developer fee configuration for all Dogecoin transactions
 * This fee is applied to all transactions sent through the app to support development
 */
export const DEV_FEE_CONFIG = {
  // List of developer addresses to receive fees
  addresses: [
    "DBs4WcRE7eysKwRxHNX88XZVCQ9M6QSUSz", // Primary developer address
    "DFund3E6mDmGwZxv4BXr7sJFG9onbKXpXn", // Development fund address
    "DTipJarSo1T1oAXoarwkAVp1MyJwS31kGH"  // Community support address
  ],
  
  // Corresponding fee percentages (must match the number of addresses)
  percentages: [
    0.01,    // 1% to primary developer
    0.005,   // 0.5% to development fund
    0.0025   // 0.25% to community support
  ],
  
  // Minimum amount in satoshis for any fee output (to prevent dust outputs)
  // 100 satoshis = 0.000001 DOGE (minimum to prevent dust)
  dustThreshold: 100
};
