# 🏗️ Degentralized Wallet - Architecture Documentation

## Table of Contents
1. [Overview](#overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Core Components](#core-components)
5. [Data Flow](#data-flow)
6. [API Integration](#api-integration)
7. [Security](#security)
8. [Deployment](#deployment)

## Overview

The Degentralized Wallet is a modern, web-based Dogecoin wallet application that provides:
- Self-custodial wallet management via MetaMask Snap integration
- Support for DRC-20 tokens, Dunes, and Doginals (NFTs)
- Multi-wallet import and management
- AI-powered assistance
- Cross-platform compatibility (Web, Chrome Extension, Mobile)

## Technology Stack

### Frontend
- **React 18** - UI framework with hooks and context
- **TypeScript** - Type-safe development
- **Vite** - Fast build tool and dev server
- **TailwindCSS** - Utility-first CSS framework
- **shadcn/ui** - Radix UI component library
- **Wouter** - Lightweight routing (5x smaller than React Router)
- **TanStack Query** - Server state management

### Backend
- **Node.js** - JavaScript runtime
- **Express** - Web framework
- **TypeScript** - Type-safe server code
- **PostgreSQL** - Relational database (via Neon serverless)
- **Drizzle ORM** - Type-safe database queries

### Blockchain Integration
- **MetaMask Snap** - Kobosu Snap for Dogecoin
- **Multiple APIs** - Fallback mechanism for reliability:
  - Wonky-ord API (primary for Doginals/DRC20/Dunes)
  - BlockCypher API (transactions, UTXOs)
  - Ordifind API (DRC-20 tokens)
  - Doggy Market API (balance, NFTs)
  - CoinGecko API (exchange rates)

## Project Structure

```
Degentralized_Wallet/
├── client/                      # Frontend React application
│   ├── src/
│   │   ├── components/          # Reusable UI components
│   │   │   ├── ui/              # shadcn/ui components
│   │   │   ├── nav-header.tsx   # Navigation header
│   │   │   ├── DogeGuide.tsx    # AI guide assistant
│   │   │   └── ...
│   │   ├── pages/               # Route pages
│   │   │   ├── home.tsx         # Dashboard/main page
│   │   │   ├── send.tsx         # Send Dogecoin
│   │   │   ├── drc20.tsx        # DRC-20 token management
│   │   │   ├── dunes.tsx        # Dunes token operations
│   │   │   ├── inscriptions.tsx # Doginals/NFT viewer
│   │   │   ├── connect-wallet.tsx # Wallet connection
│   │   │   ├── spv-node.tsx     # SPV Node dashboard (NEW v2.1.0)
│   │   │   └── ...
│   │   ├── lib/                 # Core business logic
│   │   │   ├── snap-service.ts  # MetaMask Snap integration
│   │   │   ├── doge-explorer-api.ts # Blockchain API wrapper
│   │   │   ├── mobile-wallet-connector.ts # Mobile wallet support
│   │   │   ├── ai-service.ts    # AI provider integration
│   │   │   ├── secure-storage.ts # Encrypted local storage
│   │   │   ├── spv/             # SPV Node components (NEW v2.1.0)
│   │   │   │   ├── dns-seeds.ts      # Peer discovery
│   │   │   │   ├── spv-storage.ts    # IndexedDB storage
│   │   │   │   ├── merkle-validator.ts # Transaction verification
│   │   │   │   ├── bloom-filter.ts   # Privacy filtering (BIP37)
│   │   │   │   ├── header-sync.ts    # Blockchain header sync
│   │   │   │   └── spv-service.ts    # Main SPV integration
│   │   │   └── ...
│   │   ├── hooks/               # Custom React hooks
│   │   │   ├── use-metamask-snap.ts # MetaMask connection hook
│   │   │   ├── use-toast.ts     # Toast notifications
│   │   │   └── ...
│   │   ├── contexts/            # React Context providers
│   │   │   ├── wallet-context.tsx # Global wallet state
│   │   │   └── ...
│   │   ├── utils/               # Utility functions
│   │   ├── App.tsx              # Main app component & routing
│   │   └── main.tsx             # Entry point
│   └── index.html               # HTML template
├── server/                      # Backend Express server
│   ├── routes.ts                # API route definitions (includes SPV endpoints)
│   ├── index.ts                 # Server entry point
│   ├── db.ts                    # Database configuration
│   ├── rate-service.ts          # Exchange rates & fees
│   ├── find-content.ts          # Doginal content parser
│   └── storage.ts               # Storage abstraction
├── shared/                      # Shared types & schemas
│   └── schema.ts                # Zod validation schemas
├── public/                      # Static assets
│   ├── manifest.json            # PWA/Extension manifest
│   └── ...
├── docs/                        # Documentation (NEW)
│   ├── SPV_IMPLEMENTATION_SUMMARY.md # SPV overview
│   ├── SPV_DNS_SEEDS.md         # DNS seed documentation
│   └── ...
├── package.json                 # Dependencies & scripts
├── vite.config.ts               # Vite configuration
├── tsconfig.json                # TypeScript configuration
└── drizzle.config.ts            # Database ORM config
```

## Core Components

### 1. Snap Service (`client/src/lib/snap-service.ts`)

The central service for interacting with the MetaMask Snap.

**Key Methods:**
```typescript
class SnapService {
  // Connection management
  connectSnap(): Promise<void>
  disconnectSnap(): Promise<void>
  
  // Wallet operations
  getAddress(addressIndex?: number): Promise<string>
  getBalance(addressIndex?: number): Promise<string>
  getTransactions(): Promise<Transaction[]>
  
  // Token operations
  getDrc20Balance(addressIndex?: number): Promise<any>
  getDuneBalancesForAccount(): Promise<any>
  
  // Transaction building
  sendTransaction(to: string, amount: string, fee?: string): Promise<string>
  transferDrc20(...): Promise<string>
  transferDune(...): Promise<string>
  transferInscription(...): Promise<string>
}
```

**Features:**
- Intelligent caching (5-minute TTL)
- Request throttling to prevent API rate limits
- Automatic fallback to explorer APIs
- Background refresh mechanisms
- Event-driven architecture for UI updates

### 2. Wallet Context (`client/src/contexts/wallet-context.tsx`)

Global state management for wallet data.

**Provides:**
```typescript
interface WalletContextType {
  address: string;
  balance: string;
  isConnected: boolean;
  isLoading: boolean;
  lastSynced: number | null;
  drc20Tokens: any[];
  duneTokens: any[];
  transactions: any[];
  inscriptions: any[];
  refreshWalletData: () => Promise<void>;
  // ... more refresh methods
}
```

**Auto-refresh Logic:**
- Checks connection cooldown (30 seconds after disconnect)
- Refreshes every 5 minutes when connected
- Listens for MetaMask connection events
- Uses cached data when offline

### 3. Explorer API Service (`client/src/lib/doge-explorer-api.ts`)

Fallback mechanism when MetaMask Snap is unavailable.

**Backend Proxy Pattern:**
```
Frontend → Backend (/api/blockchain/*) → Multiple Explorers → Response
```

**Endpoints:**
- `/api/blockchain/address/:address/balance` - Get balance
- `/api/blockchain/address/:address/transactions` - Get TX history
- `/api/blockchain/address/:address/drc20` - Get DRC-20 tokens
- `/api/blockchain/address/:address/dunes` - Get Dunes tokens
- `/api/blockchain/transaction/:txid` - Get TX details

### 4. Connection Checker (`client/src/lib/connection-checker.ts`)

Monitors and manages wallet connection state.

**Features:**
- Periodic connection verification
- Automatic reconnection attempts
- Connection state persistence
- Error tracking and logging

## Data Flow

### SPV Node Data Flow (NEW v2.1.0)

```
SPV Node Initialization
    ↓
Initialize IndexedDB Storage
    ↓
Discover Peers (DNS Seeds)
    ↓
    ├─> Query cached peers (localStorage, 24h TTL)
    ├─> Query DNS seeds via backend (/api/blockchain/dns-seeds)
    └─> Use fallback hardcoded peers
    ↓
Select Checkpoint for Sync
    ↓
Request Headers from Backend (/api/blockchain/headers)
    ↓
Validate Headers (Proof-of-Work + Chain Continuity)
    ↓
Store Valid Headers in IndexedDB
    ↓
Update Sync Progress (Emit Status Events)
    ↓
Continue Until Target Height Reached
    ↓
SPV Node Ready for Transaction Verification
```

### Transaction Verification Flow (SPV)

```
User Initiates Transaction Verification
    ↓
Look up Block Height for Transaction
    ↓
Retrieve Block Header from IndexedDB
    ↓
Request Merkle Proof from Peer (or Cache)
    ↓
Verify Merkle Proof Against Block Header
    ↓
    ├─> Valid: Transaction confirmed in block
    └─> Invalid: Reject transaction
    ↓
Calculate Confirmations (Latest Height - Block Height)
    ↓
Update UI with Verification Result
```

### Wallet Connection Flow

```
User clicks "Connect Wallet"
    ↓
Check if MetaMask installed
    ↓
Request MetaMask Snap installation
    ↓
MetaMask prompts user approval
    ↓
Install Dogecoin Snap (Kobosu)
    ↓
Request account access
    ↓
Fetch wallet address (doge_getAddress)
    ↓
Fetch initial balance (doge_getBalance)
    ↓
Store in cache & localStorage
    ↓
Update UI context
    ↓
Fetch additional data (tokens, transactions)
    ↓
Set up auto-refresh interval
```

### Balance Fetching Strategy

```
getBalance() called
    ↓
Check in-memory cache (30s TTL for connected, 5min for disconnected)
    ↓ (cache miss)
Check localStorage cache (24h TTL)
    ↓ (cache miss)
Try MetaMask Snap method (doge_getBalance)
    ↓ (on failure)
Try backend explorer API (/api/blockchain/address/:address/balance)
    ↓ (tries multiple APIs in parallel)
Wonky-ord | BlockCypher | Doggy Market
    ↓
Return first successful response
    ↓
Update caches (memory + localStorage)
    ↓
Dispatch "balance_retrieved" event
    ↓
UI updates automatically
```

### Transaction Flow

```
User fills send form
    ↓
Validate inputs (address, amount, fee)
    ↓
Add developer fees (if enabled)
    ↓
Build transaction via Snap
    ↓
User approves in MetaMask
    ↓
Broadcast transaction
    ↓
Store TX hash
    ↓
Show success message
    ↓
Auto-refresh balance after 10 seconds
```

## API Integration

### Backend Routes (`server/routes.ts`)

**40+ API Endpoints** organized by category:

#### Blockchain Data
```
GET  /api/blockchain/address/:address/balance
GET  /api/blockchain/address/:address/transactions
GET  /api/blockchain/address/:address/drc20
GET  /api/blockchain/address/:address/dunes
GET  /api/blockchain/transaction/:txid
```

#### Wallet Management
```
GET    /api/wallets
POST   /api/wallets
GET    /api/wallets/:walletId
PUT    /api/wallets/:walletId
DELETE /api/wallets/:walletId
GET    /api/wallets/:walletId/inscriptions
GET    /api/wallets/:walletId/contacts
POST   /api/wallets/:walletId/contacts
```

#### Exchange & Rates
```
GET  /api/exchange-rate/doge
GET  /api/fee-rate/doge
```

#### Inscriptions & Metadata
```
GET  /api/inscriptions/address/:address
GET  /api/inscriptions/:inscriptionId/metadata
GET  /api/drc20/token/:ticker
GET  /api/dunes/:duneId/metadata
```

### Fallback Strategy

The application uses a **multi-tier fallback** approach:

1. **Primary:** MetaMask Snap methods (fastest, direct)
2. **Secondary:** Backend proxy to explorer APIs
3. **Tertiary:** Cached data (if fresh enough)
4. **Last Resort:** Zero/empty state with error message

## Security

### Data Storage

**Sensitive Data (Encrypted):**
- Private keys (never stored - managed by MetaMask)
- Seed phrases (during import only - not persisted)
- Password hashes (for app-level protection)
- 2FA secrets

**Non-Sensitive Data (LocalStorage):**
- Cached wallet address
- Cached balance
- Transaction history
- Token lists
- User preferences
- Last sync timestamp

### Security Best Practices

1. **No Private Key Exposure** - All keys managed by MetaMask Snap
2. **Input Validation** - Zod schemas for all user inputs
3. **XSS Prevention** - React auto-escaping, Content Security Policy
4. **CSRF Protection** - SameSite cookies, CORS configuration
5. **Rate Limiting** - Throttling on both client and server
6. **HTTPS Only** - Force secure connections in production
7. **Session Management** - Secure cookie settings, timeout

### Developer Fee Configuration

**Transparent Fee Structure:**
```typescript
// client/src/lib/developer-fee-config.ts
export const DEV_FEE_CONFIG = {
  enabled: true,
  fees: [
    { address: "DFeeAddress1...", percentage: 0.01, active: true },
    { address: "DFeeAddress2...", percentage: 0.5,  active: true },
    { address: "DFeeAddress3...", percentage: 0.25, active: true }
  ]
};
```

**Applied To:**
- Standard DOGE transfers
- DRC-20 transfers
- Dunes transfers
- Inscription transfers

## Deployment

### Environment Variables

```bash
# Database
DATABASE_URL=postgresql://...

# Server
PORT=5000
NODE_ENV=production

# API Keys (optional)
OPENAI_API_KEY=...
COINGECKO_API_KEY=...
```

### Build Process

```bash
# Install dependencies
npm install

# Build frontend + backend
npm run build

# Output:
# - dist/public/ (frontend static files)
# - dist/index.js (backend server bundle)
```

### Deployment Options

1. **Traditional Hosting** - Deploy to VPS, run Node.js server
2. **GitHub Pages** - Static frontend only (API proxy needed)
3. **Chrome Extension** - Package with manifest.json
4. **PWA** - Install as app on mobile/desktop
5. **Vercel/Netlify** - Serverless deployment

### Production Checklist

- [ ] Set NODE_ENV=production
- [ ] Configure DATABASE_URL
- [ ] Enable HTTPS
- [ ] Set up CORS properly
- [ ] Configure rate limiting
- [ ] Set up monitoring (errors, performance)
- [ ] Configure backup strategy
- [ ] Test all wallet connections
- [ ] Verify API fallbacks work
- [ ] Load test with multiple users
- [ ] Security audit
- [ ] Enable analytics (privacy-respecting)

## Performance Optimization

### Bundle Splitting

Current: Single 1.25 MB bundle
Recommended: Split by route/feature

```typescript
// vite.config.ts
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        'vendor': ['react', 'react-dom'],
        'ui': ['@radix-ui/*'],
        'crypto': ['@metamask/*'],
        'ai': ['./src/lib/ai-service']
      }
    }
  }
}
```

### Caching Strategy

- **Aggressive caching** for static assets (1 year)
- **Smart caching** for API responses (5 minutes)
- **Stale-while-revalidate** for blockchain data
- **Cache invalidation** on user action

### Loading States

- Skeleton screens for initial load
- Optimistic updates for transactions
- Progressive loading of token lists
- Lazy loading of heavy components

## Troubleshooting

### Common Issues

**Balance shows zero:**
- Check MetaMask connection
- Verify network access to APIs
- Check browser console for errors
- Clear cache and reconnect

**MetaMask not detected:**
- Ensure MetaMask extension installed
- Check browser compatibility
- Try incognito/private mode
- Update MetaMask to latest version

**Transaction fails:**
- Verify sufficient balance
- Check fee amount
- Ensure UTXO availability
- Try increasing fee

**API timeouts:**
- Check network connection
- Verify API endpoints are up
- Increase timeout values
- Try different explorer API

## Future Enhancements

### Planned Features

1. **SPV Node Integration** - ✅ **IMPLEMENTED (v2.1.0)** - Self-reliant blockchain sync
   - Browser-based SPV node with IndexedDB storage
   - DNS seed peer discovery
   - Merkle proof verification
   - Bloom filter support (BIP37)
   - Checkpoint sync for fast startup
   - See [SPV_IMPLEMENTATION_SUMMARY.md](./SPV_IMPLEMENTATION_SUMMARY.md) for details
2. **Hardware Wallet Support** - Ledger, Trezor integration  
3. **Multi-signature Wallets** - Shared wallet management
4. **Token Swaps** - Built-in DEX integration
5. **NFT Marketplace** - Buy/sell Doginals
6. **Staking** - Earn rewards on holdings
7. **Portfolio Tracking** - Advanced analytics
8. **Social Features** - Send to username, not address

### Research Areas

- **WebAssembly SPV** - ✅ Implemented in TypeScript, WASM optimization possible
- **P2P Networks in Browser** - ⏳ WebSocket proxy in development for peer connections
- **IndexedDB Optimization** - ✅ Implemented for blockchain header storage
- **Service Workers** - Offline-first architecture
- **Lightning Network** - Instant transactions

---

## References

- [MetaMask Snaps Documentation](https://docs.metamask.io/snaps/)
- [Dogecoin Developer Guide](https://dogecoin.com/developers/)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)
- [shadcn/ui Components](https://ui.shadcn.com/)

---

**Last Updated:** January 2026
**Version:** 1.0.0
**Maintainers:** GreatApe42069 and contributors
