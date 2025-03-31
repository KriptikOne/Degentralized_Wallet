// Simple server health check script
console.log('Running DogeWallet server status check...');

async function checkServer() {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    console.log('Server health check result:', data);
    
    // Display status on page
    const statusDiv = document.createElement('div');
    statusDiv.style.padding = '20px';
    statusDiv.style.margin = '20px';
    statusDiv.style.backgroundColor = '#f0f0f0';
    statusDiv.style.border = '1px solid #ccc';
    statusDiv.style.borderRadius = '5px';
    
    if (data.status === 'ok') {
      statusDiv.innerHTML = `
        <h2>✅ Server is running properly</h2>
        <p>Status: ${data.status}</p>
        <p>Timestamp: ${data.timestamp}</p>
        <p>The DogeWallet application is operational.</p>
      `;
    } else {
      statusDiv.innerHTML = `
        <h2>❌ Server status check failed</h2>
        <p>Status: ${data.status}</p>
        <p>Timestamp: ${data.timestamp}</p>
        <p>There might be an issue with the DogeWallet application.</p>
      `;
    }
    
    document.body.appendChild(statusDiv);
    
    // Now check application state
    checkApplicationState();
    
  } catch (error) {
    console.error('Error checking server status:', error);
    
    const errorDiv = document.createElement('div');
    errorDiv.style.padding = '20px';
    errorDiv.style.margin = '20px';
    errorDiv.style.backgroundColor = '#ffeeee';
    errorDiv.style.border = '1px solid #ff0000';
    errorDiv.style.borderRadius = '5px';
    
    errorDiv.innerHTML = `
      <h2>❌ Server connection failed</h2>
      <p>Error: ${error.message || 'Unknown error'}</p>
      <p>Could not connect to the DogeWallet server.</p>
    `;
    
    document.body.appendChild(errorDiv);
  }
}

function checkApplicationState() {
  // Check if we're logged in
  const isLoggedIn = localStorage.getItem("doge_logged_in") === "true";
  const isAuthenticated = localStorage.getItem("doge_security_unlocked") === "true";
  
  const stateDiv = document.createElement('div');
  stateDiv.style.padding = '20px';
  stateDiv.style.margin = '20px';
  stateDiv.style.backgroundColor = '#e6f7ff';
  stateDiv.style.border = '1px solid #1890ff';
  stateDiv.style.borderRadius = '5px';
  
  stateDiv.innerHTML = `
    <h2>📊 Application State</h2>
    <p>Logged in: ${isLoggedIn ? '✅ Yes' : '❌ No'}</p>
    <p>Authenticated: ${isAuthenticated ? '✅ Yes' : '❌ No'}</p>
  `;
  
  document.body.appendChild(stateDiv);
  
  // Add test mode enable button
  const buttonDiv = document.createElement('div');
  buttonDiv.style.padding = '20px';
  buttonDiv.style.margin = '20px';
  buttonDiv.style.display = 'flex';
  buttonDiv.style.gap = '10px';
  
  const enableTestButton = document.createElement('button');
  enableTestButton.textContent = 'Enable Test Mode + Login';
  enableTestButton.style.padding = '10px 20px';
  enableTestButton.style.backgroundColor = '#4CAF50';
  enableTestButton.style.color = 'white';
  enableTestButton.style.border = 'none';
  enableTestButton.style.borderRadius = '5px';
  enableTestButton.style.cursor = 'pointer';
  
  enableTestButton.onclick = function() {
    localStorage.setItem("doge_test_mode", "true");
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_demo_wallet", JSON.stringify({
      address: "DG2xkcYAisSHNQUf8tbY3FaKnUHs7T32P5",
      privateKey: "cRk9SzPEVK5wQTdRUPUfFxmGpi77HQd6hLQnVZgcB8JVhjZS6hZ1",
      seedPhrase: "much wow very secret doge moon rocket to the such secure",
      name: "Test Wallet",
      balance: 420
    }));
    alert('Test mode enabled and logged in! Refresh the page.');
  };
  
  const resetButton = document.createElement('button');
  resetButton.textContent = 'Reset App State';
  resetButton.style.padding = '10px 20px';
  resetButton.style.backgroundColor = '#f44336';
  resetButton.style.color = 'white';
  resetButton.style.border = 'none';
  resetButton.style.borderRadius = '5px';
  resetButton.style.cursor = 'pointer';
  
  resetButton.onclick = function() {
    localStorage.clear();
    alert('Application state reset! Refresh the page.');
  };
  
  buttonDiv.appendChild(enableTestButton);
  buttonDiv.appendChild(resetButton);
  document.body.appendChild(buttonDiv);
}

// Run the check when the page loads
window.addEventListener('DOMContentLoaded', checkServer);