/**
 * MetaMask Throttling Fix
 * 
 * This script addresses common MetaMask throttling issues by:
 * 1. Limiting the frequency of balance and transaction refresh requests
 * 2. Adding proper caching and fallback mechanisms
 * 3. Intercepting excessive API calls to MetaMask
 * 4. Providing a proper fallback for when the Kobosu snap is unresponsive
 */

(function() {
  console.log("🛡️ MetaMask Throttling Fix Loading...");
  
  // Configuration constants - tune these as needed
  const CONFIG = {
    // Minimum time between balance checks (milliseconds)
    BALANCE_CHECK_INTERVAL: 10000,
    
    // Minimum time between transaction checks
    TRANSACTION_CHECK_INTERVAL: 15000,
    
    // Number of balance fetch retries before using fallback
    MAX_BALANCE_RETRIES: 2,
    
    // Maximum number of concurrent connection verification attempts
    MAX_CONNECTION_VERIFICATIONS: 1,
    
    // Default timeout for cached data (milliseconds)
    CACHE_TIMEOUT: 60000,
  };
  
  // Variables to track request state
  let balanceLastCheckedAt = 0;
  let transactionsLastCheckedAt = 0;
  let activeBalanceRequests = 0;
  let activeConnectionVerifications = 0;
  let cachedBalance = null;
  
  // Wait for DOM content to load before installing fixes
  window.addEventListener('DOMContentLoaded', installThrottlingFixes);
  
  // If DOM already loaded, install fixes immediately
  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(installThrottlingFixes, 1000);
  }
  
  // Main function to install throttling fixes
  function installThrottlingFixes() {
    console.log("🛡️ Installing MetaMask throttling fixes...");
    
    // Function to limit connection verification attempts
    function limitConnectionVerifications() {
      // Check for snap service
      if (window.snapService) {
        console.log("🛡️ Patching snap connection functions");
        
        // Save original methods
        const originalVerifyConnection = window.snapService.verifyConnection;
        const originalGetBalance = window.snapService.getBalance;
        const originalGetTransactions = window.snapService.getTransactions;
        
        // Patch verifyConnection
        window.snapService.verifyConnection = function(...args) {
          // If too many active verifications, return cached result
          if (activeConnectionVerifications >= CONFIG.MAX_CONNECTION_VERIFICATIONS) {
            console.log("🛡️ Too many active connection verifications, using cached result");
            return Promise.resolve(localStorage.getItem('doge_metamask_connected') === 'true');
          }
          
          // Increment active verifications
          activeConnectionVerifications++;
          
          // Call original with tracking
          return originalVerifyConnection.apply(this, args)
            .then(result => {
              activeConnectionVerifications--;
              return result;
            })
            .catch(err => {
              activeConnectionVerifications--;
              // On error, return cached connection state
              return localStorage.getItem('doge_metamask_connected') === 'true';
            });
        };
        
        // Patch getBalance with throttling and caching
        window.snapService.getBalance = function(...args) {
          // If balance was checked recently, return cached value
          const now = Date.now();
          if (now - balanceLastCheckedAt < CONFIG.BALANCE_CHECK_INTERVAL) {
            console.log(`🛡️ Balance checked too recently, using cached value (${Math.round((now - balanceLastCheckedAt)/1000)}s ago)`);
            return Promise.resolve(cachedBalance || "0.00");
          }
          
          // If too many active requests, return cached value
          if (activeBalanceRequests >= CONFIG.MAX_BALANCE_RETRIES) {
            console.log("🛡️ Too many active balance requests, using cached value");
            return Promise.resolve(cachedBalance || "0.00");
          }
          
          // Update timestamp and increment active requests
          balanceLastCheckedAt = now;
          activeBalanceRequests++;
          
          // Call original with tracking
          return originalGetBalance.apply(this, args)
            .then(balance => {
              activeBalanceRequests--;
              
              // Cache successful balance
              if (balance && balance !== "0.00") {
                cachedBalance = balance;
                localStorage.setItem('doge_cached_balance', balance);
                localStorage.setItem('doge_balance_last_updated', now.toString());
              }
              
              return balance;
            })
            .catch(err => {
              activeBalanceRequests--;
              console.warn("🛡️ Balance fetch failed, using cached value:", err);
              
              // Use cached value from localStorage if available
              const cachedBalanceValue = localStorage.getItem('doge_cached_balance') || "0.00";
              return cachedBalanceValue;
            });
        };
        
        // Patch getTransactions with throttling
        window.snapService.getTransactions = function(...args) {
          // If transactions were checked recently, return cached value
          const now = Date.now();
          if (now - transactionsLastCheckedAt < CONFIG.TRANSACTION_CHECK_INTERVAL) {
            console.log(`🛡️ Transactions checked too recently (${Math.round((now - transactionsLastCheckedAt)/1000)}s ago)`);
            
            // Get cached transactions
            try {
              const cachedTransactions = JSON.parse(localStorage.getItem('doge_cached_transactions') || '[]');
              return Promise.resolve(cachedTransactions);
            } catch (e) {
              return Promise.resolve([]);
            }
          }
          
          // Update timestamp
          transactionsLastCheckedAt = now;
          
          // Call original
          return originalGetTransactions.apply(this, args)
            .then(transactions => {
              // Cache successful transactions
              if (transactions && transactions.length > 0) {
                localStorage.setItem('doge_cached_transactions', JSON.stringify(transactions));
                localStorage.setItem('doge_transactions_last_updated', now.toString());
              }
              
              return transactions;
            })
            .catch(err => {
              console.warn("🛡️ Transactions fetch failed, using cached transactions:", err);
              
              // Use cached transactions from localStorage if available
              try {
                const cachedTransactions = JSON.parse(localStorage.getItem('doge_cached_transactions') || '[]');
                return cachedTransactions;
              } catch (e) {
                return [];
              }
            });
        };
        
        console.log("✅ Successfully patched snap methods with throttling protections");
      } else {
        console.log("⚠️ Snap service not yet available for patching");
        
        // Retry after a short delay
        setTimeout(installThrottlingFixes, 1000);
      }
    }
    
    // Function to reduce excessive console logging
    function reduceConsoleNoise() {
      // Create a proxy for console.log
      const originalLog = console.log;
      const logsToFilter = [
        "Requesting balance",
        "Request getBalance",
        "throttled",
        "reconnection cooldown",
        "Verification attempt",
        "Methods found:",
        "Snap state not found"
      ];
      
      // Replace console.log with filtered version
      console.log = function(...args) {
        // Check if this is a log we want to filter
        const firstArg = String(args[0] || '');
        const shouldFilter = logsToFilter.some(filter => firstArg.includes(filter));
        
        // If it's not a filtered log or if it's an error, log it
        if (!shouldFilter) {
          originalLog.apply(console, args);
        }
      };
      
      console.log("✅ Reduced console noise by filtering redundant logs");
    }
    
    // Apply fixes
    limitConnectionVerifications();
    reduceConsoleNoise();
    
    // Initialize cached balance from localStorage if available
    const storedBalance = localStorage.getItem('doge_cached_balance');
    if (storedBalance) {
      cachedBalance = storedBalance;
    }
    
    // Add UI indication of the fix being active
    function addThrottlingFixIndicator() {
      // Create indicator element
      const indicator = document.createElement('div');
      indicator.style.position = 'fixed';
      indicator.style.bottom = '60px';
      indicator.style.right = '20px';
      indicator.style.backgroundColor = '#22c55e';
      indicator.style.color = 'white';
      indicator.style.padding = '5px 10px';
      indicator.style.borderRadius = '4px';
      indicator.style.fontSize = '12px';
      indicator.style.zIndex = '9999';
      indicator.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
      indicator.textContent = '🛡️ Anti-Throttling Active';
      
      // Add to document
      document.body.appendChild(indicator);
      
      // Auto hide after 10 seconds
      setTimeout(() => {
        indicator.style.opacity = '0';
        indicator.style.transition = 'opacity 0.5s ease';
        setTimeout(() => {
          if (document.body.contains(indicator)) {
            document.body.removeChild(indicator);
          }
        }, 500);
      }, 10000);
    }
    
    // Add indicator
    setTimeout(addThrottlingFixIndicator, 2000);
    
    console.log("🛡️ MetaMask throttling fixes installed successfully!");
  }
  
  // Add global manual fix function
  window.applyThrottlingFix = installThrottlingFixes;
  
  // Add global manual reset function
  window.resetThrottling = function() {
    console.log("🔄 Resetting throttling limits and cached data...");
    balanceLastCheckedAt = 0;
    transactionsLastCheckedAt = 0;
    activeBalanceRequests = 0;
    activeConnectionVerifications = 0;
    cachedBalance = null;
    localStorage.removeItem('doge_cached_balance');
    localStorage.removeItem('doge_balance_last_updated');
    localStorage.removeItem('doge_cached_transactions');
    localStorage.removeItem('doge_transactions_last_updated');
    console.log("✅ Throttling limits reset successfully!");
  };
})();