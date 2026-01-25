# 🚀 Degentralized Wallet - Setup Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Configuration](#configuration)
4. [Development](#development)
5. [Building for Production](#building-for-production)
6. [Deployment](#deployment)
7. [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Software

- **Node.js** >= 18.0.0 (LTS recommended)
- **npm** >= 9.0.0 (comes with Node.js)
- **Git** >= 2.30.0
- **PostgreSQL** >= 14 (or Neon serverless account)

### Browser Requirements

- **Chrome/Brave** >= 100 (recommended for MetaMask)
- **Firefox** >= 100
- **Safari** >= 16
- **Edge** >= 100

### Required Browser Extensions

- **MetaMask** - Latest version
- **Kobosu Snap** - Installed automatically via MetaMask

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/GreatApe42069/Degentralized_Wallet.git
cd Degentralized_Wallet
```

### 2. Install Dependencies

```bash
npm install
```

This will install all frontend and backend dependencies (~1100 packages).

**Expected Output:**
```
added 1100 packages in 30s
148 packages are looking for funding
```

### 3. Set Up Environment Variables

Create a `.env` file in the root directory:

```bash
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/degentralized_wallet

# Server Configuration
PORT=5000
NODE_ENV=development

# Optional API Keys
OPENAI_API_KEY=your_openai_key_here
COINGECKO_API_KEY=your_coingecko_key_here

# Session Secret (generate a random string)
SESSION_SECRET=your_random_secret_here
```

**Generate Random Secret:**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Database Setup

#### Option A: Local PostgreSQL

1. Install PostgreSQL:
```bash
# Ubuntu/Debian
sudo apt install postgresql postgresql-contrib

# macOS
brew install postgresql
brew services start postgresql

# Windows
# Download from https://www.postgresql.org/download/windows/
```

2. Create database:
```bash
createdb degentralized_wallet
```

3. Update `.env` with your local database URL.

#### Option B: Neon Serverless (Recommended)

1. Sign up at [neon.tech](https://neon.tech)
2. Create a new project
3. Copy the connection string
4. Paste into `.env` as `DATABASE_URL`

### 5. Initialize Database Schema

```bash
npm run db:push
```

This creates all necessary tables using Drizzle ORM.

## Configuration

### MetaMask Snap Configuration

The Kobosu Snap ID is configured in `client/src/lib/snap-constants.ts`:

```typescript
export const SNAP_ID = "npm:@kobosu/snap";
export const SNAP_VERSION = "latest";
```

### Developer Fee Configuration

Configure developer fees in `client/src/lib/developer-fee-config.ts`:

```typescript
export const DEV_FEE_CONFIG = {
  enabled: true, // Set to false to disable all fees
  fees: [
    {
      address: "YOUR_DOGE_ADDRESS_1",
      percentage: 0.01, // 0.01%
      active: true
    },
    {
      address: "YOUR_DOGE_ADDRESS_2",
      percentage: 0.5, // 0.5%
      active: true
    }
  ]
};
```

### API Endpoint Configuration

Backend API endpoints can be configured in `server/routes.ts`. The app uses multiple fallback APIs:

- **Wonky-ord** - Primary for Doginals/DRC20/Dunes
- **BlockCypher** - Transactions and UTXOs
- **Ordifind** - DRC-20 token data
- **Doggy Market** - Balance and NFTs

No API keys required for basic functionality.

## Development

### Start Development Server

```bash
npm run dev
```

This starts both frontend (Vite) and backend (tsx) servers concurrently.

**Expected Output:**
```
> tsx server/index.ts

Server running at http://localhost:5000/
✅ Server startup completed, listening on port 5000
```

**Access the Application:**
- Frontend: `http://localhost:5173` (Vite dev server with HMR)
- Backend: `http://localhost:5000` (Express API server)

### Development Workflow

1. **Make changes** to code in `client/src/` or `server/`
2. **Hot reload** happens automatically for frontend
3. **Server restart** happens automatically for backend (via tsx watch)
4. **Test in browser** at http://localhost:5173

### Enable MetaMask Flask (for Snap Development)

If you need to modify the Snap itself:

1. Install MetaMask Flask (development version):
   - Download from [metamask.io/flask](https://metamask.io/flask/)
2. Enable developer mode in Flask settings
3. Load unpacked snap for testing

### Useful Development Commands

```bash
# Type checking (no build)
npm run check

# Build only (no server)
npm run build

# Database migrations
npm run db:push

# View database in Drizzle Studio
npx drizzle-kit studio

# Update dependencies
npm update

# Security audit
npm audit

# Fix auto-fixable vulnerabilities
npm audit fix
```

### Development Tools

**VS Code Extensions (Recommended):**
- ESLint
- Prettier
- TypeScript
- Tailwind CSS IntelliSense
- Vite (for better HMR)

**Browser DevTools:**
- React Developer Tools
- MetaMask (for Snap debugging)
- Network tab (for API monitoring)

## Building for Production

### 1. Production Build

```bash
npm run build
```

**Output:**
```
dist/
├── public/           # Frontend static files
│   ├── index.html
│   ├── assets/
│   │   ├── index-[hash].js     # ~1.25 MB (minified)
│   │   └── index-[hash].css    # ~110 KB
│   └── manifest.json
└── index.js          # Backend server bundle (~140 KB)
```

### 2. Optimize Bundle Size (Optional)

To reduce the 1.25 MB bundle:

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor': ['react', 'react-dom'],
          'ui': ['@radix-ui/react-dialog', '@radix-ui/react-dropdown-menu'],
          'crypto': ['@metamask/providers', '@metamask/sdk']
        }
      }
    }
  }
});
```

### 3. Test Production Build Locally

```bash
npm run start
```

Visit http://localhost:5000

### 4. Pre-deployment Checklist

- [ ] All tests pass
- [ ] No TypeScript errors (`npm run check`)
- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] MetaMask Snap ID verified
- [ ] Developer fee addresses confirmed
- [ ] HTTPS certificates ready
- [ ] CORS configured for production domain
- [ ] Rate limiting configured
- [ ] Error logging enabled

## Deployment

### Option 1: Traditional VPS (DigitalOcean, AWS, etc.)

1. **Provision server** (Ubuntu 22.04 LTS recommended)

2. **Install Node.js:**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
```

3. **Clone and build:**
```bash
git clone https://github.com/GreatApe42069/Degentralized_Wallet.git
cd Degentralized_Wallet
npm install
npm run build
```

4. **Set up environment:**
```bash
cp .env.example .env
nano .env  # Edit with production values
```

5. **Run with PM2:**
```bash
npm install -g pm2
pm2 start dist/index.js --name degentralized-wallet
pm2 save
pm2 startup  # Follow instructions to enable on boot
```

6. **Set up Nginx reverse proxy:**
```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    location / {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

7. **Enable HTTPS with Let's Encrypt:**
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### Option 2: GitHub Pages (Frontend Only)

**Note:** This deploys only the static frontend. You'll need a separate backend server.

1. **Build static files:**
```bash
npm run build
```

2. **Configure for GitHub Pages:**
```typescript
// vite.config.ts
export default defineConfig({
  base: '/Degentralized_Wallet/',  // Your repo name
  build: {
    outDir: 'dist/public'
  }
});
```

3. **Deploy via GitHub Actions:**

Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm install
      - run: npm run build
      - uses: peaceiris/actions-gh-pages@v3
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          publish_dir: ./dist/public
```

4. **Enable GitHub Pages:**
   - Go to repository Settings → Pages
   - Source: gh-pages branch
   - Save

### Option 3: Vercel (Recommended for Quick Deploy)

1. **Install Vercel CLI:**
```bash
npm install -g vercel
```

2. **Deploy:**
```bash
vercel --prod
```

3. **Configure environment variables** in Vercel dashboard

4. **Set up custom domain** (optional)

### Option 4: Chrome Extension

1. **Update manifest.json:**
```json
{
  "manifest_version": 3,
  "name": "Degentralized Wallet",
  "version": "1.0.0",
  "description": "Self-custodial Dogecoin wallet",
  "permissions": [
    "storage",
    "tabs"
  ],
  "host_permissions": [
    "https://*/*"
  ],
  "action": {
    "default_popup": "index.html",
    "default_icon": {
      "16": "icons/icon-16.png",
      "48": "icons/icon-48.png",
      "128": "icons/icon-128.png"
    }
  }
}
```

2. **Build extension:**
```bash
npm run build
cd dist/public
```

3. **Test locally:**
   - Open Chrome → Extensions → Developer mode
   - Load unpacked → Select `dist/public` folder

4. **Package for Chrome Web Store:**
```bash
zip -r degentralized-wallet-v1.0.0.zip dist/public/
```

5. **Submit to Chrome Web Store:**
   - Create developer account ($5 one-time fee)
   - Upload ZIP file
   - Fill in store listing details
   - Submit for review

## Troubleshooting

### Common Issues

#### Issue: "MetaMask is not installed"

**Solution:**
1. Install MetaMask browser extension
2. Refresh the page
3. Click "Connect Wallet"

#### Issue: "Balance shows 0.00"

**Possible causes:**
1. Not connected to MetaMask → Click connect
2. No Dogecoin in wallet → Get some DOGE!
3. Network issues → Check browser console
4. Snap not working → Try disconnect/reconnect

**Debug steps:**
```javascript
// Open browser console
window.ethereum.request({ method: 'wallet_getSnaps' })
  .then(console.log);  // Should show Kobosu snap
```

#### Issue: "npm install fails"

**Solution:**
```bash
# Clear npm cache
npm cache clean --force

# Delete node_modules and package-lock.json
rm -rf node_modules package-lock.json

# Reinstall
npm install
```

#### Issue: "Build fails with TypeScript errors"

**Solution:**
```bash
# Check for type errors
npm run check

# Update TypeScript
npm install typescript@latest --save-dev

# Regenerate types
npm run build
```

#### Issue: "Database connection fails"

**Solution:**
1. Check DATABASE_URL in `.env`
2. Verify PostgreSQL is running:
```bash
# Check status
sudo systemctl status postgresql

# Restart if needed
sudo systemctl restart postgresql
```
3. Test connection:
```bash
psql $DATABASE_URL
```

#### Issue: "CORS errors in browser"

**Solution:**

Add to `server/index.ts`:
```typescript
import cors from 'cors';

app.use(cors({
  origin: ['http://localhost:5173', 'https://your-domain.com'],
  credentials: true
}));
```

### Debug Mode

Enable debug logging:

```bash
# Frontend
localStorage.setItem('debug', 'wallet:*');

# Backend
DEBUG=express:* npm run dev
```

### Performance Issues

If the app is slow:

1. **Clear browser cache** - Ctrl+Shift+Delete
2. **Reduce auto-refresh frequency** - Edit `wallet-context.tsx`
3. **Disable AI features temporarily** - If not needed
4. **Check network tab** - Look for slow API calls
5. **Update to latest Chrome** - Better performance

### Getting Help

**Resources:**
- GitHub Issues: https://github.com/GreatApe42069/Degentralized_Wallet/issues
- MetaMask Snaps Docs: https://docs.metamask.io/snaps/
- Dogecoin Reddit: r/dogecoin
- Discord: [Your Discord server]

**Bug Report Template:**
```markdown
**Environment:**
- OS: [e.g., Windows 11]
- Browser: [e.g., Chrome 120]
- MetaMask: [e.g., 11.5.0]
- Node.js: [e.g., 18.17.0]

**Steps to Reproduce:**
1. Go to '...'
2. Click on '...'
3. See error

**Expected Behavior:**
[What should happen]

**Actual Behavior:**
[What actually happens]

**Console Errors:**
[Paste browser console errors]

**Screenshots:**
[If applicable]
```

---

## Next Steps

After setup, check out:
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Deep dive into the codebase
- [README.md](./README.md) - Project overview
- [CONTRIBUTING.md](./CONTRIBUTING.md) - Contribution guidelines (if available)

---

**Happy Building! 🚀🐕**

For questions or issues, open a GitHub issue or contact the maintainers.
