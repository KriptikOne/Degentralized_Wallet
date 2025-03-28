/**
 * Port status verification script
 * This script tests connections to different ports to help debug connection issues
 */

// Function to test a specific port
async function testPort(port) {
  const url = `${window.location.protocol}//${window.location.hostname}:${port}/api/health`;
  console.log(`🧪 Testing connection to ${url}`);
  
  try {
    const response = await fetch(url);
    
    if (response.ok) {
      console.log(`✅ Port ${port} is reachable! Server is running.`);
      return true;
    } else {
      console.error(`❌ Server on port ${port} returned error status: ${response.status}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Failed to connect to port ${port}:`, error.message);
    return false;
  }
}

// Function to test all the common ports
async function checkAllPorts() {
  console.log("🔍 Checking multiple ports for server availability...");
  
  // Track results for all ports
  const results = {};
  
  // Check standard ports
  const ports = [3000, 5000, 8080, 8000, 4000, 5173];
  
  for (const port of ports) {
    results[port] = await testPort(port);
  }
  
  // Also check the current port we're on
  const currentPort = window.location.port || (window.location.protocol === 'https:' ? '443' : '80');
  console.log(`🔄 Current browser port: ${currentPort}`);
  
  // Check if we found any working ports
  const workingPorts = Object.entries(results)
    .filter(([_, success]) => success)
    .map(([port]) => port);
  
  if (workingPorts.length > 0) {
    console.log(`✅ Server is accessible on ports: ${workingPorts.join(', ')}`);
    return workingPorts;
  } else {
    console.error("❌ Server not accessible on any tested port.");
    
    // Show troubleshooting info
    console.log("🔧 Troubleshooting tips:");
    console.log("1. Check if the server is running ('npm run dev')");
    console.log("2. Check if there are any error messages in the server console");
    console.log("3. Verify the server is using port 5000 in server/index.ts");
    console.log("4. Check the .replit configuration for port mapping");
    
    return [];
  }
}

// Expose to window for browser console access
if (typeof window !== 'undefined') {
  window.testPort = testPort;
  window.checkAllPorts = checkAllPorts;
}

// Automatically run the port check
checkAllPorts();