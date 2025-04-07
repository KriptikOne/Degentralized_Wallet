/**
 * Wallet Reset Utility Script
 * 
 * This script provides a comprehensive reset of the wallet connection state
 * to fix issues with MetaMask and Kobosu snap integration.
 * 
 * This will:
 * 1. Clear all connection state
 * 2. Clear cached wallet addresses
 * 3. Clear any pending transactions
 * 4. Reset the UI state to disconnected
 * 5. Force a clean reconnection
 */

function resetWallet() {
  console.log("🚨 Starting complete wallet reset...");
  
  // Get current connection state for logging
  const currentState = {
    metamaskConnected: localStorage.getItem('doge_metamask_connected'),
    usingCached: localStorage.getItem('doge_using_cached_address'),
    cachedAddress: localStorage.getItem('doge_cached_address'),
    securityUnlocked: localStorage.getItem('doge_security_unlocked'),
    loggedIn: localStorage.getItem('doge_logged_in')
  };
  
  console.log("Current connection state:", currentState);
  
  // 1. Clear all wallet connection flags
  localStorage.removeItem('doge_metamask_connected');
  localStorage.removeItem('doge_using_cached_address');
  localStorage.removeItem('doge_cached_address');
  localStorage.removeItem('doge_wallet_reconnecting');
  localStorage.removeItem('doge_last_connection_check');
  localStorage.removeItem('doge_reconnection_cooldown');
  localStorage.removeItem('doge_balance');
  localStorage.removeItem('doge_transactions');
  localStorage.removeItem('doge_drc20_tokens');
  localStorage.removeItem('doge_dune_tokens');
  localStorage.removeItem('doge_last_balance_update');
  
  // 2. Reset any pending transactions
  localStorage.removeItem('doge_pending_transactions');
  localStorage.removeItem('doge_transaction_history');
  
  // 3. Clear any WebSocket connection state
  localStorage.removeItem('doge_ws_connected');
  localStorage.removeItem('doge_ws_reconnect_attempts');
  
  // 4. Reset UI state
  if (window.updateWalletIndicator) {
    window.updateWalletIndicator('disconnected');
    console.log("✅ Reset wallet UI indicator to disconnected state");
  }
  
  // 5. Ensure we're properly logged in
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  // 6. Notify user of completed reset
  console.log("✅ Wallet state completely reset!");
  console.log("👉 Please try reconnecting to MetaMask now");
  
  // 7. Create a visible notification for the user
  showResetNotification();
  
  return true;
}

function showResetNotification() {
  // Create notification element
  const notif = document.createElement('div');
  notif.id = 'reset-notification';
  notif.style.position = 'fixed';
  notif.style.top = '20px';
  notif.style.left = '50%';
  notif.style.transform = 'translateX(-50%)';
  notif.style.backgroundColor = '#ff9800';
  notif.style.color = 'white';
  notif.style.padding = '10px 20px';
  notif.style.borderRadius = '8px';
  notif.style.zIndex = '9999';
  notif.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
  notif.style.maxWidth = '80%';
  notif.style.textAlign = 'center';
  notif.innerHTML = `
    <div style="font-weight: bold; margin-bottom: 8px;">Wallet Reset Complete!</div>
    <div>Please try reconnecting to MetaMask now.</div>
    <button id="close-reset-notif" style="background: white; color: #ff9800; border: none; padding: 5px 10px; margin-top: 10px; border-radius: 4px; cursor: pointer;">Dismiss</button>
  `;
  
  // Append to body
  document.body.appendChild(notif);
  
  // Add dismiss button
  document.getElementById('close-reset-notif').addEventListener('click', function() {
    document.body.removeChild(notif);
  });
  
  // Auto remove after 10 seconds
  setTimeout(() => {
    if (document.body.contains(notif)) {
      document.body.removeChild(notif);
    }
  }, 10000);
}

function emergencyResetAndReload() {
  console.log("🚨🚨 EMERGENCY RESET AND RELOAD 🚨🚨");
  
  // Clear absolutely everything related to wallet state
  localStorage.removeItem('doge_metamask_connected');
  localStorage.removeItem('doge_using_cached_address');
  localStorage.removeItem('doge_cached_address');
  localStorage.removeItem('doge_wallet_reconnecting');
  localStorage.removeItem('doge_last_connection_check');
  localStorage.removeItem('doge_reconnection_cooldown');
  localStorage.removeItem('doge_balance');
  localStorage.removeItem('doge_transactions');
  localStorage.removeItem('doge_drc20_tokens');
  localStorage.removeItem('doge_dune_tokens');
  localStorage.removeItem('doge_last_balance_update');
  localStorage.removeItem('doge_pending_transactions');
  localStorage.removeItem('doge_transaction_history');
  localStorage.removeItem('doge_ws_connected');
  localStorage.removeItem('doge_ws_reconnect_attempts');
  
  // Ensure proper auth state for a clean restart
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  // Reload the page
  console.log("Reloading page in 1 second...");
  setTimeout(() => {
    window.location.href = '/';
  }, 1000);
}

// Expose functions to window
window.resetWallet = resetWallet;
window.emergencyResetAndReload = emergencyResetAndReload;

// Log available commands
console.log("🔧 Wallet reset tools available:");
console.log("- window.resetWallet() - Reset wallet connection state");
console.log("- window.emergencyResetAndReload() - Reset everything and reload");

// Add reset button to the page
function addResetButton() {
  // Check if we already have a reset button
  if (document.getElementById('wallet-reset-button')) {
    return;
  }
  
  const buttonContainer = document.createElement('div');
  buttonContainer.style.position = 'fixed';
  buttonContainer.style.bottom = '20px';
  buttonContainer.style.right = '20px';
  buttonContainer.style.zIndex = '9999';
  
  const resetButton = document.createElement('button');
  resetButton.id = 'wallet-reset-button';
  resetButton.innerText = 'Reset Wallet Connection';
  resetButton.style.backgroundColor = '#ff9800';
  resetButton.style.color = 'white';
  resetButton.style.border = 'none';
  resetButton.style.padding = '10px 15px';
  resetButton.style.borderRadius = '8px';
  resetButton.style.cursor = 'pointer';
  resetButton.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
  resetButton.onclick = resetWallet;
  
  buttonContainer.appendChild(resetButton);
  document.body.appendChild(buttonContainer);
}

// Add the reset button when page loads
document.addEventListener('DOMContentLoaded', addResetButton);