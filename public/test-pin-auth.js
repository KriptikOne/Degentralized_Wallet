/**
 * PIN Authentication Test Script
 * 
 * This script tests that the PIN-only authentication fixes work correctly.
 * Add this to any HTML page via a script tag:
 * <script src="/test-pin-auth.js"></script>
 */

(function() {
  // Create test UI
  function createTestUI() {
    // Create container
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.top = '20px';
    container.style.right = '20px';
    container.style.width = '400px';
    container.style.backgroundColor = '#f4f4f4';
    container.style.border = '1px solid #ddd';
    container.style.borderRadius = '8px';
    container.style.padding = '15px';
    container.style.zIndex = '9999';
    container.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
    container.style.maxHeight = '80vh';
    container.style.overflowY = 'auto';

    // Create header
    const header = document.createElement('h3');
    header.textContent = 'PIN Authentication Test';
    header.style.margin = '0 0 15px 0';
    header.style.borderBottom = '1px solid #ddd';
    header.style.paddingBottom = '10px';
    header.style.color = '#f4900c';
    container.appendChild(header);

    // Create test button
    const testButton = document.createElement('button');
    testButton.textContent = 'Run PIN-Only Test';
    testButton.style.backgroundColor = '#f4900c';
    testButton.style.color = 'white';
    testButton.style.border = 'none';
    testButton.style.padding = '8px 16px';
    testButton.style.borderRadius = '4px';
    testButton.style.marginRight = '10px';
    testButton.style.cursor = 'pointer';
    testButton.addEventListener('click', runPINOnlyTest);
    container.appendChild(testButton);

    // Create reset button
    const resetButton = document.createElement('button');
    resetButton.textContent = 'Reset Auth State';
    resetButton.style.backgroundColor = '#666';
    resetButton.style.color = 'white';
    resetButton.style.border = 'none';
    resetButton.style.padding = '8px 16px';
    resetButton.style.borderRadius = '4px';
    resetButton.style.cursor = 'pointer';
    resetButton.addEventListener('click', resetAuthState);
    container.appendChild(resetButton);

    // Create output area
    const output = document.createElement('div');
    output.id = 'pin-auth-test-output';
    output.style.marginTop = '15px';
    output.style.padding = '10px';
    output.style.backgroundColor = '#fff';
    output.style.border = '1px solid #ddd';
    output.style.borderRadius = '4px';
    output.style.minHeight = '100px';
    output.textContent = 'Click "Run PIN-Only Test" to start...';
    container.appendChild(output);

    // Add close button
    const closeButton = document.createElement('button');
    closeButton.textContent = 'X';
    closeButton.style.position = 'absolute';
    closeButton.style.top = '10px';
    closeButton.style.right = '10px';
    closeButton.style.backgroundColor = 'transparent';
    closeButton.style.border = 'none';
    closeButton.style.cursor = 'pointer';
    closeButton.style.fontSize = '16px';
    closeButton.style.color = '#666';
    closeButton.addEventListener('click', () => {
      document.body.removeChild(container);
    });
    container.appendChild(closeButton);

    // Add to page
    document.body.appendChild(container);
    return output;
  }

  // Test PIN-only authentication
  async function runPINOnlyTest() {
    // Get or create output element
    let output = document.getElementById('pin-auth-test-output');
    if (!output) {
      output = createTestUI();
    }
    
    output.innerHTML = "Starting PIN-only authentication test...";
    
    try {
      // First, reset the authentication state to start fresh
      await resetAuthState();
      appendToOutput(output, "Authentication state reset completed.");
      
      // 1. Set up PIN-only security settings
      appendToOutput(output, "Creating user with PIN-only protection...");
      const testPIN = "1234";
      
      // Create security settings with only PIN protection enabled
      const securitySettings = {
        passwordProtection: false,
        pinProtection: true,
        pin: testPIN,
        requireOnStartup: true,
        requireForTransactions: true,
        inactivityTimeout: 30,
        passwordEnabled: false,
        pinEnabled: true,
        twoFactorEnabled: false
      };
      
      // Save settings to localStorage
      localStorage.setItem('doge_security_settings', JSON.stringify(securitySettings));
      
      // Set test mode with PIN authentication type
      localStorage.setItem('doge_test_mode', 'true');
      localStorage.setItem('doge_test_auth_type', 'pin');
      localStorage.setItem('doge_force_pin_tab', 'true');
      localStorage.setItem('doge_test_pin_value', testPIN);
      
      // Force the app to require authentication
      localStorage.setItem('doge_requires_auth', 'true');
      
      appendToOutput(output, "PIN-only user created with PIN: " + testPIN);
      
      // 2. Simulate PIN verification
      appendToOutput(output, "Simulating PIN verification...");
      
      // Store the PIN entered (simulates the user entering the PIN)
      localStorage.setItem('doge_last_pin_entry', testPIN);
      localStorage.setItem('doge_pin_manually_entered', 'true');
      
      // Verify the PIN (simulates the authentication component verifying the PIN)
      localStorage.setItem('doge_pin_verified', 'true');
      
      // Since we're in PIN-only mode, the password should be automatically verified
      // (This is what our fix should do, we'll check if it worked)
      
      // 3. Wait for the fix to automatically verify the password
      appendToOutput(output, "Waiting for the fix to apply automatic password verification...");
      await wait(500); // Wait 500ms for the fix to run
      
      // 4. Check the results
      const passwordVerified = localStorage.getItem('doge_password_verified') === 'true';
      const pinVerified = localStorage.getItem('doge_pin_verified') === 'true';
      const securityUnlocked = localStorage.getItem('doge_security_unlocked') === 'true';
      const loggedIn = localStorage.getItem('doge_logged_in') === 'true';
      const isDemoMode = localStorage.getItem('doge_demo_mode') === 'true';
      const walletConnection = localStorage.getItem('doge_wallet_connection');
      
      const allPassed = 
        passwordVerified && 
        pinVerified && 
        securityUnlocked && 
        loggedIn && 
        !isDemoMode && 
        walletConnection === 'standard';
      
      // Display the test results
      if (allPassed) {
        appendToOutput(output, "<span style='color:green;font-weight:bold;'>✅ PIN-ONLY TEST PASSED!</span>");
      } else {
        appendToOutput(output, "<span style='color:red;font-weight:bold;'>❌ PIN-ONLY TEST FAILED!</span>");
      }
      
      appendToOutput(output, "Test Results:");
      appendToOutput(output, `- Password automatically verified: ${passwordVerified ? '✅' : '❌'}`);
      appendToOutput(output, `- PIN verified: ${pinVerified ? '✅' : '❌'}`);
      appendToOutput(output, `- Security unlocked: ${securityUnlocked ? '✅' : '❌'}`);
      appendToOutput(output, `- Logged in: ${loggedIn ? '✅' : '❌'}`);
      appendToOutput(output, `- NOT in demo mode: ${!isDemoMode ? '✅' : '❌'}`);
      appendToOutput(output, `- Wallet connection: ${walletConnection} (should be 'standard')`);
      
    } catch (error) {
      appendToOutput(output, `<span style='color:red;'>Error: ${error.message}</span>`);
      console.error(error);
    }
  }

  // Reset authentication state
  async function resetAuthState() {
    // Get or create output element
    let output = document.getElementById('pin-auth-test-output');
    if (!output) {
      output = createTestUI();
    }
    
    output.innerHTML = "Resetting authentication state...";
    
    // Clear all authentication-related localStorage items
    const authItems = [
      // Authentication flags
      'doge_logged_in',
      'doge_password_verified',
      'doge_pin_verified',
      'doge_security_unlocked',
      'doge_requires_auth',
      
      // Manual entry flags
      'doge_password_manually_entered',
      'doge_pin_manually_entered',
      
      // Two-factor flags
      'doge_2fa_first_factor_complete',
      'doge_auth_in_progress',
      
      // Tab control flags
      'doge_force_pin_tab',
      'doge_force_password_tab',
      'doge_active_auth_tab',
      
      // Test mode flags
      'doge_test_auth_type',
      'doge_test_mode',
      'doge_test_password_value',
      'doge_test_pin_value',
      
      // Combo tab flags
      'doge_force_tab_combo',
      'doge_show_tab_combo',
      'doge_prevent_tab_switching',
      'doge_fresh_2fa_session',
      
      // Auth completion flags
      'doge_auth_completion_pending',
      'doge_screen_mount_count',
      
      // Demo mode and connection flags
      'doge_demo_mode',
      'doge_wallet_connection',
      'doge_test_in_progress',
      
      // Security settings
      'doge_security_settings',
      'doge_auth_reason',
      'doge_last_password_entry',
      'doge_last_pin_entry'
    ];
    
    // Remove each item
    for (const item of authItems) {
      localStorage.removeItem(item);
    }
    
    appendToOutput(output, "Authentication state reset complete.");
    
    // Wait a moment to ensure changes take effect
    await wait(100);
    return true;
  }

  // Helper function to append text to the output container
  function appendToOutput(outputEl, text) {
    outputEl.innerHTML += "<div>" + text + "</div>";
  }

  // Helper function to wait a specified number of milliseconds
  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Create the UI when the script loads
  window.addEventListener('load', function() {
    createTestUI();
    console.log("PIN Authentication Test loaded and ready!");
  });

  // Export functions to window for testing from console
  window.testPINAuth = runPINOnlyTest;
  window.resetPINAuthState = resetAuthState;
})();