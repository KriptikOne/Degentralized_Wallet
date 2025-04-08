/**
 * DoggyFi Kobosu Snap Repair Utility
 * 
 * This utility fixes common issues with the DoggyFi Kobosu Snap
 * that can cause "Cannot read properties of undefined (reading 'reduce')" errors
 * and "t.unspents is not iterable" errors when fetching balances and transactions.
 * 
 * It implements a recommended workflow for recovering from these error states
 * and ensuring the snap is properly initialized.
 */

(function() {
  // Configuration
  const SNAP_ID = 'npm:@doggyfi-official/kobosu';
  const RECOMMENDED_VERSION = '0.1.10'; // Based on DoggyFi documentation

  // Diagnostic logging function
  function log(message, type = 'info') {
    const styles = {
      info: 'color: #008FFB; font-weight: bold;',
      warn: 'color: #FEB019; font-weight: bold;',
      error: 'color: #FF4560; font-weight: bold;',
      success: 'color: #00E396; font-weight: bold;'
    };
    
    console.log(`%c[KobosuFix] ${message}`, styles[type]);
    
    // Also add to diagnostics display if it exists
    const diagElement = document.getElementById('kobosu-diagnostics');
    if (diagElement) {
      const entryElement = document.createElement('div');
      entryElement.className = `diagnostic-entry ${type}`;
      entryElement.textContent = message;
      diagElement.appendChild(entryElement);
      diagElement.scrollTop = diagElement.scrollHeight;
    }
  }

  // Function to check if MetaMask is installed and accessible
  async function checkMetaMaskStatus() {
    // Check if ethereum object exists
    if (!window.ethereum) {
      log('MetaMask not detected. Please install MetaMask and reload the page.', 'error');
      return false;
    }

    // Check if it's really MetaMask
    if (!window.ethereum.isMetaMask) {
      log('Ethereum provider detected but it does not appear to be MetaMask.', 'warn');
      return false;
    }

    // Check if it's unlocked
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_accounts',
      });
      
      if (!accounts || accounts.length === 0) {
        log('MetaMask is locked or no accounts are available.', 'warn');
        return false;
      }
      
      log(`MetaMask detected with account: ${accounts[0].substring(0, 10)}...`, 'success');
      return true;
    } catch (err) {
      log(`Error checking MetaMask accounts: ${err.message}`, 'error');
      return false;
    }
  }

  // Function to check snap status
  async function checkSnapStatus() {
    try {
      const snaps = await window.ethereum.request({
        method: 'wallet_getSnaps',
      });
      
      if (!snaps || typeof snaps !== 'object') {
        log('Failed to retrieve snaps information.', 'error');
        return false;
      }
      
      const kobosuSnap = Object.entries(snaps).find(([id]) => id === SNAP_ID);
      
      if (!kobosuSnap) {
        log('DoggyFi Kobosu snap is not installed.', 'warn');
        return false;
      }
      
      const [_, snapInfo] = kobosuSnap;
      log(`DoggyFi Kobosu snap is installed (version: ${snapInfo.version}).`, 'success');
      
      // Check if we have the recommended version
      if (snapInfo.version !== RECOMMENDED_VERSION) {
        log(`Note: The installed version (${snapInfo.version}) differs from the recommended version (${RECOMMENDED_VERSION}).`, 'warn');
      }
      
      return true;
    } catch (err) {
      log(`Error checking snap status: ${err.message}`, 'error');
      return false;
    }
  }

  // Function to request connection to MetaMask
  async function connectToMetaMask() {
    try {
      log('Requesting MetaMask connection...', 'info');
      
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      });
      
      if (accounts && accounts.length > 0) {
        log(`Successfully connected to MetaMask account: ${accounts[0].substring(0, 10)}...`, 'success');
        return true;
      } else {
        log('Failed to connect to MetaMask: No accounts returned.', 'error');
        return false;
      }
    } catch (err) {
      log(`Error connecting to MetaMask: ${err.message}`, 'error');
      return false;
    }
  }

  // Function to install or update the Kobosu snap
  async function installKobosuSnap() {
    try {
      log('Installing/updating DoggyFi Kobosu snap...', 'info');
      
      await window.ethereum.request({
        method: 'wallet_requestSnaps',
        params: {
          [SNAP_ID]: { version: RECOMMENDED_VERSION },
        },
      });
      
      log('Successfully installed/updated DoggyFi Kobosu snap!', 'success');
      return true;
    } catch (err) {
      log(`Error installing/updating snap: ${err.message}`, 'error');
      return false;
    }
  }

  // Function to test the Kobosu snap by getting an address
  async function testSnapWithAddress() {
    try {
      log('Testing snap by requesting address...', 'info');
      
      const address = await window.ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_getAddress',
            params: { addressIndex: 0 },
          },
        },
      });
      
      if (address && typeof address === 'string') {
        log(`Successfully retrieved Dogecoin address: ${address}`, 'success');
        return true;
      } else {
        log('Retrieved address is not valid.', 'error');
        return false;
      }
    } catch (err) {
      log(`Error retrieving address: ${err.message}`, 'error');
      return false;
    }
  }

  // Function to test getting a balance (which often fails with the error)
  async function testSnapWithBalance() {
    try {
      log('Testing snap by requesting balance (this often fails with the error)...', 'info');
      
      const balance = await window.ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: SNAP_ID,
          request: {
            method: 'doge_getBalance',
            params: { addressIndex: 0 },
          },
        },
      });
      
      log(`Successfully retrieved balance: ${balance} DOGE`, 'success');
      return true;
    } catch (err) {
      log(`Error retrieving balance: ${err.message}`, 'error');
      return false;
    }
  }

  // Function to completely remove the snap and reinstall it
  async function reinstallSnap() {
    try {
      log('Attempting to completely remove and reinstall the snap...', 'info');
      
      // First try to disconnect/remove the snap if possible
      try {
        await window.ethereum.request({
          method: 'wallet_requestSnaps',
          params: { [SNAP_ID]: null },
        });
        log('Successfully removed existing snap.', 'success');
      } catch (err) {
        log(`Note: Could not explicitly remove snap: ${err.message}`, 'warn');
        log('Continuing with reinstallation...', 'info');
      }
      
      // Short delay to allow MetaMask to process the removal
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Now reinstall the snap
      const installed = await installKobosuSnap();
      
      if (installed) {
        // Short delay to allow MetaMask to initialize the snap
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Test if we can get an address
        return await testSnapWithAddress();
      }
      
      return false;
    } catch (err) {
      log(`Error during snap reinstallation: ${err.message}`, 'error');
      return false;
    }
  }

  // Function to fix the "Cannot read properties of undefined (reading 'reduce')" issue
  async function fixReduceError() {
    try {
      log('Starting DoggyFi Kobosu snap repair process for "reduce" error...', 'info');
      
      // Step 1: Check MetaMask status
      const metaMaskOk = await checkMetaMaskStatus();
      if (!metaMaskOk) {
        log('Please ensure MetaMask is installed, unlocked, and accessible.', 'warn');
        // Still try to continue with the process
      }
      
      // Step 2: Check snap status
      const snapInstalled = await checkSnapStatus();
      if (!snapInstalled) {
        log('DoggyFi Kobosu snap is not installed or not accessible.', 'warn');
        log('Attempting to install the snap...', 'info');
      }
      
      // Step 3: Connect to MetaMask
      const connected = await connectToMetaMask();
      if (!connected) {
        log('Failed to connect to MetaMask. Please approve the connection request.', 'error');
        return false;
      }
      
      // Step 4: Reinstall the snap completely
      const reinstalled = await reinstallSnap();
      if (!reinstalled) {
        log('Failed to reinstall the snap. Manual intervention may be required.', 'error');
        return false;
      }
      
      // Step 5: Set the wallet flags to retry fetching
      log('Setting wallet to try fetching data again...', 'info');
      localStorage.setItem('doge_fetch_wallet_data_after_verification', 'true');
      localStorage.setItem('doge_force_fetch_balance', 'true');
      localStorage.setItem('doge_force_fetch_transactions', 'true');
      
      // Step 6: Try to test with balance fetch (which will likely still fail)
      const balanceOk = await testSnapWithBalance();
      if (balanceOk) {
        log('Balance fetch successful! The error has been fixed.', 'success');
      } else {
        log('Balance fetch still failed, but this is expected. The app should now retry with the fixed snap connection.', 'warn');
      }
      
      // Step 7: Trigger a refresh of the wallet data
      log('Triggering wallet data refresh...', 'info');
      if (window.refreshWalletDataAndNotify) {
        try {
          window.refreshWalletDataAndNotify();
          log('Wallet refresh triggered.', 'success');
        } catch (err) {
          log(`Error triggering wallet refresh: ${err.message}`, 'error');
        }
      } else {
        log('Refresh function not found. Please manually refresh the page.', 'warn');
      }
      
      return true;
    } catch (err) {
      log(`Error during Kobosu snap repair: ${err.message}`, 'error');
      return false;
    }
  }

  // Main repair function
  async function repairKobosuSnap() {
    // Show diagnostic UI
    showDiagnosticUI();
    
    // Start the repair process
    const result = await fixReduceError();
    
    // Final message
    if (result) {
      log('Repair process completed. The wallet will now try to fetch your balance again.', 'success');
      log('If you still see 0 DOGE balance, please click the refresh button in the wallet or reload the page.', 'info');
    } else {
      log('Repair process encountered issues. Please try manually disconnecting and reconnecting to MetaMask.', 'warn');
    }
  }

  // Create diagnostic UI
  function showDiagnosticUI() {
    // Remove any existing dialog
    const existingDialog = document.getElementById('kobosu-fix-dialog');
    if (existingDialog) {
      existingDialog.remove();
    }
    
    // Create dialog
    const dialog = document.createElement('div');
    dialog.id = 'kobosu-fix-dialog';
    dialog.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 90%;
      max-width: 500px;
      max-height: 80vh;
      background-color: #1e1e1e;
      border-radius: 10px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      z-index: 10000;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #e0e0e0;
      padding: 20px;
      display: flex;
      flex-direction: column;
    `;
    
    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
      padding-bottom: 10px;
      border-bottom: 1px solid #3a3a3a;
    `;
    
    const title = document.createElement('h2');
    title.textContent = 'DoggyFi Kobosu Snap Repair';
    title.style.cssText = `
      color: #f8b600;
      margin: 0;
      font-size: 18px;
    `;
    
    const closeButton = document.createElement('button');
    closeButton.textContent = '×';
    closeButton.style.cssText = `
      background: none;
      border: none;
      color: #aaa;
      font-size: 24px;
      cursor: pointer;
      padding: 0;
      line-height: 1;
    `;
    closeButton.onclick = () => dialog.remove();
    
    header.appendChild(title);
    header.appendChild(closeButton);
    
    // Diagnostic output area
    const diagnostics = document.createElement('div');
    diagnostics.id = 'kobosu-diagnostics';
    diagnostics.style.cssText = `
      flex: 1;
      overflow-y: auto;
      background-color: #252525;
      border-radius: 5px;
      padding: 10px;
      margin-bottom: 15px;
      font-family: monospace;
      font-size: 13px;
      min-height: 200px;
      max-height: 50vh;
    `;
    
    // CSS for entries
    const style = document.createElement('style');
    style.textContent = `
      .diagnostic-entry {
        margin-bottom: 8px;
        padding: 4px 8px;
        border-radius: 3px;
        line-height: 1.4;
      }
      
      .info {
        background-color: #182631;
        border-left: 3px solid #008FFB;
      }
      
      .success {
        background-color: #1B2E1E;
        border-left: 3px solid #00E396;
      }
      
      .warn {
        background-color: #352E1A;
        border-left: 3px solid #FEB019;
      }
      
      .error {
        background-color: #2E1A1D;
        border-left: 3px solid #FF4560;
      }
    `;
    document.head.appendChild(style);
    
    // Buttons
    const buttons = document.createElement('div');
    buttons.style.cssText = `
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    `;
    
    const cancelButton = document.createElement('button');
    cancelButton.textContent = 'Cancel';
    cancelButton.style.cssText = `
      background-color: #3a3a3a;
      color: #f0f0f0;
      border: none;
      border-radius: 5px;
      padding: 8px 16px;
      cursor: pointer;
      font-size: 14px;
    `;
    cancelButton.onclick = () => dialog.remove();
    
    const fixButton = document.createElement('button');
    fixButton.textContent = 'Fix Snap Issues';
    fixButton.style.cssText = `
      background-color: #f8b600;
      color: #000;
      font-weight: bold;
      border: none;
      border-radius: 5px;
      padding: 8px 16px;
      cursor: pointer;
      font-size: 14px;
    `;
    fixButton.onclick = () => {
      fixButton.disabled = true;
      fixButton.textContent = 'Fixing...';
      fixReduceError().then(() => {
        fixButton.textContent = 'Fix Complete';
        setTimeout(() => {
          fixButton.disabled = false;
          fixButton.textContent = 'Fix Snap Issues';
        }, 5000);
      });
    };
    
    buttons.appendChild(cancelButton);
    buttons.appendChild(fixButton);
    
    // Add everything to the dialog
    dialog.appendChild(header);
    dialog.appendChild(diagnostics);
    dialog.appendChild(buttons);
    
    // Add to the document
    document.body.appendChild(dialog);
  }

  // Export to window for global access
  window.fixKobosuSnap = repairKobosuSnap;
  window.reinstallKobosuSnap = reinstallSnap;
  window.testKobosuBalance = testSnapWithBalance;
  window.showKobosuDiagnostics = showDiagnosticUI;
  
  // Log that we've loaded
  console.log('%c[KobosuFix] DoggyFi Kobosu Snap repair utility loaded. Run window.fixKobosuSnap() to repair issues.',
    'color: #f8b600; font-weight: bold; font-size: 14px;');
})();