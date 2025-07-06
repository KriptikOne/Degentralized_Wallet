# DogeWallet - MetaMask Integration & Dogecoin Wallet

## Overview

DogeWallet is a comprehensive Dogecoin wallet application that integrates with MetaMask via the DoggyFi Snap. The application provides desktop and mobile wallet connections, supports Dogecoin transactions, DRC-20 tokens, and Doginals (Dogecoin Ordinals), while implementing a sustainable developer fee model.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS with Shadcn/UI components
- **State Management**: React Context (Wallet Context)
- **Routing**: Wouter (lightweight routing)
- **UI Library**: Radix UI primitives with custom theming

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **Database**: PostgreSQL with Drizzle ORM
- **Deployment**: Production build with esbuild bundling

### Mobile-First Design
- **Deep Linking**: Universal Links and Deep Links for MetaMask mobile app
- **Connection Recovery**: Automatic state restoration after app switching
- **Visibility Detection**: Document visibility events for return detection

## Key Components

### MetaMask Integration
- **Snap ID**: `npm:@doggyfi-official/kobosu`
- **Connection Methods**: Direct ethereum.request calls with fallback strategies
- **Address Derivation**: BIP44 path `m/44'/3'/0'/0/0` for Dogecoin
- **Available Methods**:
  - `doge_getAddress` - Retrieve Dogecoin address
  - `doge_getBalance` - Get wallet balance
  - `doge_getTransactions` - Fetch transaction history
  - `makeTransaction` - Send Dogecoin
  - `inscribeData` - Create Doginals
  - `deployDrc20` - Deploy DRC-20 tokens
  - `mintDrc20` - Mint DRC-20 tokens
  - `sendDune` - Send Dune tokens

### Developer Fee Implementation
- **Configuration**: Multiple recipient addresses with configurable percentages
- **Dust Protection**: Prevents creation of outputs below 100 satoshis
- **Integration Points**: 
  - Standard DOGE transfers
  - DRC-20 operations
  - Doginals transactions
- **Fallback Support**: Graceful handling for wallets without devFeeConfig support

### Authentication System
- **Multi-Factor Support**: Password and PIN authentication
- **Test Mode**: Development credentials (PIN: 4269, Password: DOGECOIN)
- **Security Features**: Auto-lock, inactivity timeouts, startup requirements
- **Bypass Tools**: Emergency unlock functions for development

### API Fallback Strategy
- **Parallel Requests**: Simultaneous API calls for maximum reliability
- **Data Prioritization**: Higher balances and comprehensive data preferred
- **Supported APIs**:
  - Primary: MetaMask Kobosu Snap
  - Fallback: Doggy Market API, BlockCypher API, Wonky-ord

## Data Flow

### Wallet Connection Flow
1. **Detection**: Mobile device detection via user agent
2. **Connection**: MetaMask account request → Snap installation → Address retrieval
3. **State Management**: Connection state persisted in localStorage
4. **Recovery**: Automatic reconnection on app return via visibility events

### Transaction Flow
1. **Input Validation**: Amount and address validation
2. **Fee Calculation**: Developer fees computed with dust threshold protection
3. **Transaction Building**: UTXO selection and output creation
4. **Signing**: MetaMask Snap handles transaction signing
5. **Broadcasting**: Transaction submitted to Dogecoin network

### Balance Retrieval Flow
1. **Primary**: MetaMask Snap `doge_getBalance`
2. **Fallback**: Parallel API requests to multiple endpoints
3. **Aggregation**: Results merged with prioritization rules
4. **Caching**: Balance cached for performance

## External Dependencies

### Core Dependencies
- **@metamask/sdk**: MetaMask integration
- **@metamask/providers**: TypeScript provider types
- **@neondatabase/serverless**: PostgreSQL connection
- **drizzle-orm**: Database ORM and migrations

### API Integrations
- **Doggy Market API**: Balance, transactions, NFT metadata
- **BlockCypher API**: Blockchain data and transaction details
- **Wonky-ord**: Ordinals and inscriptions data
- **Ordifind API**: DRC-20 token information
- **CoinGecko API**: Exchange rates and market data

### UI Framework
- **Radix UI**: Accessible component primitives
- **Tailwind CSS**: Utility-first styling
- **@replit/vite-plugin-shadcn-theme-json**: Theme configuration

## Deployment Strategy

### Development
- **Command**: `npm run dev`
- **Server**: Express development server with TSX
- **Client**: Vite dev server with HMR
- **Database**: Drizzle migrations with `npm run db:push`

### Production
- **Build**: `npm run build` - Vite client build + esbuild server bundle
- **Start**: `npm start` - Production server from dist/
- **Environment**: NODE_ENV=production with optimized builds
- **Database**: PostgreSQL via DATABASE_URL environment variable

### Mobile Deployment Considerations
- **Deep Links**: Configured for MetaMask mobile app integration
- **Universal Links**: iOS app association for seamless transitions
- **Connection Recovery**: State persistence across app switches

## Changelog

```
Changelog:
- July 06, 2025. Initial setup
```

## User Preferences

```
Preferred communication style: Simple, everyday language.
```