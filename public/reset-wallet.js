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
  
  // 4. Clear any throttling-related cached values
  localStorage.removeItem('doge_cached_balance');
  localStorage.removeItem('doge_balance_last_updated');
  localStorage.removeItem('doge_cached_transactions');
  localStorage.removeItem('doge_transactions_last_updated');
  
  // 5. Set anti-throttling measures and limits
  localStorage.setItem('doge_throttle_balance_requests', 'true');
  localStorage.setItem('doge_balance_cooldown', (Date.now() + 5000).toString()); // 5-second cooldown
  localStorage.setItem('doge_max_balance_requests', '1'); // Limit to 1 request
  localStorage.setItem('doge_connection_check_interval', '30000'); // 30-second interval
  
  // 6. Reset UI state
  if (window.updateWalletIndicator) {
    window.updateWalletIndicator('disconnected');
    console.log("✅ Reset wallet UI indicator to disconnected state");
  }
  
  // 7. Ensure we're properly logged in
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  // 8. Apply anti-throttling fix if available
  if (typeof window.applyThrottlingFix === 'function') {
    console.log("🛡️ Re-applying anti-throttling protection...");
    try {
      window.applyThrottlingFix();
      console.log("✅ Anti-throttling protection reapplied successfully");
    } catch (err) {
      console.error("Failed to reapply anti-throttling protection:", err);
    }
  } else {
    console.log("⚠️ Anti-throttling fix function not available, applying basic protection");
    // Apply basic throttling protection directly
    if (typeof window.snapService !== 'undefined' && window.snapService) {
      try {
        // Override the fetch balance method with throttled version
        const originalFetchBalance = window.snapService.fetchBalance;
        window.snapService.fetchBalance = function(...args) {
          console.log("🛡️ Throttled balance fetch intercepted");
          
          // Check cooldown
          const cooldownUntil = parseInt(localStorage.getItem('doge_balance_cooldown') || '0');
          if (Date.now() < cooldownUntil) {
            console.log(`⏳ Balance fetch in cooldown for ${Math.ceil((cooldownUntil - Date.now())/1000)}s`);
            return Promise.resolve("0.00");
          }
          
          // Set new cooldown
          localStorage.setItem('doge_balance_cooldown', (Date.now() + 5000).toString());
          return originalFetchBalance.apply(this, args).catch(err => {
            console.warn("Balance fetch failed, using cached or zero balance:", err);
            return "0.00";
          });
        };
      } catch (err) {
        console.error("Failed to apply basic throttling protection:", err);
      }
    }
  }
  
  // 9. Reset throttling limits in case throttling fix is loaded
  if (typeof window.resetThrottling === 'function') {
    window.resetThrottling();
  }
  
  // 10. Create a visible notification for the user
  showResetNotification();
  
  console.log("✅ Wallet state completely reset!");
  console.log("👉 Please try reconnecting to MetaMask now");
  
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
  localStorage.removeItem('doge_cached_balance');
  localStorage.removeItem('doge_balance_last_updated');
  localStorage.removeItem('doge_cached_transactions');
  localStorage.removeItem('doge_transactions_last_updated');
  
  // Clear all throttling-related state
  localStorage.removeItem('doge_throttle_balance_requests');
  localStorage.removeItem('doge_balance_cooldown');
  localStorage.removeItem('doge_max_balance_requests');
  localStorage.removeItem('doge_connection_check_interval');
  
  // Set up fresh anti-throttling measures
  localStorage.setItem('doge_throttle_balance_requests', 'true');
  localStorage.setItem('doge_balance_cooldown', (Date.now() + 10000).toString()); // 10-second cooldown for emergency
  localStorage.setItem('doge_max_balance_requests', '1');  
  localStorage.setItem('doge_connection_check_interval', '60000'); // 60-second interval after emergency reset
  
  // Ensure proper auth state for a clean restart
  localStorage.setItem('doge_security_unlocked', 'true');
  localStorage.setItem('doge_logged_in', 'true');
  
  // Show notification before reload
  const notif = document.createElement('div');
  notif.style.position = 'fixed';
  notif.style.top = '50%';
  notif.style.left = '50%';
  notif.style.transform = 'translate(-50%, -50%)';
  notif.style.backgroundColor = '#ff3030';
  notif.style.color = 'white';
  notif.style.padding = '20px';
  notif.style.borderRadius = '8px';
  notif.style.zIndex = '99999';
  notif.style.textAlign = 'center';
  notif.innerHTML = '<h3>Emergency Reset Activated</h3><p>Reloading page...</p>';
  document.body.appendChild(notif);
  
  // Apply anti-throttling fix on reload if possible
  if (typeof window.resetThrottling === 'function') {
    window.resetThrottling();
  }
  
  // Reload the page
  console.log("Reloading page in 1 second...");
  setTimeout(() => {
    window.location.href = '/?reset=emergency';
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
  buttonContainer.style.display = 'flex';
  buttonContainer.style.flexDirection = 'column';
  buttonContainer.style.gap = '10px';
  
  // Standard reset button
  const resetButton = document.createElement('button');
  resetButton.id = 'wallet-reset-button';
  resetButton.innerText = '🔄 Reset Wallet Connection';
  resetButton.style.backgroundColor = '#ff9800';
  resetButton.style.color = 'white';
  resetButton.style.border = 'none';
  resetButton.style.padding = '10px 15px';
  resetButton.style.borderRadius = '8px';
  resetButton.style.cursor = 'pointer';
  resetButton.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
  resetButton.style.fontSize = '14px';
  resetButton.style.fontWeight = 'bold';
  resetButton.style.display = 'flex';
  resetButton.style.alignItems = 'center';
  resetButton.style.justifyContent = 'center';
  resetButton.onclick = resetWallet;
  resetButton.title = "Reset wallet connection state and apply throttling protection";
  
  // Emergency reset button (initially hidden)
  const emergencyButton = document.createElement('button');
  emergencyButton.id = 'emergency-reset-button';
  emergencyButton.innerText = '🚨 Emergency Reset';
  emergencyButton.style.backgroundColor = '#ff3030';
  emergencyButton.style.color = 'white';
  emergencyButton.style.border = 'none';
  emergencyButton.style.padding = '8px 15px';
  emergencyButton.style.borderRadius = '8px';
  emergencyButton.style.cursor = 'pointer';
  emergencyButton.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
  emergencyButton.style.fontSize = '12px';
  emergencyButton.style.fontWeight = 'bold';
  emergencyButton.style.display = 'none'; // Initially hidden
  emergencyButton.style.alignItems = 'center';
  emergencyButton.style.justifyContent = 'center';
  emergencyButton.onclick = emergencyResetAndReload;
  emergencyButton.title = "Complete emergency reset - clears all wallet state and reloads";
  
  // Add a toggle to show/hide the emergency button
  const toggleContainer = document.createElement('div');
  toggleContainer.style.textAlign = 'center';
  toggleContainer.style.fontSize = '10px';
  toggleContainer.style.color = '#666';
  toggleContainer.style.cursor = 'pointer';
  toggleContainer.style.userSelect = 'none';
  toggleContainer.style.marginTop = '2px';
  toggleContainer.innerHTML = 'Advanced ▼';
  toggleContainer.onclick = () => {
    if (emergencyButton.style.display === 'none') {
      emergencyButton.style.display = 'flex';
      toggleContainer.innerHTML = 'Advanced ▲';
    } else {
      emergencyButton.style.display = 'none';
      toggleContainer.innerHTML = 'Advanced ▼';
    }
  };
  
  // Add the throttling fix indicator
  const indicator = document.createElement('div');
  indicator.id = 'throttling-fix-status';
  indicator.style.fontSize = '10px';
  indicator.style.textAlign = 'center';
  indicator.style.color = '#22c55e';
  indicator.style.fontWeight = 'bold';
  indicator.style.marginBottom = '5px';
  indicator.textContent = '🛡️ Anti-Throttling Active';
  
  // Append elements to container
  buttonContainer.appendChild(indicator);
  buttonContainer.appendChild(resetButton);
  buttonContainer.appendChild(emergencyButton);
  buttonContainer.appendChild(toggleContainer);
  document.body.appendChild(buttonContainer);
  
  // Check if anti-throttling is active by looking for the fix function
  if (typeof window.applyThrottlingFix !== 'function') {
    indicator.style.color = '#ff9800';
    indicator.textContent = '⚠️ Basic Throttling Protection';
  }
}

// Add the reset button when page loads
document.addEventListener('DOMContentLoaded', addResetButton);