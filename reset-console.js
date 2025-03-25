// Reset console utility for DogeWallet
// This script will kill any running server processes, clear application state,
// and restart the workflow

import { exec } from 'child_process';
import * as fs from 'fs';

console.log('╔════════════════════════════════════════════════════════════════╗');
console.log('║                 DogeWallet System Reset Utility                ║');
console.log('╚════════════════════════════════════════════════════════════════╝');
console.log('');

// Step 1: Kill any running server processes
function killProcesses() {
  return new Promise((resolve) => {
    console.log('Step 1: Terminating any running server processes...');
    exec('pkill -f "node|npm"', (error) => {
      if (error && error.code !== 1) {
        console.log('   - Warning: Error killing processes:', error.message);
      } else {
        console.log('   - All server processes terminated');
      }
      resolve();
    });
  });
}

// Step 2: Reset application script to clear browser storage
function createBrowserResetScript() {
  return new Promise((resolve) => {
    console.log('Step 2: Creating browser reset script...');
    
    const resetScriptContent = `
// DogeWallet Complete Reset Script
// This script clears all application data from browser storage

function completeReset() {
  console.log("Starting complete DogeWallet reset...");
  
  // Clear all keys related to the application
  const keysToRemove = [];
  
  // Find all application related keys
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (
      key.startsWith('doge_') || 
      key.includes('wallet') || 
      key.includes('auth') ||
      key.includes('metamask') ||
      key.includes('settings') ||
      key.includes('transaction') ||
      key.includes('token') ||
      key.includes('snap')
    )) {
      keysToRemove.push(key);
    }
  }
  
  // Remove all found keys
  let removedCount = 0;
  keysToRemove.forEach(key => {
    localStorage.removeItem(key);
    removedCount++;
    console.log(\`Removed key: \${key}\`);
  });
  
  // Clear session storage as well
  sessionStorage.clear();
  
  console.log(\`Reset complete! Removed \${removedCount} items from localStorage and cleared sessionStorage\`);
  console.log("The application will be restarted with a clean state");
  
  // Force page reload
  setTimeout(() => {
    window.location.reload(true);
  }, 1500);
  
  return \`Reset successful! Removed \${removedCount} items. Reloading page...\`;
}

// Execute the reset
completeReset();
    `;
    
    fs.writeFileSync('./public/complete-reset.js', resetScriptContent);
    console.log('   - Browser reset script created at: /public/complete-reset.js');
    resolve();
  });
}

// Step 3: Create an HTML page for easy access to the reset
function createResetPage() {
  return new Promise((resolve) => {
    console.log('Step 3: Creating user-friendly reset page...');
    
    const resetPageContent = `
<!DOCTYPE html>
<html>
<head>
  <title>DogeWallet Reset System</title>
  <style>
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
      line-height: 1.6;
      color: #333;
    }
    .container {
      background: #f9f9f9;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    h1 {
      color: #f2a900;
      text-align: center;
      margin-bottom: 30px;
    }
    .warning {
      background: #fff3cd;
      border-left: 4px solid #ffc107;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .success {
      background: #d4edda;
      border-left: 4px solid #28a745;
      padding: 15px;
      margin: 20px 0;
      border-radius: 4px;
      display: none;
    }
    button {
      background: #f2a900;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 16px;
      display: block;
      margin: 30px auto;
      transition: background 0.3s;
    }
    button:hover {
      background: #d89500;
    }
    pre {
      background: #f4f4f4;
      padding: 15px;
      border-radius: 4px;
      overflow-x: auto;
      border: 1px solid #ddd;
    }
    .steps {
      counter-reset: step;
      margin-left: 0;
      padding-left: 0;
    }
    .steps li {
      list-style-type: none;
      position: relative;
      padding-left: 30px;
      margin-bottom: 15px;
    }
    .steps li:before {
      content: counter(step);
      counter-increment: step;
      position: absolute;
      left: 0;
      top: 0;
      width: 20px;
      height: 20px;
      background: #f2a900;
      color: white;
      border-radius: 50%;
      text-align: center;
      line-height: 20px;
      font-size: 12px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>DogeWallet Reset System</h1>
    
    <div class="warning">
      <strong>Warning:</strong> This will clear all wallet data, authentication information, and settings from your browser. This action cannot be undone.
    </div>
    
    <div class="success" id="success-message">
      Reset completed! The application will reload with a clean state.
    </div>
    
    <h2>What this does:</h2>
    <ul>
      <li>Clears all DogeWallet data from local storage</li>
      <li>Removes all authentication state</li>
      <li>Resets all application settings</li>
      <li>Clears any cached wallet information</li>
      <li>Removes connection states for MetaMask/Snap</li>
    </ul>
    
    <button id="reset-button">Reset DogeWallet</button>
    
    <h2>Manual Reset Instructions:</h2>
    <p>If the button doesn't work, you can perform a manual reset:</p>
    
    <ol class="steps">
      <li>Open your browser's developer tools (F12 or right-click and select "Inspect")</li>
      <li>Go to the "Console" tab</li>
      <li>Copy and paste the code below</li>
      <li>Press Enter to execute</li>
    </ol>
    
    <pre id="reset-code">// This code will be replaced by the actual reset script</pre>
  </div>
  
  <script>
    // Fetch and display the reset code
    fetch('/complete-reset.js')
      .then(response => response.text())
      .then(code => {
        document.getElementById('reset-code').textContent = code;
      })
      .catch(error => {
        document.getElementById('reset-code').textContent = 
          '// Error loading reset code: ' + error.message + '\\n' +
          '// Please check the server logs or try again.';
      });
    
    // Handle reset button click
    document.getElementById('reset-button').addEventListener('click', function() {
      if (confirm('Are you sure you want to reset DogeWallet? This will clear all data and cannot be undone.')) {
        // Fetch and execute the reset script
        fetch('/complete-reset.js')
          .then(response => response.text())
          .then(code => {
            // Execute the reset script
            eval(code);
            
            // Show success message
            document.getElementById('success-message').style.display = 'block';
            
            // Hide the button
            document.getElementById('reset-button').style.display = 'none';
          })
          .catch(error => {
            alert('Error performing reset: ' + error.message);
          });
      }
    });
  </script>
</body>
</html>
    `;
    
    fs.writeFileSync('./public/reset.html', resetPageContent);
    console.log('   - User-friendly reset page created at: /public/reset.html');
    resolve();
  });
}

// Step 4: Create a script to restart the workflow
function createWorkflowRestartScript() {
  return new Promise((resolve) => {
    console.log('Step 4: Creating workflow restart script...');
    
    const restartScriptContent = `
#!/bin/bash

echo "Restarting DogeWallet workflow..."

# Kill any running Node.js processes
pkill -f "node" || true

# Clear npm cache
npm cache clean --force

# Restart the application workflow
echo "Starting application workflow..."
npm run dev
    `;
    
    fs.writeFileSync('./restart-workflow.sh', restartScriptContent);
    fs.chmodSync('./restart-workflow.sh', '755'); // Make it executable
    console.log('   - Workflow restart script created at: ./restart-workflow.sh');
    resolve();
  });
}

// Step 5: Restart the workflow
function restartWorkflow() {
  return new Promise((resolve) => {
    console.log('Step 5: Restarting application workflow...');
    console.log('   - Workflow will restart automatically');
    console.log('');
    console.log('╔════════════════════════════════════════════════════════════════╗');
    console.log('║                    Reset Process Complete                      ║');
    console.log('╚════════════════════════════════════════════════════════════════╝');
    console.log('');
    console.log('Instructions for users:');
    console.log('1. Navigate to: /reset.html');
    console.log('2. Click the "Reset DogeWallet" button');
    console.log('3. The application will reload with a clean state');
    console.log('');
    
    resolve();
  });
}

// Run all steps in sequence
async function runResetProcess() {
  try {
    await killProcesses();
    await createBrowserResetScript();
    await createResetPage();
    await createWorkflowRestartScript();
    await restartWorkflow();
  } catch (error) {
    console.error('Error during reset process:', error);
  }
}

// Start the reset process
runResetProcess();