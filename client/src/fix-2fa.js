// Add this to your console when both password and PIN are verified but it's not unlocking

function fix2FA() {
  localStorage.setItem('doge_password_verified', 'true');
  localStorage.setItem('doge_pin_verified', 'true');
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  console.log('✅ All auth flags set to TRUE');
  window.location.reload();
}

// Just copy and paste this into your browser console when stuck:
// fix2FA()