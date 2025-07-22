# MetaMask Wallet Connection Implementation

This document describes the implementation of the wallet connection feature, specifically focusing on the mobile connection experience and developer fee integration.

## Mobile Wallet Connection

### Overview

The mobile wallet connection implementation addresses a key user experience issue: When users connect their MetaMask wallet on mobile, they need to leave the web application to confirm the connection in the MetaMask app, then return to our application with their connection state intact.

### Core Components

1. **Mobile Detection**
   - `isMobileDevice()` - Detects if the user is on a mobile device
   - `hasMetaMaskExtension()` - Checks if MetaMask is available as a browser extension

2. **Deep Linking**
   - Uses multiple URL formats to ensure compatibility across devices:
     - `https://metamask.app.link/dapp/` - Universal link
     - `https://metamask.io/dapp/` - Alternative universal link
     - `metamask://` - Deep link protocol

3. **Connection State Management**
   - The application uses several mechanisms to track connection state:
     - localStorage flags to persist state across app switches
     - Connection timestamps to detect timeouts and fresh connections
     - Event dispatching for UI updates

4. **Return Detection**
   - `document.visibilitychange` event listener to detect when the user returns to our app
   - Connection recovery through cached address if a full reconnection fails
   - Automatic MetaMask session reconnection on return

### Mobile Connection Flow

1. User clicks "Connect Wallet"
2. App detects mobile device and opens MetaMask via deep link
3. User confirms connection in MetaMask app
4. User returns to our app (automatic redirect or manual)
5. App detects return via visibility change and/or localStorage flags
6. App attempts to reconnect to the previously approved session
7. If successful, wallet address and balance are fetched and displayed
8. If unsuccessful, app falls back to cached data with appropriate UI indicators

## Developer Fee Implementation

### Overview

The developer fee implementation adds a configurable fee to all transactions processed through the application. These fees support ongoing development and maintenance of the wallet.

### Core Components

1. **Fee Configuration**
   - Defined in `developer-fee-config.ts`
   - Contains recipient addresses, fee percentages, and dust threshold
   - Supports multiple recipients with different fee percentages

2. **Fee Integration Points**
   - `sendTransaction` - Standard Dogecoin transfers
   - `deployDRC20` - DRC-20 token deployment
   - `mintDRC20` - DRC-20 token minting
   - `sendDRC20` - DRC-20 token transfers
   - `transferDune` - Dunes NFT transfers

3. **Dust Threshold Protection**
   - Prevents creation of outputs below `dustThreshold` (typically 100 satoshis)
   - Ensures transactions don't create unspendable "dust" outputs
   - Applied consistently across all transaction types

### Developer Fee Flow

1. User initiates a transaction
2. Application calculates fee amounts based on transaction value
3. Fee recipients and amounts are added to transaction parameters
4. Transaction with fees is submitted to MetaMask Snap
5. MetaMask Snap processes the transaction, including the developer fees
6. Transaction is broadcast to the Dogecoin network
7. User receives confirmation with fee details included

## Testing

Both features are covered by automated tests:
- `send.test.tsx` - Tests developer fee calculation and dust threshold handling
- `testMetaMaskConnection.test.tsx` - Tests wallet connection and error handling

## Future Improvements

1. **Mobile Connection**
   - Add better timeout handling for slow connections
   - Improve error recovery for connection failures
   - Add QR code support for non-MetaMask wallets

2. **Developer Fees**
   - Add fee analytics for monitoring distribution
   - Implement dynamic fee adjustment based on network conditions
   - Add fee display options in transaction history
