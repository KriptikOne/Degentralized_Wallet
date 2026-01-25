# Degentralized Wallet - MetaMask Dogecoin Wallet Application

## Overview

Degentralized Wallet is a comprehensive cryptocurrency wallet application that provides seamless integration with MetaMask for Dogecoin transactions. The application supports desktop and mobile wallet connections, implements a developer fee structure, and offers advanced features including DRC-20 token support, Doginals (NFTs), and Dunes functionality through the DoggyFi MetaMask Snap integration.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript and Vite
- **UI Framework**: Radix UI components with Tailwind CSS for styling
- **State Management**: React Context API for wallet and authentication state
- **Routing**: Client-side routing for single-page application
- **Testing**: Jest with React Testing Library for unit and integration tests

### Backend Architecture
- **Runtime**: Node.js with Express server
- **Database**: PostgreSQL with Drizzle ORM for data persistence
- **Build Tool**: ESBuild for server bundling
- **Development**: TSX for TypeScript execution in development

### Mobile Support
- **Deep Linking**: Universal Links and Deep Links for MetaMask app integration
- **Connection Recovery**: Automatic connection restoration when returning from MetaMask
- **State Persistence**: localStorage-based connection state management with timestamp tracking

## Key Components

### MetaMask Integration
- **Snap Integration**: Uses DoggyFi's official Kobosu snap (`npm:@doggyfi-official/kobosu`)
- **Connection Management**: Handles both desktop and mobile MetaMask connections
- **Fallback Mechanisms**: Multiple API endpoints for balance and transaction data when snap is unavailable

### Developer Fee System
- **Configurable Structure**: Multi-recipient fee system with percentage-based calculations
- **Dust Protection**: Prevents creation of unspendable outputs below 100 satoshis
- **Integration Points**: Embedded in standard DOGE transfers and DRC-20 operations

### Authentication System
- **Multi-Factor Support**: Password and PIN-based authentication
- **Test Mode**: Development credentials for testing (PIN: 4269, Password: DOGECOIN)
- **Emergency Overrides**: Console-accessible bypass functions for development

### Blockchain Features
- **Dogecoin Transactions**: Send/receive DOGE with fee calculation
- **DRC-20 Tokens**: Deploy, mint, and transfer DRC-20 tokens
- **Doginals Support**: NFT functionality including inscriptions
- **Dunes Integration**: Advanced token features through Dunes protocol

## Data Flow

### Connection Flow
1. User initiates connection to MetaMask
2. Mobile detection determines connection method (deep link vs. direct)
3. App requests snap installation and account access
4. Address derivation using BIP44 path (m/44'/3'/0'/0/0)
5. Balance and transaction data fetched from multiple sources
6. Connection state persisted for session recovery

### Transaction Flow
1. User inputs transaction details in Send component
2. Developer fees calculated and added to transaction
3. Transaction sent through MetaMask snap
4. Fallback to alternative APIs if snap unavailable
5. Transaction confirmation and UI updates

### Fallback API Strategy
- **Parallel Requests**: Simultaneous queries to multiple APIs for reliability
- **Data Prioritization**: Higher balances and more complete data preferred
- **Error Handling**: Independent error tracking per API source

## External Dependencies

### Blockchain APIs
- **Primary**: DoggyFi MetaMask Snap
- **Fallback APIs**:
  - Doggy Market API (`api.doggy.market`)
  - BlockCypher API (`api.blockcypher.com`)
  - Wonky-ord (`wonky-ord.dogeord.io`)
  - Ordifind API (`api.ordifind.com`)

### Third-Party Services
- **MetaMask SDK**: `@metamask/sdk` for wallet connection
- **Exchange Rates**: CoinGecko API for DOGE/USD pricing
- **Fee Estimation**: Mempool.space and BlockCypher for network fees

### Database
- **Provider**: Neon Database (PostgreSQL)
- **ORM**: Drizzle with schema-based migrations
- **Connection**: Serverless connection pooling

## Deployment Strategy

### Environment Configuration
- **Development**: Local development with hot reloading via Vite
- **Production**: Bundled build with ESBuild for server and Vite for client
- **Database**: Environment-based DATABASE_URL configuration

### Build Process
1. **Client Build**: Vite builds React application to `dist/public`
2. **Server Build**: ESBuild bundles Express server to `dist/index.js`
3. **Database Migrations**: Drizzle migrations applied on deployment

### Scripts
- `npm run dev`: Development server with hot reloading
- `npm run build`: Production build for both client and server
- `npm run start`: Production server startup
- `npm run db:push`: Database schema synchronization

## Changelog
- July 06, 2025: Initial setup
- July 06, 2025: Enhanced DRC20 and Dunes integration
  - Added Ordifind API integration for Dunes balance fetching
  - Fixed DRC20 token display to show both Total and Transferable amounts
  - Created inscriptions API endpoint for Doginals from explorer APIs
  - Updated data mapping to handle different API response formats
- July 06, 2025: Comprehensive Dunes metadata enhancement
  - Enhanced HTML parsing from wonky-ord.dogeord.io for complete metadata extraction
  - Added detailed metadata fields: timestamp, etching block, transaction hash, supply info
  - Implemented robust parsing for turbo status, mint info, premine, cap, divisibility
  - Added filtering to remove empty fields from API responses for cleaner data
  - Fixed DRC20 label from "Available" to "Transferable" as requested
- July 06, 2025: Fixed balance system and transaction details
  - Removed fake fallback data from balance endpoint 
  - Fixed TransactionDetails formatValue function to handle null values safely
  - Restored balance API to use proper sources (doggy.market, blockcypher)
  - System now relies on frontend localStorage cache for failed API responses
  - Eliminated JavaScript TypeError in transaction details expansion
- July 06, 2025: Implemented UTXO-based balance calculation
  - Added BlockCypher UTXO analysis to distinguish inscription vs spendable UTXOs
  - UTXOs with exactly 0.001 DOGE (100,000 satoshis) identified as inscriptions/DRC20s/Dunes
  - Total balance: 3.00400000 DOGE, Spendable balance: 3.00000000 DOGE
  - Successfully identified 4 inscription UTXOs and 1 spendable UTXO
  - Balance system now shows real UTXO values instead of 0.00000000 DOGE
- July 06, 2025: Added DRC-20 filtering for NFT collectibles page
  - Implemented async content fetching to check inscription content for DRC-20 patterns
  - Successfully filters "Shibescription 176899022" containing `{"p":"drc-20","op":"transfer","tick":"dogx","amt":"2"}`
  - Added pattern detection for Shibescription titles with content verification
  - DRC-20 tokens now properly excluded from visual NFT collectibles display
  - Enhanced filtering with both title pattern matching and content inspection
- July 07, 2025: Fixed MetaMask Snap balance connection and method parameters
  - Completely removed all failing Doggy Market API references (HTTP 403 errors)
  - Fixed MetaMask Snap balance method to use correct DoggyFi documentation parameters
  - Added proper snap installation and enablement verification before balance calls
  - Implemented timeout protection (10 seconds) to prevent hanging requests
  - Enhanced balance system to work with connected Ethereum account context instead of passing Dogecoin addresses
  - System now prioritizes MetaMask Snap, falls back to working BlockCypher API when snap unavailable
- July 07, 2025: Emergency revert of problematic function signature changes
  - Reverted DRC20 method calls that were causing application crashes
  - Snap service methods currently use stub implementations that throw errors
  - Application restored to stable working state with real balance display
  - All wallet functionality operational except DRC20 operations (snap limitations)
- July 07, 2025: Successfully completed inscription filtering and display system
  - Confirmed DRC-20 filtering system working correctly (filtering out Shibescription 176899022)
  - System correctly identifies and displays 2 visual inscriptions (HTML and WebP) from user's wallet
  - Added comprehensive debug logging to track data flow from API through filtering to UI
  - Resolved UI rendering issue with filtered inscriptions display
  - Visual NFT collectibles page now properly shows real inscriptions while excluding DRC-20 text tokens

## User Preferences

Preferred communication style: Simple, everyday language.