/**
 * Simple font-fallback script for Degentralized Wallet
 * Provides system font fallbacks and preloads commonly used fonts
 */
(function() {
  // Add system font fallbacks for better compatibility
  const style = document.createElement('style');
  style.textContent = `
    @font-face {
      font-family: 'System';
      font-style: normal;
      font-weight: 400;
      src: local(".SFNS-Regular"), local(".SFNSText-Regular"), local("Segoe UI"), local("Ubuntu"), 
           local("Roboto-Regular"), local("DroidSans"), local("Tahoma");
    }
    
    /* Apply as fallback only when needed */
    .font-fallback-active body {
      font-family: -apple-system, BlinkMacSystemFont, 'System', sans-serif !important;
    }
  `;
  document.head.appendChild(style);
  
  // Preload key web fonts used in the app
  function preloadSystemFonts() {
    const fonts = ['Roboto', 'Inter'];
    
    if ('FontFace' in window) {
      fonts.forEach(font => {
        try {
          const fontFace = new FontFace(font, `local("${font}")`);
          fontFace.load().then(() => document.fonts.add(fontFace)).catch(() => {});
        } catch (err) {
          // Silently fail - this is just an optimization
        }
      });
    }
  }
  
  // Run after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', preloadSystemFonts);
  } else {
    preloadSystemFonts();
  }
})();