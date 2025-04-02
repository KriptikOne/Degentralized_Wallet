# Testing PIN Authentication After Logout

This guide provides step-by-step instructions for testing the PIN authentication after logout functionality in DogeWallet.

## What's been fixed?

Previously, when logging out and trying to log back in using PIN authentication:
1. The PIN input field wasn't properly cleared after submission
2. Even when entering the correct PIN, the app didn't properly update the login state
3. The authentication flow got stuck in a limbo state

We've implemented a fix that:
1. Ensures PIN input is properly cleared after submission to prevent autofill issues
2. Sets all required login state flags when PIN authentication succeeds
3. Adds emergency recovery mechanisms if authentication gets stuck

## Testing options

### Option 1: Using the Auth Test Panel (Recommended)

1. Navigate to Settings > Security in the web app
2. Scroll down to the "Authentication Test Panel"
3. Find the "Logout Authentication Tests" section
4. Click the "Test PIN After Logout" button
5. After the page refreshes, enter the test PIN: **4269**
6. You should be automatically logged in and redirected to the test panel

### Option 2: Using the Verification Script

1. Open your browser's developer console (F12 or right-click > Inspect > Console)
2. Type this command to load the verification script:
   ```javascript
   var script = document.createElement('script'); script.src = '/verify-pin-after-logout.js'; document.head.appendChild(script);
   ```
3. Once loaded, run the test steps by typing:
   ```javascript
   window.progressPINLogoutTest()
   ```
4. Follow the prompts in the console and continue running the same command to progress through each stage
5. When complete, you'll see a success message indicating the test passed

### Option 3: Manual Testing

1. Navigate to Settings > Security
2. Enable PIN protection with the PIN: **4269**
3. Disable password protection
4. Log out (Click profile > Logout)
5. When prompted for your PIN, enter: **4269**
6. You should be successfully logged in

## If the test fails

If you encounter issues during testing, use the emergency recovery commands:

```javascript
// In browser console, run:
window.fixPINAfterLogout()
```

Or use the "Fix PIN Authentication" button in the Auth Test Panel when it appears.

## Verification

The authentication flow is successful when:
- After entering the PIN, you're automatically logged in 
- The PIN input field is cleared after submission
- No authentication errors appear in the console logs
- You don't get stuck in an authentication loop

## Additional notes

- The test PIN is always **4269**
- The fix is implemented in `fix-pin-after-logout.js` 
- A browser-loadable emergency version is also available at `/fix-pin-after-logout.js`
- The fix addresses issues with the logged_in state not being properly set