# GitHub Copilot Instructions for Degentralized Wallet

## Project Overview

The Degentralized Wallet is a comprehensive, non-custodial Dogecoin wallet application that integrates with MetaMask Snap. It supports Dogecoin transactions, DRC-20 tokens, Dunes tokens, Doginals (NFTs), and includes an innovative browser-based SPV node implementation.

## Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **TailwindCSS** + **shadcn/ui** (Radix UI components)
- **Wouter** for routing (not React Router)
- **TanStack Query** for server state
- **Path aliases**: `@/*` → `client/src/*`, `@shared/*` → `shared/*`

### Backend
- **Node.js** + **Express** with TypeScript
- **PostgreSQL** via **Neon serverless** + **Drizzle ORM**
- **WebSocket** server for P2P proxy (Dogecoin SPV)

### Blockchain
- **MetaMask Snap** (Kobosu Snap) for wallet operations
- **SPV Node** implementation with P2P protocol
- Multiple API providers with fallback mechanism

## Project Structure

```
client/src/        # Frontend React application
  ├── components/  # Reusable UI components
  │   └── ui/      # shadcn/ui components (DO NOT manually edit)
  ├── pages/       # Route pages
  ├── lib/         # Core business logic & services
  │   └── spv/     # SPV node implementation
  ├── hooks/       # Custom React hooks
  ├── contexts/    # React Context providers
  └── utils/       # Utility functions
server/            # Backend Express server
shared/            # Shared types and schemas
__tests__/         # Test files
```

## Coding Conventions

### TypeScript
- **Strict mode enabled** - always provide proper types
- Use explicit return types for functions
- Prefer interfaces for object types
- Use `type` for unions and primitives
- Never use `any` - use `unknown` if type is truly unknown

### React
- **Functional components only** - no class components
- Use hooks for state and effects
- Prefer named exports over default exports for components
- Keep components focused and single-responsibility
- Use TypeScript for prop types (no PropTypes)

### File Naming
- Components: PascalCase (e.g., `NavHeader.tsx`)
- Utilities/services: kebab-case (e.g., `snap-service.ts`)
- Tests: match source file + `.test.tsx` or `.test.ts`
- Types: kebab-case with `.d.ts` or inline

### Code Style
- Use 2 spaces for indentation
- Single quotes for strings
- Semicolons are optional (existing code is mixed)
- Use template literals for string interpolation
- Destructure props and imports when reasonable

### Import Organization
```typescript
// 1. External dependencies
import React from 'react';
import { useQuery } from '@tanstack/react-query';

// 2. Internal absolute imports (using path aliases)
import { Button } from '@/components/ui/button';
import { useMetaMaskSnap } from '@/hooks/use-metamask-snap';

// 3. Relative imports
import { formatDogecoin } from '../utils/format';
```

## Development Commands

### Setup & Development
```bash
npm install          # Install dependencies
npm run dev          # Start dev server (frontend + backend)
npm run check        # TypeScript type checking
npm run build        # Production build
npm start            # Start production server
```

### Testing
```bash
npm test             # Run all tests
npm run test:watch   # Watch mode
npm run test:coverage # Coverage report
```

### Database
```bash
npm run db:push      # Push schema changes to database
```

## Important Guidelines

### MetaMask Snap Integration
- All wallet operations MUST go through `lib/snap-service.ts`
- Check for MetaMask availability before operations
- Handle connection state with proper loading/error states
- Mobile wallet connection uses deep linking (see `lib/mobile-wallet-connector.ts`)
- Use `useMetaMaskSnap` hook for connection management

### Blockchain Addresses
- Dogecoin mainnet addresses start with `D` or `A` (multi-sig)
- Always validate addresses before sending transactions
- Use Base58 validation for address checks
- UTXO amounts are in satoshis (1 DOGE = 100,000,000 satoshis)

### Developer Fee System
- Developer fees are automatically calculated and added to transactions
- Fee addresses and percentages defined in `DEV_FEE_CONFIG`
- Dust threshold: minimum 100 satoshis per output
- DO NOT remove or bypass developer fees

### SPV Node Implementation
- Located in `client/src/lib/spv/`
- Uses WebSocket proxy for P2P connections (browser limitation)
- IndexedDB for header storage (see `spv-storage.ts`)
- Follows Dogecoin protocol specifications
- Never commit hardcoded peer IPs - use DNS seeds

### Security Best Practices
- Never log or expose private keys or sensitive data
- Use `secure-storage.ts` for encrypted local storage
- Validate all user inputs before processing
- Sanitize data before displaying in UI
- Use prepared statements for database queries (Drizzle handles this)
- CORS is configured in server - do not bypass

### API Integration
- Use fallback pattern for API reliability
- Handle rate limits gracefully
- Cache API responses when appropriate (see `rate-service.ts`)
- Always handle API errors with user-friendly messages
- BlockCypher, Wonky-ord, Ordifind, Doggy Market are primary APIs

### Testing Requirements
- Write tests for new features and bug fixes
- Use `@testing-library/react` for component tests
- Mock external dependencies (APIs, MetaMask)
- Tests should be in `__tests__/` directory or co-located
- See `TESTING_GUIDE.md` for comprehensive testing checklist

### UI Components
- Use shadcn/ui components from `@/components/ui/`
- Follow existing component patterns
- Maintain accessibility (ARIA labels, keyboard navigation)
- Use `lucide-react` for icons
- Responsive design is required (mobile-first)
- Dark mode support via TailwindCSS

### Performance
- Use React.memo for expensive components
- Lazy load routes and heavy components
- Optimize images and assets
- Keep bundle size reasonable (<2 MB)
- Use TanStack Query for data fetching and caching

## Dogecoin-Specific Conventions

### Transaction Building
- Fee rate is typically 1-5 DOGE per transaction
- Minimum UTXO size: 100 satoshis (dust threshold)
- Use coin control for UTXO selection when needed
- Always include change output if applicable

### DRC-20 Tokens
- Token operations use inscription-based protocol
- Deploy, mint, and transfer operations have specific formats
- Validate token ticker and amounts before operations

### Doginals (NFTs)
- Inscriptions are Dogecoin-based NFTs
- Content types: images, text, HTML, etc.
- Use `server/find-content.ts` for content parsing

### SPV Node
- Header-only verification (no full blocks)
- Merkle proofs for transaction verification
- Bloom filters for privacy (BIP37)
- Checkpoint sync for faster initial sync

## Files and Directories to Avoid

### Do Not Modify
- `client/src/components/ui/*` - shadcn components (regenerate if needed)
- `node_modules/` - dependencies
- `dist/`, `build/` - build artifacts
- `.github/workflows/*` - CI/CD (unless specifically working on automation)

### Do Not Commit
- `.env` files with secrets
- `node_modules/`
- Build artifacts
- Test coverage reports
- IDE-specific files (already in `.gitignore`)

## Additional Resources

- **Architecture**: See `ARCHITECTURE.md`
- **Testing**: See `TESTING_GUIDE.md` and `TESTING_INFRASTRUCTURE.md`
- **SPV Implementation**: See `SPV_IMPLEMENTATION_COMPLETE.md`
- **Build Automation**: See `BUILD_AUTOMATION.md`
- **Setup Guide**: See `SETUP_GUIDE.md`

## Common Patterns

### Error Handling
```typescript
try {
  const result = await riskyOperation();
  return result;
} catch (error) {
  console.error('Operation failed:', error);
  toast({
    title: 'Error',
    description: error instanceof Error ? error.message : 'An error occurred',
    variant: 'destructive',
  });
  throw error;
}
```

### Toast Notifications
```typescript
import { useToast } from '@/hooks/use-toast';

const { toast } = useToast();

toast({
  title: 'Success',
  description: 'Operation completed successfully',
});
```

### API Calls with TanStack Query
```typescript
import { useQuery } from '@tanstack/react-query';

const { data, isLoading, error } = useQuery({
  queryKey: ['balance', address],
  queryFn: () => fetchBalance(address),
  staleTime: 30000, // 30 seconds
});
```

### Form Handling
```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  address: z.string().min(1, 'Address is required'),
  amount: z.number().positive('Amount must be positive'),
});

const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(schema),
});
```

## Blockchain Constants

```typescript
// Dogecoin network parameters
const DOGE_TO_SATOSHI = 100_000_000;
const DUST_THRESHOLD = 100; // satoshis
const DEFAULT_FEE_RATE = 1; // DOGE
const BLOCK_TIME = 60; // seconds (1 minute)
const MAINNET_PORT = 22556;
const TESTNET_PORT = 44556;
```

## Final Notes

- **Non-custodial** - users control their own keys via MetaMask
- **Self-reliant** - SPV node reduces dependency on centralized APIs
- **Mobile-first** - design for mobile devices first
- **Progressive Web App** - installable on all platforms
- **Community-focused** - built for the Dogecoin community

When in doubt, refer to existing code patterns in the repository. Consistency with existing code is more important than personal preferences.
