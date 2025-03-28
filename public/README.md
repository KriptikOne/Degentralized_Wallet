# DogeWallet Authentication Fix Tools

This directory contains several utilities to help fix authentication issues in the DogeWallet application, particularly with two-factor authentication and PIN verification.

## Quick Fix Tools

### 1. `auth-fix-complete.js`
A comprehensive fix that automatically fixes all authentication problems in one go.
- Usage: Visit `/auth-fix-complete.js` in your browser or load it from the console with:
  ```javascript
  fetch('/auth-fix-complete.js').then(r => r.text()).then(eval)
  ```

### 2. `quick-pin-verify.js`
A targeted fix specifically for PIN verification issues.
- Usage: Visit `/quick-pin-verify.js` in your browser or load it from the console with:
  ```javascript
  fetch('/quick-pin-verify.js').then(r => r.text()).then(eval)
  ```

### 3. `test-auth-flow.html`
A comprehensive testing interface for all authentication features.
- Usage: Visit `/test-auth-flow.html` in your browser

## Test Credentials

- **Password**: `DOGECOIN`
- **PIN**: `4269`

## Authentication Types

- **Two-Factor Authentication**: Requires both password and PIN
- **PIN-Only Authentication**: Requires only PIN
- **Password-Only Authentication**: Requires only password

## Common Issues & Solutions

### PIN Verification Not Working
If the PIN verification step does not mark you as authenticated:
1. Use the "Quick PIN Verify" button in Debug Tools
2. Run the `quick-pin-verify.js` script
3. Check browser console for any error messages

### Password Verification Not Working
If the password verification step does not mark you as authenticated:
1. Use the "Fix 2FA" button in Debug Tools
2. Run the `auth-fix-complete.js` script
3. Check browser console for any error messages

### Two-Factor Authentication Flow Stuck
If you're stuck in a loop between password and PIN verification:
1. Use the "Force Unlock" button in Debug Tools
2. Run the `auth-fix-complete.js` script
3. Check browser console logs to see which factor is not being properly verified

## Authentication Debug Panel
The Authentication Debug Panel is available in the application and shows:
1. Current authentication status
2. Verification state of both factors
3. Test mode status
4. Quick fix buttons