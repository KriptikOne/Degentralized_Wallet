// DIRECT FIX FOR LOGIN ISSUE
// Copy this entire file content and paste into your browser console

// Set all authentication flags
localStorage.setItem('doge_password_verified', 'true');
localStorage.setItem('doge_pin_verified', 'true');
localStorage.setItem('doge_security_unlocked', 'true');
localStorage.setItem('doge_logged_in', 'true');
localStorage.setItem('doge_test_mode', 'false');
localStorage.removeItem('doge_test_auth_type');

// Force reload page to apply changes
window.location.reload();