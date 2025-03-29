/**
 * Simple test script to verify the server is running and reachable
 * Run this from the browser console to test connectivity
 */

async function testServerConnection() {
  console.log("🧪 Testing server connection...");
  
  try {
    const response = await fetch('/api/health');
    
    if (response.ok) {
      const data = await response.json();
      console.log("✅ Server is reachable! Response:", data);
      return true;
    } else {
      console.error(`❌ Server returned error status: ${response.status}`);
      return false;
    }
  } catch (error) {
    console.error("❌ Failed to connect to server:", error);
    return false;
  }
}

// Expose to window for browser console access
if (typeof window !== 'undefined') {
  window.testServerConnection = testServerConnection;
}

// Auto-run the test
testServerConnection();