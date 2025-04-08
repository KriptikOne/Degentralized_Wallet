/**
 * DoggyFi Kobosu Snap Repair Utility
 * 
 * This utility fixes common issues with the DoggyFi Kobosu snap
 * that can cause "Cannot read properties of undefined (reading 'reduce')" errors
 * and "t.unspents is not iterable" errors when fetching balances and transactions.
 * 
 * It implements a recommended workflow for recovering from these error states
 * and ensuring the snap is properly initialized.
 */

(function() {
  // Debug mode for more verbose logging
  const DEBUG = true;
  
  // Add a global flag to indicate when the script is loaded
  window.kobosuSnapFixLoaded = true;
  
  // Log with prefix and optional type (info, warn, error)
  function log(message, type = 'info', errorObj = null) {
    const prefix = '🐕 [Kobosu Fix]';
    
    if (type === 'warn') {
      if (errorObj) {
        console.warn(`${prefix} ⚠️ ${message}`, errorObj);
      } else {
        console.warn(`${prefix} ⚠️ ${message}`);
      }
    } else if (type === 'error') {
      if (errorObj) {
        console.error(`${prefix} ❌ ${message}`, errorObj);
      } else {
        console.error(`${prefix} ❌ ${message}`);
      }
    } else if (DEBUG || type !== 'debug') {
      if (errorObj) {
        console.log(`${prefix} ℹ️ ${message}`, errorObj);
      } else {
        console.log(`${prefix} ℹ️ ${message}`);
      }
    }
  }
  
  /**
   * Check if MetaMask is available and unlocked
   */
  async function checkMetaMaskStatus() {
    try {
      if (!window.ethereum) {
        log('MetaMask not detected', 'error');
        return false;
      }
      
      // Check if MetaMask is unlocked by attempting to get accounts
      const accounts = await window.ethereum.request({
        method: 'eth_accounts'
      });
      
      if (!accounts || accounts.length === 0) {
        log('MetaMask is locked or not connected', 'error');
        return false;
      }
      
      log(`MetaMask is available and unlocked: ${accounts[0].substring(0, 10)}...`, 'info');
      return true;
    } catch (error) {
      log(`Error checking MetaMask status: ${error.message}`, 'error');
      return false;
    }
  }
  
  /**
   * Check if Kobosu snap is installed and functional
   */
  async function checkSnapStatus() {
    try {
      if (!window.ethereum) {
        return false;
      }
      
      // Try to get installed snaps
      const snaps = await window.ethereum.request({
        method: 'wallet_getSnaps'
      });
      
      const kobosuSnapId = 'npm:@doggyfi-official/kobosu';
      
      if (!snaps || !snaps[kobosuSnapId]) {
        log('Kobosu snap not installed', 'warn');
        return false;
      }
      
      log(`Kobosu snap installed: ${JSON.stringify(snaps[kobosuSnapId].version)}`, 'info');
      return true;
    } catch (error) {
      log(`Error checking snap status: ${error.message}`, 'error');
      return false;
    }
  }
  
  /**
   * Connect to MetaMask with permission
   */
  async function connectToMetaMask() {
    try {
      if (!window.ethereum) {
        return false;
      }
      
      // Request connection with full permissions
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });
      
      if (!accounts || accounts.length === 0) {
        log('Failed to connect to MetaMask', 'error');
        return false;
      }
      
      // Mark as connected in local storage
      localStorage.setItem('doge_metamask_connected', 'true');
      
      log(`Connected to MetaMask: ${accounts[0].substring(0, 10)}...`, 'info');
      return true;
    } catch (error) {
      log(`Error connecting to MetaMask: ${error.message}`, 'error');
      return false;
    }
  }
  
  /**
   * Install or update the Kobosu snap
   */
  async function installKobosuSnap() {
    try {
      if (!window.ethereum) {
        return false;
      }
      
      // Request installation or update of the snap
      const result = await window.ethereum.request({
        method: 'wallet_requestSnaps',
        params: {
          'npm:@doggyfi-official/kobosu': {}
        }
      });
      
      if (!result || !result['npm:@doggyfi-official/kobosu']) {
        log('Failed to install Kobosu snap', 'error');
        return false;
      }
      
      log('Kobosu snap installed/updated successfully', 'info');
      return true;
    } catch (error) {
      log(`Error installing Kobosu snap: ${error.message}`, 'error');
      return false;
    }
  }
  
  /**
   * Test the snap by retrieving address
   */
  async function testSnapWithAddress() {
    try {
      if (!window.ethereum) {
        return false;
      }
      
      // Try to get Dogecoin address through the snap
      const address = await window.ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: 'npm:@doggyfi-official/kobosu',
          request: {
            method: 'doge_getAddress',
            params: { addressIndex: 0 }
          }
        }
      });
      
      if (!address) {
        log('Failed to retrieve Dogecoin address from snap', 'error');
        return false;
      }
      
      log(`Successfully retrieved Dogecoin address: ${address.substring(0, 10)}...`, 'info');
      
      // Store the address in local storage
      localStorage.setItem('doge_cached_address', address);
      
      return true;
    } catch (error) {
      log(`Error testing snap with address: ${error.message}`, 'error');
      return false;
    }
  }
  
  /**
   * Test the snap by retrieving balance
   */
  async function testSnapWithBalance() {
    try {
      if (!window.ethereum) {
        return false;
      }
      
      // Try to get Dogecoin balance through the snap
      const balance = await window.ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: 'npm:@doggyfi-official/kobosu',
          request: {
            method: 'doge_getBalance',
            params: { addressIndex: 0 }
          }
        }
      });
      
      if (balance === undefined || balance === null) {
        log('Failed to retrieve Dogecoin balance from snap', 'error');
        return false;
      }
      
      // Store the balance in local storage
      const balanceStr = typeof balance === 'string' ? balance : String(balance);
      localStorage.setItem('doge_cached_balance', balanceStr);
      localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
      
      log(`Successfully retrieved Dogecoin balance: ${balanceStr} DOGE`, 'info');
      return true;
    } catch (error) {
      log(`Error testing snap with balance: ${error.message}`, 'error');
      
      // Check specifically for the reduce error
      if (error.message && error.message.includes('reduce')) {
        log('Detected the specific reduce error - will try advanced fix', 'warn');
        return await fixReduceError();
      }
      
      return false;
    }
  }
  
  /**
   * Reinstall the snap from scratch (more aggressive fix)
   */
  async function reinstallSnap() {
    try {
      if (!window.ethereum) {
        return false;
      }
      
      // First try to remove the snap (if possible)
      try {
        log('Attempting to remove existing snap...', 'info');
        await window.ethereum.request({
          method: 'wallet_removeSnap',
          params: { snapId: 'npm:@doggyfi-official/kobosu' }
        });
        log('Successfully removed existing snap', 'info');
      } catch (e) {
        log(`Could not remove existing snap: ${e.message}`, 'warn');
      }
      
      // Clear all cached data
      localStorage.removeItem('doge_cached_address');
      localStorage.removeItem('doge_cached_balance');
      localStorage.removeItem('doge_cached_balance_timestamp');
      localStorage.removeItem('doge_cached_transactions');
      localStorage.removeItem('doge_cached_transactions_timestamp');
      localStorage.removeItem('doge_balance_fetch_error');
      
      // Short pause to allow cleanup
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Reconnect to MetaMask
      const connected = await connectToMetaMask();
      if (!connected) {
        return false;
      }
      
      // Now install the snap again
      const installed = await installKobosuSnap();
      if (!installed) {
        return false;
      }
      
      // Another short pause to allow initialization
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Test with address
      const addressOk = await testSnapWithAddress();
      if (!addressOk) {
        return false;
      }
      
      // Final test with balance
      return await testSnapWithBalance();
    } catch (error) {
      log(`Error reinstalling snap: ${error.message}`, 'error');
      return false;
    }
  }
  
  /**
   * Advanced fix for the "reduce" error.
   * This attempts to fix the state of the snap by performing specific operations
   * in the correct sequence based on the snap's internal design.
   * 
   * The "reduce" error occurs when the UTXO list is undefined or not properly formatted in the snap's state.
   * This fix attempts multiple strategies to rebuild that state.
   */
  async function fixReduceError() {
    // Force mark the balance fetch error in localStorage so the UI shows it
    localStorage.setItem('doge_balance_fetch_error', 'true');
    
    // Also notify the UI directly that we detected this specific error type
    window.dispatchEvent(new CustomEvent('kobosu_error_detected', { 
      detail: { type: 'reduce', message: 'Cannot read properties of undefined (reading \'reduce\')' } 
    }));
    
    try {
      if (!window.ethereum) {
        return false;
      }
      
      log('Attempting specialized fix for reduce error...', 'info');
      
      // Method 1: First try to restore the state by accessing methods in a specific sequence
      // that might rebuild the internal UTXO index
      log('Method 1: Attempting state restoration sequence', 'info');
      
      try {
        // Step 1: First make sure we can get an address to reset internal snap state
        const address = await window.ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: 'npm:@doggyfi-official/kobosu',
            request: {
              method: 'doge_getAddress',
              params: { addressIndex: 0 }
            }
          }
        });
        
        if (address) {
          log(`Got address: ${address.substring(0, 10)}...`, 'info');
          // Store it to avoid repeated requests
          localStorage.setItem('doge_cached_address', address);
        }
        
        // Wait a short time for any internal state updates
        await new Promise(resolve => setTimeout(resolve, 300));
        
        // Step 2: Get the network info to initialize network-specific code
        await window.ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: 'npm:@doggyfi-official/kobosu',
            request: {
              method: 'doge_getNetwork'
            }
          }
        });
        
        // Wait longer for network initialization
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Step 3: Try to get the state directly (this can initialize internal structures)
        try {
          const state = await window.ethereum.request({
            method: 'wallet_invokeSnap',
            params: {
              snapId: 'npm:@doggyfi-official/kobosu',
              request: {
                method: 'doge_getState'
              }
            }
          });
          
          log('Method 1: State access successful', 'info');
          
          // If we get here without an error, it's a good sign
          if (state && typeof state === 'object') {
            log('State object looks valid, continuing fix...', 'info');
          }
        } catch (e) {
          log('Method 1: Snap state not found', 'info');
          // It's okay to fail here, we'll continue with the next step
        }
        
        // Step 4: Try a direct balance fetch (using caching to avoid rate limits)
        try {
          const timestamp = Date.now();
          localStorage.setItem('last_direct_balance_attempt', timestamp.toString());
          
          const balance = await window.ethereum.request({
            method: 'wallet_invokeSnap',
            params: {
              snapId: 'npm:@doggyfi-official/kobosu',
              request: {
                method: 'doge_getBalance',
                params: { 
                  addressIndex: 0,
                  timestamp // Add timestamp to avoid caching issues
                }
              }
            }
          });
          
          if (balance !== undefined && balance !== null) {
            const balanceStr = typeof balance === 'string' ? balance : String(balance);
            log(`Method 1 successful - retrieved balance: ${balanceStr} DOGE`, 'info');
            
            // Store the balance
            localStorage.setItem('doge_cached_balance', balanceStr);
            localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
            
            // Clear error flags
            localStorage.removeItem('doge_balance_fetch_error');
            
            // Inform app about the fixed state
            window.dispatchEvent(new CustomEvent('wallet_data_updated', {
              detail: {
                address: localStorage.getItem('doge_cached_address'),
                balance: balanceStr,
                lastUpdated: Date.now(),
                method: 'direct_fix'
              }
            }));
            
            return true;
          } else {
            log('Direct balance fetch returned empty result', 'warn');
          }
        } catch (error) {
          log(`Direct balance fetch failed:`, 'warn', error);
        }
      } catch (error) {
        log(`Method 1 failed: ${error.message}`, 'warn');
      }
      
      // Method 2: Try creating a tiny transaction (this forces UTXO refresh)
      // This method is more aggressive but can rebuild internal UTXO state
      log('Method 2: Attempting UTXO reset through transaction prep', 'info');
      
      try {
        // This doesn't actually broadcast a transaction, just prepares one
        // which forces the UTXO list to refresh
        await window.ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: 'npm:@doggyfi-official/kobosu',
            request: {
              method: 'doge_prepareTransaction',
              params: { 
                addressIndex: 0,
                toAddress: localStorage.getItem('doge_cached_address') || 'none',
                amountInSatoshi: 1, // Tiny amount, won't actually be sent
                dryRun: true // Just a simulation
              }
            }
          }
        });
        
        // Wait for UTXO refresh
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Now try the balance again
        const balance = await window.ethereum.request({
          method: 'wallet_invokeSnap',
          params: {
            snapId: 'npm:@doggyfi-official/kobosu',
            request: {
              method: 'doge_getBalance',
              params: { 
                addressIndex: 0,
                timestamp: Date.now() // Avoid caching
              }
            }
          }
        });
        
        if (balance !== undefined && balance !== null) {
          const balanceStr = typeof balance === 'string' ? balance : String(balance);
          log(`Method 2 successful - retrieved balance: ${balanceStr} DOGE`, 'info');
          
          // Store the balance
          localStorage.setItem('doge_cached_balance', balanceStr);
          localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
          
          // Clear error flags
          localStorage.removeItem('doge_balance_fetch_error');
          
          // Inform app about the fixed state
          window.dispatchEvent(new CustomEvent('wallet_data_updated', {
            detail: {
              address: localStorage.getItem('doge_cached_address'),
              balance: balanceStr,
              lastUpdated: Date.now(),
              method: 'transaction_prep_fix'
            }
          }));
          
          return true;
        }
      } catch (error) {
        log(`Method 2 failed: ${error.message}`, 'warn');
      }
      
      // Method 3: If all else fails, try full reinstall - this is the most aggressive approach
      log('Advanced methods failed, attempting full snap reinstallation...', 'info');
      const result = await reinstallSnap();
      
      // Even if reinstall fails, try one more direct balance fetch
      if (!result) {
        try {
          log('Last attempt: Direct balance fetch after reinstall', 'info');
          
          // Brief pause before the final attempt
          await new Promise(resolve => setTimeout(resolve, 1200));
          
          const balance = await window.ethereum.request({
            method: 'wallet_invokeSnap',
            params: {
              snapId: 'npm:@doggyfi-official/kobosu',
              request: {
                method: 'doge_getBalance',
                params: { 
                  addressIndex: 0,
                  timestamp: Date.now() // Avoid caching
                }
              }
            }
          });
          
          if (balance !== undefined && balance !== null) {
            const balanceStr = typeof balance === 'string' ? balance : String(balance);
            log(`Final attempt successful - retrieved balance: ${balanceStr} DOGE`, 'info');
            
            // Store the balance
            localStorage.setItem('doge_cached_balance', balanceStr);
            localStorage.setItem('doge_cached_balance_timestamp', Date.now().toString());
            
            // Clear error flags
            localStorage.removeItem('doge_balance_fetch_error');
            
            // Inform app about the fixed state
            window.dispatchEvent(new CustomEvent('wallet_data_updated', {
              detail: {
                address: localStorage.getItem('doge_cached_address'),
                balance: balanceStr,
                lastUpdated: Date.now(),
                method: 'post_reinstall_fix'
              }
            }));
            
            return true;
          }
        } catch (error) {
          log(`Final balance fetch attempt failed:`, 'error', error);
        }
      }
      
      return result;
    } catch (error) {
      log(`Error in reduce error fix: ${error.message}`, 'error');
      return false;
    }
  }
  
  /**
   * Main function to repair the Kobosu snap
   */
  window.fixKobosuSnap = async function() {
    try {
      // Start the diagnostic UI
      log('🛠️ Starting Kobosu snap repair process...', 'info');
      
      // Step 1: Check if MetaMask is available and unlocked
      const metaMaskOk = await checkMetaMaskStatus();
      if (!metaMaskOk) {
        log('Please unlock MetaMask and try again', 'error');
        return false;
      }
      
      // Step 2: Connect to MetaMask
      const connected = await connectToMetaMask();
      if (!connected) {
        log('Failed to connect to MetaMask', 'error');
        return false;
      }
      
      // Step 3: Check current snap status
      const hasSnap = await checkSnapStatus();
      
      // Step 4: Install or update the snap
      log('Installing/updating Kobosu snap...', 'info');
      const installed = await installKobosuSnap();
      if (!installed) {
        log('Failed to install Kobosu snap, trying reinstall...', 'error');
        return await reinstallSnap();
      }
      
      // Step 5: Test snap with address call
      log('Testing snap with address retrieval...', 'info');
      const addressOk = await testSnapWithAddress();
      if (!addressOk) {
        log('Failed to retrieve address, trying reinstall...', 'error');
        return await reinstallSnap();
      }
      
      // Step 6: Test snap with balance call
      log('Testing snap with balance retrieval...', 'info');
      const balanceOk = await testSnapWithBalance();
      if (!balanceOk) {
        log('Failed to retrieve balance, trying direct fix...', 'error');
        return await fixReduceError();
      }
      
      // Step 7: If we got here, snap is working properly
      log('✅ Kobosu snap repair completed successfully!', 'info');
      
      // Clear any error flags
      localStorage.removeItem('doge_balance_fetch_error');
      
      // Mark as fixed and connected
      localStorage.setItem('doge_metamask_connected', 'true');
      localStorage.setItem('doge_connection_state', 'connected');
      localStorage.setItem('doge_using_cached_address', 'false');
      
      // Update UI indicators
      if (window.updateWalletIndicator) {
        window.updateWalletIndicator('connected');
      }
      
      // Notify the app that wallet data is updated
      window.dispatchEvent(new CustomEvent('wallet_data_updated', {
        detail: {
          address: localStorage.getItem('doge_cached_address'),
          balance: localStorage.getItem('doge_cached_balance'),
          lastUpdated: Date.now()
        }
      }));
      
      return true;
    } catch (error) {
      log(`Error in repair process: ${error.message}`, 'error');
      return false;
    }
  }
  
  /**
   * Show a diagnostic UI for more information
   */
  function showDiagnosticUI() {
    try {
      // Create or get the diagnostic container
      let container = document.getElementById('kobosu-diagnostics');
      if (!container) {
        container = document.createElement('div');
        container.id = 'kobosu-diagnostics';
        container.style.position = 'fixed';
        container.style.top = '20px';
        container.style.right = '20px';
        container.style.backgroundColor = '#000';
        container.style.color = '#fff';
        container.style.padding = '20px';
        container.style.borderRadius = '10px';
        container.style.zIndex = '9999';
        container.style.maxWidth = '400px';
        container.style.maxHeight = '80vh';
        container.style.overflow = 'auto';
        container.style.boxShadow = '0 0 10px rgba(0,0,0,0.5)';
        document.body.appendChild(container);
      }
      
      // Clear previous content
      container.innerHTML = '';
      
      // Create title
      const title = document.createElement('h3');
      title.textContent = '🐕 Kobosu Snap Diagnostics';
      title.style.marginTop = '0';
      title.style.borderBottom = '1px solid #333';
      title.style.paddingBottom = '10px';
      container.appendChild(title);
      
      // Add close button
      const closeBtn = document.createElement('button');
      closeBtn.textContent = 'Close';
      closeBtn.style.position = 'absolute';
      closeBtn.style.top = '10px';
      closeBtn.style.right = '10px';
      closeBtn.style.backgroundColor = '#333';
      closeBtn.style.color = '#fff';
      closeBtn.style.border = 'none';
      closeBtn.style.borderRadius = '5px';
      closeBtn.style.padding = '5px 10px';
      closeBtn.style.cursor = 'pointer';
      closeBtn.onclick = () => {
        document.body.removeChild(container);
      };
      container.appendChild(closeBtn);
      
      // Function to add a diagnostic row
      function addRow(label, value, status = null) {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';
        row.style.marginBottom = '10px';
        row.style.padding = '5px';
        row.style.borderBottom = '1px solid #333';
        
        const labelEl = document.createElement('div');
        labelEl.textContent = label;
        labelEl.style.fontWeight = 'bold';
        
        const valueEl = document.createElement('div');
        valueEl.textContent = value;
        
        if (status === 'ok') {
          valueEl.style.color = '#4caf50';
        } else if (status === 'error') {
          valueEl.style.color = '#f44336';
        } else if (status === 'warning') {
          valueEl.style.color = '#ff9800';
        }
        
        row.appendChild(labelEl);
        row.appendChild(valueEl);
        
        container.appendChild(row);
      }
      
      // Add current diagnostic information
      addRow('MetaMask Available', window.ethereum ? 'Yes' : 'No', window.ethereum ? 'ok' : 'error');
      addRow('Cached Address', localStorage.getItem('doge_cached_address') || 'None', localStorage.getItem('doge_cached_address') ? 'ok' : 'warning');
      addRow('Cached Balance', localStorage.getItem('doge_cached_balance') || '0', localStorage.getItem('doge_cached_balance') && localStorage.getItem('doge_cached_balance') !== '0' ? 'ok' : 'warning');
      addRow('Connection State', localStorage.getItem('doge_connection_state') || 'disconnected');
      addRow('Balance Fetch Error', localStorage.getItem('doge_balance_fetch_error') === 'true' ? 'Yes' : 'No', localStorage.getItem('doge_balance_fetch_error') === 'true' ? 'error' : 'ok');
      
      // Add actions section
      const actionsTitle = document.createElement('h4');
      actionsTitle.textContent = 'Actions';
      actionsTitle.style.marginTop = '20px';
      actionsTitle.style.borderBottom = '1px solid #333';
      actionsTitle.style.paddingBottom = '5px';
      container.appendChild(actionsTitle);
      
      // Fix button
      const fixBtn = document.createElement('button');
      fixBtn.textContent = 'Repair Kobosu Snap';
      fixBtn.style.backgroundColor = '#1565c0';
      fixBtn.style.color = '#fff';
      fixBtn.style.border = 'none';
      fixBtn.style.borderRadius = '5px';
      fixBtn.style.padding = '10px';
      fixBtn.style.margin = '10px 0';
      fixBtn.style.width = '100%';
      fixBtn.style.cursor = 'pointer';
      fixBtn.onclick = async () => {
        fixBtn.textContent = 'Repairing...';
        fixBtn.disabled = true;
        
        const success = await window.fixKobosuSnap();
        
        if (success) {
          fixBtn.textContent = 'Repair Successful!';
          fixBtn.style.backgroundColor = '#4caf50';
          // Refresh the diagnostic UI after a short delay
          setTimeout(() => showDiagnosticUI(), 1500);
        } else {
          fixBtn.textContent = 'Repair Failed';
          fixBtn.style.backgroundColor = '#f44336';
          fixBtn.disabled = false;
        }
      };
      container.appendChild(fixBtn);
      
      // Clear cache button
      const clearBtn = document.createElement('button');
      clearBtn.textContent = 'Clear Cached Data';
      clearBtn.style.backgroundColor = '#ff9800';
      clearBtn.style.color = '#fff';
      clearBtn.style.border = 'none';
      clearBtn.style.borderRadius = '5px';
      clearBtn.style.padding = '10px';
      clearBtn.style.margin = '10px 0';
      clearBtn.style.width = '100%';
      clearBtn.style.cursor = 'pointer';
      clearBtn.onclick = () => {
        localStorage.removeItem('doge_cached_address');
        localStorage.removeItem('doge_cached_balance');
        localStorage.removeItem('doge_cached_balance_timestamp');
        localStorage.removeItem('doge_cached_transactions');
        localStorage.removeItem('doge_cached_transactions_timestamp');
        localStorage.removeItem('doge_balance_fetch_error');
        
        // Refresh the diagnostic UI
        showDiagnosticUI();
      };
      container.appendChild(clearBtn);
      
      // Force reinstall
      const reinstallBtn = document.createElement('button');
      reinstallBtn.textContent = 'Force Reinstall Snap';
      reinstallBtn.style.backgroundColor = '#d32f2f';
      reinstallBtn.style.color = '#fff';
      reinstallBtn.style.border = 'none';
      reinstallBtn.style.borderRadius = '5px';
      reinstallBtn.style.padding = '10px';
      reinstallBtn.style.margin = '10px 0';
      reinstallBtn.style.width = '100%';
      reinstallBtn.style.cursor = 'pointer';
      reinstallBtn.onclick = async () => {
        reinstallBtn.textContent = 'Reinstalling...';
        reinstallBtn.disabled = true;
        
        const success = await reinstallSnap();
        
        if (success) {
          reinstallBtn.textContent = 'Reinstall Successful!';
          reinstallBtn.style.backgroundColor = '#4caf50';
          // Refresh the diagnostic UI after a short delay
          setTimeout(() => showDiagnosticUI(), 1500);
        } else {
          reinstallBtn.textContent = 'Reinstall Failed';
          reinstallBtn.style.backgroundColor = '#f44336';
          reinstallBtn.disabled = false;
        }
      };
      container.appendChild(reinstallBtn);
    } catch (error) {
      console.error('Error showing diagnostic UI:', error);
    }
  }
  
  // Export the diagnostic function to the window object
  window.showKobosuDiagnostics = showDiagnosticUI;
  
  // Log that the script is ready
  log('Kobosu snap fix utility ready', 'info');
})();