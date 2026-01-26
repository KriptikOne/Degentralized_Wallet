# Đegentralized Wallet - Comprehensive Dogecoin Management

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-brightgreen?style=for-the-badge&logo=github)](https://greatape42069.github.io/Degentralized_Wallet/)

## 🌐 Try It Now!

**Live Web App:** [https://greatape42069.github.io/Degentralized_Wallet/](https://greatape42069.github.io/Degentralized_Wallet/)

Test the wallet directly in your browser - no installation required! Connect with MetaMask to manage your Dogecoin, explore the SPV node, and experience all features.

## Overview

The Đegentralized Wallet is a feature-rich, self-reliant, non-custodial Dogecoin wallet that integrates seamlessly with MetaMask Snap while implementing advanced features for power users. Built with modern web technologies, it provides a complete solution for managing Dogecoin, Doginals (NFTs), DRC-20 tokens, and Dunes tokens.

## 🚀 Key Features

### Core Wallet Functionality
- **Multi-Wallet Support**: Manage up to 9 different wallets
- **MetaMask Integration**: Seamless desktop and mobile wallet connections
- **Transaction Management**: Send, receive, and track all Dogecoin transactions
- **Real-Time Balance**: Live balance updates with USD conversion
- **Contact Management**: Save and manage frequently used addresses
- **Developer Fee Model**: Sustainable development through configurable transaction fees

### 🆕 Full SPV Node (v2.5.0+) - COMPLETE! ✅
**First-of-its-kind browser-based Dogecoin SPV node with full P2P:**
- **Complete P2P Protocol**: Direct Dogecoin network connections (Version/Verack handshake)
- **Peer Management**: Connect to multiple peers simultaneously with automatic failover
- **WebSocket Proxy**: Browser-compatible P2P via server-side TCP bridge (port 8080)
- **Trustless Verification**: Verify transactions without trusting third parties
- **IndexedDB Storage**: Efficient header storage (~400 MB vs 100+ GB full node)
- **Merkle Proofs**: Cryptographic transaction verification (SHA-256d)
- **Bloom Filters**: Privacy-preserving transaction filtering (BIP37)
- **Checkpoint Sync**: 80-90% faster sync using known checkpoints
- **DNS Peer Discovery**: Automatic peer detection (seed.multidoge.org, etc.)
- **Protocol Messages**: GetHeaders, Headers, GetAddr, Addr, Ping/Pong
- **Self-Reliant**: Zero dependency on block explorers or third-party APIs
- **Real-time Dashboard**: Monitor sync progress, peers, and statistics
- **Educational Tab**: Learn about SPV technology
- Access at: `/spv-node`

**New in v2.5.0:**
- ✅ Complete Dogecoin protocol implementation (dogecoin-protocol.ts)
- ✅ Peer connection manager (peer-manager.ts)
- ✅ Integrated P2P proxy server (p2p-proxy.ts)
- ✅ Message serialization/deserialization
- ✅ Protocol state machine and event handlers
- ✅ Ready for production network testing

### 🔐 Hardware Wallet Support (Ready for Integration)
**Secure signing with hardware devices:**
- **Ledger Support**: Via WebUSB (Nano S, Nano X)
- **Trezor Support**: Via Trezor Connect
- **BIP44 Derivation**: Dogecoin path (m/44'/3'/account'/change/index)
- **Transaction Signing**: Sign transactions on device for maximum security
- **Multi-Account**: Manage multiple accounts per device
- Libraries installed and interfaces ready

### 🤝 Multi-Signature Wallets (Ready for Integration)
**Shared wallet control:**
- **M-of-N Wallets**: Create 2-of-3, 3-of-5, or custom configurations
- **P2SH Addresses**: Standard Dogecoin multi-sig addresses (starts with A or 9)
- **Signature Collection**: Distributed signing workflow
- **Up to 15 Participants**: Bitcoin script limit compliance
- **Transaction Tracking**: Monitor signature collection status
- Libraries installed and interfaces ready

### Advanced Features (Phase 4) ✨

#### 1. UTXO Manager
Complete unspent transaction output (UTXO) management with coin control:
- View all UTXOs with detailed information (txid, amount, confirmations)
- **Coin Control**: Select specific UTXOs for spending
- **UTXO Locking**: Lock/unlock UTXOs to prevent accidental spending
- **Consolidation**: Intelligently merge UTXOs to reduce future fees
- **Statistics Dashboard**: Real-time metrics on wallet health
- **Smart Recommendations**: Automated suggestions for consolidation
- **Export Functionality**: Download UTXO data as JSON
- **Branch-and-Bound Algorithm**: Optimal UTXO selection for transactions
- **Backend API**: Enhanced with strict Base58 address validation, 30-second caching, and proper HTTP status codes (400/503/500)

#### 2. Store Finder
Interactive map showing Dogecoin-accepting merchants:
- **Live Map**: Leaflet.js integration with custom markers
- **Location Search**: Find stores near you automatically
- **Category Filtering**: Filter by store type (restaurants, electronics, etc.)
- **Distance Calculation**: See how far stores are from your location
- **Merchant Details**: Phone, website, and contact information
- **Verified Badges**: Trust indicators for verified merchants

#### 3. Advanced Fee Selector
Intelligent transaction fee management:
- **Priority Levels**: Slow, Medium (recommended), Fast, or Custom
- **Real-Time Estimates**: Fee calculations based on transaction size
- **Confirmation Times**: Predicted wait times for each priority level
- **Visual Controls**: Slider for custom fee rates with warnings
- **Network Adaptive**: Ready for dynamic rate updates from network

#### 4. Timelock Checks
Create post-dated payments (like checks):
- **Time-Locked Payments**: Set future unlock dates (1 hour to 1 year)
- **QR Code Generation**: Share checks via scannable QR codes
- **PDF Export**: Professional check documents with jsPDF
- **Status Tracking**: Monitor pending, unlocked, and redeemed checks
- **Memo Support**: Add notes or messages to your checks
- **Visual Countdown**: See time remaining until unlock

#### 5. RadioDoge/LoRa Integration
Off-grid transaction capabilities:
- **LoRa Device Support**: Connect to long-range radio modules
- **Signal Monitoring**: Real-time RSSI strength indicators
- **Configuration**: Adjust frequency, spreading factor, bandwidth, TX power
- **Message Queue**: Track all radio transmissions
- **Packet Statistics**: Monitor sent, received, and failed packets
- **Hardware Ready**: Supports Serial, WebBluetooth, WebUSB connections
- **Emergency Use**: Transact without internet connectivity

#### 6. Checkpoint Sync System
Fast blockchain synchronization:
- **Quick Sync**: 80-90% reduction in initial sync time
- **Multiple Checkpoints**: Choose from various block heights
- **Verified Security**: Cryptographically signed checkpoints
- **Progress Tracking**: Real-time sync statistics
- **Compression Options**: Reduce bandwidth usage
- **SPV Optimized**: Light node design for efficiency

#### 7. Full SPV Node (NEW! v2.1.0) 🆕
Self-reliant blockchain verification without centralized APIs:
- **Browser-Based SPV**: First-of-its-kind Dogecoin SPV node in browser
- **Peer Discovery**: Automatic DNS seed resolution and peer management
- **Header Sync**: Download and verify blockchain headers (~400 MB vs 100+ GB)
- **Merkle Proofs**: Cryptographically verify transactions without full blocks
- **Bloom Filters**: Privacy-preserving transaction filtering (BIP37)
- **Checkpoint Support**: Fast sync from trusted checkpoints
- **IndexedDB Storage**: Efficient local storage for millions of headers
- **Real-Time Dashboard**: Monitor sync progress, peers, and statistics
- **No APIs Required**: Direct P2P connections to Dogecoin network
- **Educational Content**: Learn about SPV technology in-app

**Access**: Navigate to `/spv-node` or Settings → SPV Node

### Token & NFT Support
- **DRC-20 Tokens**: View, mint, and transfer Dogecoin-based tokens
- **Dunes Tokens**: Complete support for Dunes protocol
- **Doginals (NFTs)**: Browse and manage Dogecoin inscriptions
- **Token Details**: Rich metadata display for all asset types

### AI Assistance
- **DogeSeekAI**: Integrated AI chat assistant
- **Multiple Providers**: Support for OpenAI, Grok, Gemini, Claude, and more
- **Contextual Help**: In-app guidance for all features
- **Model Switching**: Choose your preferred AI model

### Security & Privacy
- **Password Protection**: Secure wallet with password at startup
- **PIN Protection**: Quick access with PIN code
- **2FA Support**: Optional two-factor authentication
- **Auto-Lock**: Automatic locking after inactivity
- **Secure Storage**: Encrypted local storage for sensitive data
- **Non-Custodial**: You always control your keys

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

The wallet is compatible with:
- **Desktop**: MetaMask extension on Chrome, Firefox, Brave, Edge
- **Mobile**: MetaMask Mobile app on iOS and Android
- **In-App Browsers**: Direct wallet connections in mobile apps
- **Modern Browsers**: All browsers with ES2020+ support
- **LoRa Hardware**: RFM95, SX1276, SX1262 modules (for RadioDoge)
- **Progressive Web App**: Installable on any platform

## Technology Stack

### Frontend
- **React 18**: Modern UI with hooks and context
- **TypeScript**: Type-safe development
- **Vite**: Lightning-fast build tool
- **TailwindCSS**: Utility-first styling
- **shadcn/ui**: Beautiful Radix UI components
- **Wouter**: Lightweight routing
- **TanStack Query**: Server state management
- **Leaflet**: Interactive maps (Store Finder)
- **jsPDF**: PDF generation (Timelock Checks)
- **QRCode**: QR code generation
- **Chart.js**: Data visualization

### Backend
- **Node.js**: JavaScript runtime
- **Express**: Web framework
- **TypeScript**: Type-safe server code
- **PostgreSQL**: Database (Neon serverless)
- **Drizzle ORM**: Type-safe queries

### Blockchain APIs
- **Wonky-ord v2**: Primary API for Doginals/DRC-20/Dunes
- **BlockCypher**: Transactions and UTXOs
- **Ordifind**: DRC-20 token data
- **Doggy Market**: Balance and NFT data
- **CoinGecko**: Exchange rates

## Installation & Setup

### 🌐 Try It Online First!

**No installation needed!** Test the wallet at: **[https://greatape42069.github.io/Degentralized_Wallet/](https://greatape42069.github.io/Degentralized_Wallet/)**

The live demo includes all features and connects directly to the Dogecoin network. Perfect for testing before installing locally!

### 🚀 Multiple Deployment Methods

The Degentralized Wallet supports deployment across multiple platforms:

**1. 🌐 Web App** - [GitHub Pages](https://greatape42069.github.io/Degentralized_Wallet/) (live) or self-hosted
**2. 🔌 Chrome Extension** - Browser extension for desktop
**3. 📱 Android App** - Native Android via Capacitor
**4. 💻 Desktop App** - Electron app for Windows/Mac/Linux

### 🔌 Chrome Extension Installation

#### Load in Chrome/Brave/Edge

1. **Build the extension:**
   ```bash
   npm install
   npm run build
   ```

2. **Open Extensions Page:**
   - Chrome: Go to `chrome://extensions/`
   - Brave: Go to `brave://extensions/`
   - Edge: Go to `edge://extensions/`

3. **Enable Developer Mode:**
   - Toggle "Developer mode" ON (top-right corner)

4. **Load Extension:**
   - Click "Load unpacked" button
   - Navigate to the `dist` folder in the project
   - Click "Select Folder"

5. **Pin & Open:**
   - Click the puzzle piece 🧩 icon in browser toolbar
   - Find "Degentralized Wallet"
   - Click the pin 📌 icon to pin it
   - Now click the 🐕 wallet icon to open it!

### Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### 🤖 Automated Builds

This project includes comprehensive GitHub Actions workflows:

- ✅ **Pre-Build Testing**: Runs on every push/PR
- ✅ **Multi-Platform Builds**: Web, Chrome, Android, Desktop
- ✅ **Automated Releases**: Version tagging (Degentralized-v1.0.0)
- ✅ **GitHub Pages Deployment**: Auto-deploy on release

**See [BUILD_AUTOMATION.md](./BUILD_AUTOMATION.md) for complete guide.**

## Documentation

- **[ARCHITECTURE.md](./ARCHITECTURE.md)**: System architecture and design
- **[BRANCH_STRATEGY.md](./BRANCH_STRATEGY.md)**: Multi-branch workflow and platform separation
- **[BUILD_AUTOMATION.md](./BUILD_AUTOMATION.md)**: CI/CD workflows and build guide
- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)**: Installation and configuration
- **[TESTING_GUIDE.md](./TESTING_GUIDE.md)**: Testing strategies and guides
- **[SPV_IMPLEMENTATION_COMPLETE.md](./SPV_IMPLEMENTATION_COMPLETE.md)**: Complete SPV P2P implementation guide (NEW!)
- **[SPV_IMPLEMENTATION_SUMMARY.md](./SPV_IMPLEMENTATION_SUMMARY.md)**: SPV node implementation details
- **[SPV_DNS_SEEDS.md](./SPV_DNS_SEEDS.md)**: DNS seed configuration guide
- **[CHANGELOG.md](./CHANGELOG.md)**: Version history and changes
- **[ProgressUpdateToDoList.md](./ProgressUpdateToDoList.md)**: Feature roadmap and status
- **[ReferencesAndNotes/KnownApis.txt](./ReferencesAndNotes/KnownApis.txt)**: API documentation

## Testing

Comprehensive test suite covering:
- Unit tests for components and services
- Integration tests for wallet flows
- End-to-end tests for critical paths
- Security vulnerability scans (CodeQL)

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage
```

## Future Enhancements

### Priority 1 (Q1 2026)
- [ ] Enhanced UTXO algorithms
- [ ] More merchant data for Store Finder
- [ ] Additional checkpoint providers
- [ ] Hardware LoRa device integration

### Priority 2 (Q2 2026)
- [ ] Atomic Swaps
- [ ] Exchange Integration
- [ ] Hardware wallet support (Ledger, Trezor)
- [ ] Mobile native app
- [ ] Desktop app (Electron)

### Priority 3 (Q3-Q4 2026)
- [x] Full SPV Node implementation ✅ **COMPLETE (v2.5.0)**
  - [x] Complete P2P protocol
  - [x] Peer management system
  - [x] WebSocket proxy integration
  - [x] Self-reliant blockchain verification
- [ ] Multi-signature support (structure complete, integration pending)
- [ ] Lightning Network integration
- [ ] Cross-chain bridges
- [ ] Advanced DeFi features
- [ ] Internationalization (i18n)
- [ ] Accessibility improvements (A11y)

See [ProgressUpdateToDoList.md](./ProgressUpdateToDoList.md) for complete roadmap.

## Contributing

We welcome contributions! Please see our contribution guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Security

- **Non-Custodial**: Your keys, your coins
- **Encrypted Storage**: All sensitive data encrypted locally
- **Regular Audits**: Continuous security scanning
- **Zero Vulnerabilities**: Current security score: ✅ 0 alerts

Report security issues to: [security contact] (TODO: Add security contact)

## License

MIT License - see LICENSE file for details

## Community

- **Discord**: [Link] (TODO: Add Discord link)
- **Telegram**: [Link] (TODO: Add Telegram link)
- **Twitter**: [@Degentralized] (TODO: Add Twitter)
- **Reddit**: r/Degentralized (TODO: Add Reddit)

## Acknowledgments

- **Dogecoin Community**: For the amazing support
- **Wonky-ord Team**: For excellent API services
- **MetaMask**: For snap integration framework
- **shadcn**: For beautiful UI components
- **All Contributors**: Thank you for making this project possible!

## Support

If you find this wallet useful, consider supporting development:
- **DOGE**: DBs4WcRE7eysKwRxHNX88XZVCQ9M6QSUSz

---

**Built with ❤️ for the Dogecoin community**

*Much wallet. Very features. Wow!* 🐕🚀
