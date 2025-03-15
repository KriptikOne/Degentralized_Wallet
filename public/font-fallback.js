/**
 * Font Fallback Handler
 * This script intercepts font loading errors and provides fallback mechanisms
 * to prevent Chrome extension font issues and improve compatibility.
 */
(function() {
  // Listen for font loading errors
  document.addEventListener('error', function(event) {
    const element = event.target;
    
    // Check if the error is related to font loading
    if (element && 
        (element.tagName === 'LINK' && element.rel === 'stylesheet' || 
         element.tagName === 'STYLE' ||
         event.target.src && (event.target.src.includes('.ttf') || 
                              event.target.src.includes('.woff') || 
                              event.target.src.includes('.woff2') || 
                              event.target.src.includes('font')))) {
      
      console.log('Font loading issue detected:', event.target);
      
      // If the URL contains a chrome extension, try to fix it
      if (element.href && element.href.includes('chrome-extension://')) {
        console.log('Chrome extension font detected, applying fallback');
        
        // Replace with a system font fallback
        const style = document.createElement('style');
        style.textContent = `
          @font-face {
            font-family: 'Fallback Font';
            src: local('Arial'), local('Helvetica'), local('sans-serif');
          }
          
          /* Apply fallback to all elements that might be using the chrome extension font */
          * {
            font-family: 'Fallback Font', -apple-system, BlinkMacSystemFont, "Segoe UI", 
                         Roboto, Helvetica, Arial, sans-serif !important;
          }
        `;
        document.head.appendChild(style);
        
        // Try to prevent further errors by removing problematic link
        if (element.parentNode) {
          element.parentNode.removeChild(element);
        }
      }
    }
  }, true); // Use capture to get all events
  
  // Add common web fonts preloading
  function preloadCommonWebFonts() {
    const fontFamilies = [
      'Arial', 'Helvetica', 'Times New Roman', 'Times', 'Courier New', 
      'Courier', 'Verdana', 'Georgia', 'Palatino', 'Garamond', 'Bookman',
      'Tahoma', 'Trebuchet MS', 'Impact', 'Comic Sans MS', 'Webdings'
    ];
    
    // Create a div with all these fonts to ensure they're loaded
    const div = document.createElement('div');
    div.style.position = 'absolute';
    div.style.width = '0';
    div.style.height = '0';
    div.style.overflow = 'hidden';
    div.style.visibility = 'hidden';
    
    fontFamilies.forEach(font => {
      const span = document.createElement('span');
      span.textContent = 'Font Preload';
      span.style.fontFamily = font;
      div.appendChild(span);
    });
    
    // Add to document when it's ready
    if (document.body) {
      document.body.appendChild(div);
    } else {
      document.addEventListener('DOMContentLoaded', function() {
        document.body.appendChild(div);
      });
    }
  }
  
  // Preload common fonts
  preloadCommonWebFonts();
})();
// Font loading fallback
(function() {
  if (typeof FontFace === 'undefined') {
    console.log('[Font Fix] Adding font compatibility layer');
    window.FontFace = function() {
      return {
        load: function() {
          return Promise.resolve();
        }
      };
    };
  }
})();