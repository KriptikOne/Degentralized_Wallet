/**
 * WebSocket fix for SSL protocol errors
 * This script disables WebSocket connections when SSL issues are detected
 * or when explicitly requested via URL parameters
 */
(function() {
  // Check if we should disable WebSockets
  function shouldDisableWebSocket() {
    // Parse URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    
    // Check explicit disable parameter
    if (urlParams.get('disableWebsocket') === 'true') {
      console.log('WebSocket disabled by URL parameter');
      return true;
    }
    
    // Check compatibility mode
    if (urlParams.get('mode') === 'http' || localStorage.getItem('dogewalletCompatMode') === 'http') {
      console.log('WebSocket disabled due to HTTP compatibility mode');
      return true;
    }
    
    // Check for mobile device in Replit webview
    const userAgent = navigator.userAgent || '';
    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(userAgent);
    const isReplitApp = /Replit|replit.com/i.test(userAgent);
    
    if (isMobile && isReplitApp) {
      console.log('WebSocket disabled for Replit mobile app');
      return true;
    }
    
    return false;
  }
  
  // Store the original WebSocket constructor
  const OriginalWebSocket = window.WebSocket;
  
  // If we should disable WebSockets, replace the constructor
  if (shouldDisableWebSocket()) {
    // Create a fake WebSocket that logs but doesn't actually connect
    window.WebSocket = function(url) {
      console.log('WebSocket connection prevented to:', url);
      
      // Create an object that mimics WebSocket but doesn't connect
      const mockWs = {
        url: url,
        readyState: 3, // CLOSED
        protocol: '',
        extensions: '',
        bufferedAmount: 0,
        onopen: null,
        onerror: null,
        onclose: null,
        onmessage: null,
        close: function() { console.log('Mock WebSocket: close() called'); },
        send: function() { console.log('Mock WebSocket: send() called - message not sent'); },
        addEventListener: function(type, listener) {
          console.log('Mock WebSocket: addEventListener() called for', type);
          // If it's an error event, trigger it to complete the connection flow
          if (type === 'error' && typeof listener === 'function') {
            setTimeout(function() {
              listener({ 
                type: 'error', 
                message: 'WebSocket connection disabled for compatibility mode'
              });
            }, 0);
          }
          
          // If it's a close event, trigger it as well
          if (type === 'close' && typeof listener === 'function') {
            setTimeout(function() {
              listener({
                type: 'close',
                code: 1000,
                reason: 'WebSocket connections disabled for compatibility',
                wasClean: true
              });
            }, 10);
          }
        },
        removeEventListener: function() { console.log('Mock WebSocket: removeEventListener() called'); }
      };
      
      // Trigger error callback
      setTimeout(function() {
        if (typeof mockWs.onerror === 'function') {
          mockWs.onerror({ 
            type: 'error',
            message: 'WebSocket connection disabled for compatibility mode' 
          });
        }
        
        // Then trigger close
        setTimeout(function() {
          if (typeof mockWs.onclose === 'function') {
            mockWs.onclose({
              code: 1000,
              reason: 'WebSocket connections disabled for compatibility',
              wasClean: true
            });
          }
        }, 10);
      }, 0);
      
      return mockWs;
    };
    
    // Copy the static properties
    window.WebSocket.CONNECTING = OriginalWebSocket.CONNECTING;
    window.WebSocket.OPEN = OriginalWebSocket.OPEN;
    window.WebSocket.CLOSING = OriginalWebSocket.CLOSING;
    window.WebSocket.CLOSED = OriginalWebSocket.CLOSED;
    
    console.log('WebSocket connections have been disabled for compatibility');
  }
})();