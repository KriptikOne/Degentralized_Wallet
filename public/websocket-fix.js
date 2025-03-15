/**
 * WebSocket fix for SSL protocol errors
 * This script disables WebSocket connections when SSL issues are detected
 * or when explicitly requested via URL parameters
 */
(function() {
  // Early detection of WebSocket issues
  const originalWebSocket = window.WebSocket;
  let disableWebSockets = false;
  
  // Determine if we should disable WebSockets
  function shouldDisableWebSocket() {
    // Check URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('disableWebsocket') === 'true') {
      return true;
    }
    
    // Check for stored compatibility mode
    if (localStorage.getItem('dogewalletDisableWS') === 'true') {
      return true;
    }
    
    // Check if we're in an iframe
    if (window !== window.parent) {
      return true;
    }
    
    // Check if running in mobile app webview 
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) && 
        window.location.hostname.includes('.replit.')) {
      return true;
    }
    
    // Check for previous SSL errors
    if (document.referrer.includes('ERR_SSL_PROTOCOL_ERROR')) {
      return true;
    }
    
    return false;
  }
  
  disableWebSockets = shouldDisableWebSocket();
  
  if (disableWebSockets) {
    console.log('[WebSocket Fix] WebSocket compatibility mode enabled');
    
    // Store the decision in localStorage for future page loads
    localStorage.setItem('dogewalletDisableWS', 'true');
    
    // Replace WebSocket with a non-functional version
    window.WebSocket = function() {
      console.warn('[WebSocket Fix] WebSocket connections are disabled in compatibility mode');
      
      // Return a mock WebSocket object
      return {
        send: function() { 
          console.warn('[WebSocket Fix] send() called but WebSockets are disabled'); 
        },
        close: function() { 
          console.warn('[WebSocket Fix] close() called but WebSockets are disabled'); 
        },
        addEventListener: function(type, listener) {
          if (type === 'error') {
            // Immediately trigger error listener
            setTimeout(function() {
              listener({ 
                type: 'error', 
                message: 'WebSockets are disabled in compatibility mode'
              });
            }, 0);
          }
        },
        removeEventListener: function() {},
        dispatchEvent: function() { return true; },
        onopen: null,
        onclose: null,
        onmessage: null,
        onerror: function(e) { 
          console.warn('[WebSocket Fix] WebSocket error:', e); 
        }
      };
    };
    
    // Add properties to mimic the real WebSocket
    window.WebSocket.CONNECTING = 0;
    window.WebSocket.OPEN = 1;
    window.WebSocket.CLOSING = 2;
    window.WebSocket.CLOSED = 3;
    
    // Also add a class property to help identify this as a mock
    window.WebSocket.isCompatibilityMode = true;
    
    // Handle Vite's HMR and similar libraries
    const originalFetch = window.fetch;
    window.fetch = function(resource, options) {
      if (resource && typeof resource === 'string') {
        // Detect WebSocket upgrade requests
        if (resource.includes('ws') || 
            (options && options.headers && 
             options.headers['Upgrade'] === 'websocket')) {
          return Promise.reject(new Error('WebSocket connections are disabled in compatibility mode'));
        }
      }
      return originalFetch.apply(this, arguments);
    };
    
    // Also set a flag for Vite client/other scripts to detect
    window.__WEBSOCKET_COMPAT_MODE__ = true;
    
    console.log('[WebSocket Fix] Compatibility mode active - WebSockets disabled');
  }
})();
// WebSocket compatibility fix
(function() {
  if (typeof WebSocket !== 'undefined') {
    console.log('WebSocket support detected');
    return;
  }
  
  window.WebSocket = function() {
    console.warn('WebSocket not supported, using fallback');
    return {
      send: function() {},
      close: function() {}
    };
  };
  window.WebSocket.isCompatibilityMode = true;
})();
