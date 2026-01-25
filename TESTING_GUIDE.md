# 🧪 Testing Guide - Degentralized Wallet

## Testing Checklist

This guide provides a comprehensive testing checklist for validating the Degentralized Wallet in a production environment.

## ⚠️ Important Notes

- Most features require a **real browser environment** with MetaMask extension
- Blockchain API calls require **internet access**
- Transaction testing requires **actual Dogecoin** (use testnet when available)
- Some features cannot be tested in sandboxed/headless environments

---

## 1. Build & Environment Tests

### ✅ Build Process
- [ ] `npm install` completes without errors
- [ ] `npm run check` passes TypeScript validation
- [ ] `npm run build` completes successfully
- [ ] Build output exists in `dist/` directory
- [ ] No critical warnings in build output
- [ ] Bundle size is reasonable (<2 MB)

### ✅ Environment Setup
- [ ] `.env` file configured correctly
- [ ] Database connection successful
- [ ] `npm run dev` starts without errors
- [ ] Frontend accessible at localhost:5173
- [ ] Backend accessible at localhost:5000
- [ ] Hot reload works for frontend
- [ ] Backend auto-restarts on code changes

---

## 2. MetaMask Connection Tests

### ✅ Initial Connection
- [ ] "Connect Wallet" button visible
- [ ] Click opens MetaMask prompt
- [ ] Can approve MetaMask connection
- [ ] Snap installation prompt appears
- [ ] Can approve Snap installation
- [ ] Kobosu Snap appears in MetaMask
- [ ] Wallet address displays correctly
- [ ] Address format starts with 'D'
- [ ] Connection status shows "Connected"

### ✅ Disconnection
- [ ] "Disconnect" button works
- [ ] Wallet address clears on disconnect
- [ ] Balance clears on disconnect
- [ ] Can reconnect after disconnect
- [ ] Cached data persists between disconnections
- [ ] Connection state saved in localStorage

### ✅ Reconnection
- [ ] Auto-reconnect on page refresh works
- [ ] Can manually trigger reconnection
- [ ] Reconnection retry logic works
- [ ] Error messages clear on successful reconnection
- [ ] Balance refreshes after reconnection

---

## 3. Balance & Transaction History Tests

### ✅ Balance Display
- [ ] Balance fetches on connection
- [ ] Balance displays in correct format (8 decimals)
- [ ] Balance shows "0.00000000" for empty wallet
- [ ] Balance updates after transactions
- [ ] USD conversion displays (if available)
- [ ] Loading spinner shows during fetch
- [ ] Error message on fetch failure
- [ ] Cached balance used when offline
- [ ] Balance auto-refreshes every 5 minutes

### ✅ Transaction History
- [ ] Transaction list loads
- [ ] Transactions sorted by date (newest first)
- [ ] Each transaction shows:
  - [ ] Transaction hash
  - [ ] Amount
  - [ ] Date/time
  - [ ] Confirmation status
  - [ ] To/from address
- [ ] Can click transaction for details
- [ ] Transaction details modal opens
- [ ] Can copy transaction hash
- [ ] Block explorer link works
- [ ] Empty state shows for no transactions

---

## 4. Send Dogecoin Tests

### ✅ Send Form Validation
- [ ] Address field validates Dogecoin address
- [ ] Invalid address shows error
- [ ] Amount field only accepts numbers
- [ ] Negative amounts rejected
- [ ] Zero amount rejected
- [ ] Amount greater than balance rejected
- [ ] Fee field validates
- [ ] Can select fee priority
- [ ] Total amount calculates correctly
- [ ] Developer fees added if enabled

### ✅ Send Transaction Flow
- [ ] Fill valid send form
- [ ] Click "Send" button
- [ ] MetaMask approval prompt appears
- [ ] Can approve transaction in MetaMask
- [ ] Success message shows on approval
- [ ] Transaction hash displayed
- [ ] Balance updates after send
- [ ] Transaction appears in history
- [ ] Can cancel in MetaMask
- [ ] Cancel shows appropriate message

### ✅ Edge Cases
- [ ] Send to self works
- [ ] Send minimum amount (0.00000001)
- [ ] Send maximum balance minus fee
- [ ] Send with custom fee
- [ ] Send with highest priority fee
- [ ] Network error handled gracefully
- [ ] Insufficient balance error shown

---

## 5. DRC-20 Token Tests

### ✅ Token List
- [ ] DRC-20 page loads
- [ ] Token list fetches from API
- [ ] Tokens display with:
  - [ ] Ticker symbol
  - [ ] Balance
  - [ ] Logo (if available)
- [ ] Empty state for no tokens
- [ ] Loading state while fetching
- [ ] Can refresh token list
- [ ] Token search/filter works

### ✅ Token Operations
- [ ] Can view token details
- [ ] Deploy new token form works
- [ ] Mint token form works
- [ ] Transfer token form works
- [ ] Each operation shows MetaMask prompt
- [ ] Success/error messages display
- [ ] Token balance updates after operations
- [ ] Can copy token address
- [ ] Can add token to MetaMask

---

## 6. Dunes Token Tests

### ✅ Dunes List
- [ ] Dunes page loads
- [ ] Dune tokens fetch from API
- [ ] Tokens display correctly
- [ ] Balance shown for each Dune
- [ ] Empty state for no Dunes
- [ ] Can refresh Dune list

### ✅ Dune Operations
- [ ] Can deploy new Dune
- [ ] Can mint Dune
- [ ] Can transfer Dune
- [ ] MetaMask prompts work
- [ ] Operations complete successfully
- [ ] Balance updates after operations
- [ ] Error handling works

---

## 7. Doginals (NFT) Tests

### ✅ Inscription List
- [ ] Inscriptions page loads
- [ ] User's inscriptions fetch
- [ ] Inscriptions display with:
  - [ ] Preview image/content
  - [ ] Inscription ID
  - [ ] Content type
  - [ ] Creation date
- [ ] Empty state for no inscriptions
- [ ] Can view inscription details
- [ ] Content loads in modal
- [ ] Can copy inscription ID

### ✅ NFT Operations
- [ ] Can transfer inscription
- [ ] Transfer form validates
- [ ] MetaMask prompt appears
- [ ] Transfer completes successfully
- [ ] NFT removed from list after transfer
- [ ] Can view on block explorer
- [ ] Can download inscription content

---

## 8. Wallet Management Tests

### ✅ Multiple Wallets
- [ ] Can import wallet with seed phrase
- [ ] Seed phrase validates (12/24 words)
- [ ] Invalid seed phrase rejected
- [ ] Wallet added to list
- [ ] Can switch between wallets
- [ ] Each wallet shows correct balance
- [ ] Can label/name wallets
- [ ] Can delete wallet (with confirmation)

### ✅ Wallet Settings
- [ ] Can view extended public key
- [ ] Can export wallet (with warning)
- [ ] Can encrypt/decrypt keys
- [ ] Password protection works
- [ ] 2FA setup works (if enabled)
- [ ] Can change password
- [ ] Can disable 2FA

---

## 9. AI Assistant Tests

### ✅ AI Chat
- [ ] AI chat widget loads
- [ ] Can send message
- [ ] AI responds
- [ ] Response is relevant
- [ ] Can ask about wallet features
- [ ] Can ask about transactions
- [ ] Can ask about tokens
- [ ] Chat history preserved
- [ ] Can clear chat history

### ✅ DogeGuide
- [ ] DogeGuide appears
- [ ] Provides helpful tips
- [ ] Context-aware suggestions
- [ ] Can dismiss guide
- [ ] Guide reappears when relevant

---

## 10. Settings & Configuration Tests

### ✅ Settings Page
- [ ] Settings page loads
- [ ] All sections visible:
  - [ ] General settings
  - [ ] Security settings
  - [ ] Network settings
  - [ ] Display settings
- [ ] Changes save correctly
- [ ] Changes persist after refresh

### ✅ Theme
- [ ] Light theme works
- [ ] Dark theme works
- [ ] System theme detection works
- [ ] Theme persists after refresh
- [ ] All components styled correctly
- [ ] No visual glitches

### ✅ Language
- [ ] Language selector works
- [ ] Can change language
- [ ] All text translates
- [ ] Language persists

---

## 11. Navigation & Routing Tests

### ✅ Page Navigation
- [ ] Can navigate to all pages:
  - [ ] Home/Dashboard
  - [ ] Send
  - [ ] Receive
  - [ ] DRC-20
  - [ ] Dunes
  - [ ] Doginals
  - [ ] Transactions
  - [ ] Settings
  - [ ] Help
- [ ] Back/forward buttons work
- [ ] Direct URL navigation works
- [ ] 404 page shows for invalid routes
- [ ] Can return from 404

### ✅ Protected Routes
- [ ] Wallet pages require connection
- [ ] Redirects to connect page if not connected
- [ ] Can navigate after connection
- [ ] Settings accessible without connection

---

## 12. API & Network Tests

### ✅ API Endpoints
Test each endpoint manually or with curl:

```bash
# Balance
curl http://localhost:5000/api/blockchain/address/DAddress.../balance

# Transactions
curl http://localhost:5000/api/blockchain/address/DAddress.../transactions

# DRC-20 tokens
curl http://localhost:5000/api/blockchain/address/DAddress.../drc20

# Dunes
curl http://localhost:5000/api/blockchain/address/DAddress.../dunes

# Exchange rate
curl http://localhost:5000/api/exchange-rate/doge

# Fee rate
curl http://localhost:5000/api/fee-rate/doge
```

- [ ] All endpoints return 200 OK
- [ ] Response format is JSON
- [ ] Data structure matches expected schema
- [ ] Error responses have proper status codes
- [ ] Rate limiting works
- [ ] CORS headers correct

### ✅ Fallback Mechanisms
- [ ] Primary API fails gracefully
- [ ] Fallback to secondary API works
- [ ] Cache used when all APIs fail
- [ ] Error message shows source of data
- [ ] Can manually trigger API retry

---

## 13. Mobile & Responsive Tests

### ✅ Mobile Browser
- [ ] Wallet loads on mobile browser
- [ ] Layout responsive
- [ ] MetaMask mobile deep linking works
- [ ] Can connect via MetaMask mobile app
- [ ] Touch targets appropriately sized
- [ ] Scroll works on all pages
- [ ] Modals display correctly
- [ ] Forms usable on mobile

### ✅ Different Screen Sizes
- [ ] Desktop (1920x1080)
- [ ] Laptop (1366x768)
- [ ] Tablet (768x1024)
- [ ] Mobile (375x667)
- [ ] Portrait mode
- [ ] Landscape mode

---

## 14. Browser Compatibility Tests

Test in multiple browsers:

- [ ] **Chrome** - Latest version
- [ ] **Firefox** - Latest version
- [ ] **Brave** - Latest version
- [ ] **Edge** - Latest version
- [ ] **Safari** - Latest version (Mac/iOS)
- [ ] **Opera** - Latest version

For each browser:
- [ ] MetaMask extension installs
- [ ] Wallet connects
- [ ] All features work
- [ ] UI renders correctly
- [ ] No console errors

---

## 15. Performance Tests

### ✅ Loading Performance
- [ ] Initial page load < 3 seconds
- [ ] Time to Interactive < 5 seconds
- [ ] Balance fetch < 2 seconds
- [ ] Transaction list < 3 seconds
- [ ] Token list < 3 seconds
- [ ] No memory leaks
- [ ] CPU usage reasonable

### ✅ Bundle Size
- [ ] Total bundle < 2 MB
- [ ] Main JS chunk < 1 MB
- [ ] CSS chunk < 200 KB
- [ ] Code splitting implemented
- [ ] Lazy loading works
- [ ] Assets compressed

---

## 16. Security Tests

### ✅ Data Security
- [ ] Private keys never exposed
- [ ] Seed phrases not stored
- [ ] LocalStorage data encrypted
- [ ] No sensitive data in console logs
- [ ] No sensitive data in error messages
- [ ] Session tokens secure
- [ ] HTTPS enforced in production

### ✅ Input Validation
- [ ] All forms validate input
- [ ] SQL injection prevented
- [ ] XSS attacks prevented
- [ ] CSRF protection enabled
- [ ] API rate limiting works
- [ ] No exposed API keys in code

### ✅ Authentication
- [ ] Password hashing works
- [ ] 2FA works correctly
- [ ] Session timeout works
- [ ] Logout clears session
- [ ] Can't bypass authentication

---

## 17. Error Handling Tests

### ✅ Network Errors
- [ ] Network offline handled
- [ ] API timeout handled
- [ ] 404 errors handled
- [ ] 500 errors handled
- [ ] Rate limit errors handled
- [ ] Retry mechanism works

### ✅ User Errors
- [ ] Invalid input rejected
- [ ] Insufficient balance error
- [ ] Invalid address error
- [ ] Transaction rejection handled
- [ ] MetaMask cancel handled
- [ ] Error messages clear and helpful

---

## 18. Edge Cases & Stress Tests

### ✅ Edge Cases
- [ ] Empty wallet (0 balance)
- [ ] Wallet with 1 satoshi
- [ ] Wallet with maximum balance
- [ ] Address with 1000+ transactions
- [ ] Address with 100+ tokens
- [ ] Very long transaction history
- [ ] Slow network connection
- [ ] Intermittent network
- [ ] Concurrent requests

### ✅ Stress Tests
- [ ] Multiple wallets (10+)
- [ ] Rapid wallet switching
- [ ] Multiple transactions in queue
- [ ] Continuous auto-refresh
- [ ] Large token list (100+)
- [ ] Long-running session (1+ hour)

---

## 19. Accessibility Tests

### ✅ Keyboard Navigation
- [ ] Can navigate with Tab
- [ ] Enter key activates buttons
- [ ] Escape closes modals
- [ ] Arrow keys work in lists
- [ ] Focus indicators visible

### ✅ Screen Reader
- [ ] All images have alt text
- [ ] Buttons have ARIA labels
- [ ] Forms have proper labels
- [ ] Error messages announced
- [ ] Loading states announced

### ✅ Contrast & Readability
- [ ] Text contrast ratio > 4.5:1
- [ ] Font size readable (min 14px)
- [ ] Line height comfortable
- [ ] Clickable areas min 44x44px

---

## 20. Chrome Extension Tests

If deployed as extension:

### ✅ Extension Functionality
- [ ] Extension installs
- [ ] Icon appears in toolbar
- [ ] Popup opens correctly
- [ ] Full window mode works
- [ ] Permissions requested correctly
- [ ] Content scripts work
- [ ] Background scripts work
- [ ] Storage API works
- [ ] Message passing works

---

## Test Result Template

Use this template to track test results:

```markdown
## Test Session

**Date:** YYYY-MM-DD
**Tester:** [Name]
**Environment:**
- OS: [Operating System]
- Browser: [Browser + Version]
- MetaMask: [Version]
- Wallet Address: [Test Address]

### Results

| Category | Passed | Failed | Notes |
|----------|--------|--------|-------|
| Build & Environment | 6/6 | 0 | All green |
| MetaMask Connection | 5/6 | 1 | Issue with reconnection |
| Balance Display | 9/9 | 0 | Working perfectly |
| Send Dogecoin | 15/16 | 1 | Edge case: send to self |
| ... | ... | ... | ... |

### Issues Found

1. **Reconnection timeout** - Takes >30s to reconnect
   - Severity: Medium
   - Steps to reproduce: ...
   - Expected: Reconnect in <5s
   - Actual: Takes 30-45s

2. **Send to self** - Error message unclear
   - Severity: Low
   - Steps to reproduce: ...
   - Suggestion: Improve message

### Passed Tests: XX/YY (ZZ%)

### Recommendations
- Fix reconnection timeout
- Improve error messages
- Add loading indicators
```

---

## Automated Testing (Future)

For developers adding automated tests:

### Unit Tests
```bash
npm run test
```

### E2E Tests
```bash
npm run test:e2e
```

### Coverage
```bash
npm run test:coverage
```

---

## Reporting Issues

When reporting bugs found during testing:

1. **Create GitHub Issue** with:
   - Clear title
   - Steps to reproduce
   - Expected vs actual behavior
   - Screenshots/videos
   - Environment details
   - Console errors

2. **Label appropriately**:
   - `bug` - Something broken
   - `enhancement` - Improvement
   - `security` - Security issue
   - `performance` - Performance problem

3. **Provide context**:
   - Which test failed
   - How critical is the issue
   - Suggested fix (if known)

---

**Testing is crucial for wallet security. Thank you for helping make Degentralized Wallet more reliable! 🙏🐕**
