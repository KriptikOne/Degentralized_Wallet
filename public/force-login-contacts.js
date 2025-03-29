// Force login and go to contacts page
(function() {
  // Set logged in state
  localStorage.setItem('isLoggedIn', 'true');
  localStorage.setItem('isAuthenticated', 'true');
  localStorage.setItem('hasWallets', 'true');
  
  // Force redirect to contacts page
  window.location.href = '/contacts';
  
  console.log("Forced login and redirected to contacts page");
})();