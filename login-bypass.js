/**
 * DIRECT LOGIN BYPASS FOR DOGECOIN WALLET
 * 
 * 1. Copy the entire content of this file
 * 2. Open your browser's developer console:
 *    - Press F12 or right-click and select "Inspect" > "Console"
 * 3. Paste this code into the console and press Enter
 * 4. The wallet will automatically unlock and reload
 */

// COPY EVERYTHING BELOW THIS LINE
// -----------------------------------------

// Reset test mode first
localStorage.removeItem('doge_test_mode');
localStorage.removeItem('doge_test_auth_type');

// Set all authentication flags to true
localStorage.setItem('doge_password_verified', 'true');
localStorage.setItem('doge_pin_verified', 'true');
localStorage.setItem('doge_security_unlocked', 'true');
localStorage.setItem('doge_logged_in', 'true');

// Log successful change
console.log('✅ SUCCESS: All authentication flags set to TRUE');
console.log('🔓 Forcing unlock and reloading page...');

// Reload page to apply changes
setTimeout(() => {
  window.location.reload();
}, 500);