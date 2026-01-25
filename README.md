# Degentralized Wallet - MetaMask Wallet Connection & Developer Fee Implementation

## Overview

Degentralized Wallet integrates seamlessly with MetaMask to provide both desktop and mobile wallet connections while implementing a sustainable developer fee model for transactions.

## Features

### Mobile Wallet Connection

- **Deep Linking**: Detects mobile device and launches MetaMask app via Universal Links and Deep Links
- **Connection State Management**: Persists connection state across app switches using localStorage flags and timestamp tracking
- **Return Detection**: Uses document visibility events to detect when users return from MetaMask
- **Connection Recovery**: Automatically restores connection when users return from authorizing in MetaMask
- **UI Status Indicators**: Shows connection status (green for connected, yellow for cached, none for disconnected)

### Developer Fee Implementation

- **Configurable Fee Structure**: Supports multiple recipient addresses with different fee percentages
- **Dust Threshold Protection**: Prevents creation of unspendable dust outputs (below 100 satoshis)
- **Integration Points**:
  - Standard DOGE transfers
  - DRC-20 token operations (deploy, mint, transfer)
  - Fallback handling for wallet implementations that don't support devFeeConfig

## Technical Details

### Mobile Detection & Connection

```javascript
// Mobile detection
function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

// Deep linking
const MM_UNIVERSAL_LINK = 'https://metamask.app.link/dapp/';
const MM_UNIVERSAL_LINK_ALT = 'https://metamask.io/dapp/'; 
const MM_DEEP_LINK = 'metamask://';

// Return detection
document.addEventListener('visibilitychange', handleVisibilityChange);
```

### Developer Fee Implementation

```javascript
// Developer fee configuration
const DEV_FEE_CONFIG = {
  addresses: [
    "DBs4WcRE7eysKwRxHNX88XZVCQ9M6QSUSz", // Primary developer
    "DFund3E6mDmGwZxv4BXr7sJFG9onbKXpXn", // Development fund
    "DTipJarSo1T1oAXoarwkAVp1MyJwS31kGH"  // Community support
  ],
  percentages: [
    0.01,    // 1% to primary developer
    0.005,   // 0.5% to development fund
    0.0025   // 0.25% to community support
  ],
  dustThreshold: 100 // Minimum amount in satoshis
};

// Fee calculation with dust threshold handling
const calculateDevFees = (amountInSatoshi) => {
  const fees = DEV_FEE_CONFIG.percentages.map((percentage) => {
    const calculatedFee = Math.floor(amountInSatoshi * percentage);
    return calculatedFee < DEV_FEE_CONFIG.dustThreshold && calculatedFee > 0
      ? DEV_FEE_CONFIG.dustThreshold
      : calculatedFee;
  });
  const totalFees = fees.reduce((sum, fee) => sum + fee, 0);
  return { fees, totalFees };
};
```

### Transaction Fee Flow

1. User initiates transaction (Send, Mint, Deploy, etc.)
2. Application calculates developer fees based on transaction amount
3. Transaction parameters are prepared with devFeeConfig included
4. MetaMask Snap processes transaction and includes developer fees
5. If MetaMask Snap doesn't support devFeeConfig, falls back to regular transaction

## Testing

The implementation is covered by comprehensive tests:

- **send.test.tsx**: Tests developer fee calculations and dust threshold handling
- **testMetaMaskConnection.test.tsx**: Tests wallet connection flow, especially mobile connection handling

## Compatibility

The implementation is compatible with:
- MetaMask extension on desktop browsers
- MetaMask Mobile app on iOS and Android
- In-app browser environments (for direct wallet connections)

## Future Enhancements

- Add QR code support for wallet connections
- Implement transaction analytics to track fee distribution 
- Add dynamic fee adjustment based on network conditions
- Improve connection timeout handling for slow mobile connections
