import type { Express } from 'express';
import helmet from 'helmet';

export function configureSSL(app: Express): void {
  app.use(helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'", "*"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "*"],
      styleSrc: ["'self'", "'unsafe-inline'", "*"],
      imgSrc: ["'self'", "data:", "blob:", "*"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:", "*"],
      connectSrc: ["'self'", "wss:", "ws:", "*"],
      frameSrc: ["'self'", "https://replit.com", "*"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'", "*"],
      workerSrc: ["'self'", "blob:", "*"],
      childSrc: ["'self'", "blob:", "*"],
      formAction: ["'self'", "*"],
      baseUri: ["'self'"],
      manifestSrc: ["'self'"],
      scriptSrcAttr: ["'unsafe-inline'", "'unsafe-hashes'"],
    }
  }));

  // Allow all origins and methods
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', '*');
    res.header('Access-Control-Allow-Headers', '*');
    res.header('Cross-Origin-Opener-Policy', 'same-origin');
    res.header('Cross-Origin-Embedder-Policy', 'cross-origin');
    res.header('Cross-Origin-Resource-Policy', 'cross-origin');
    res.header('X-Content-Type-Options', 'nosniff');

    // Set correct MIME types and caching
    if (req.path.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript');
      res.setHeader('Cache-Control', 'no-cache');
    } else if (req.path.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css');
      res.setHeader('Cache-Control', 'no-cache');
    }

    // Handle specific files
    if (req.path === '/websocket-fix.js' || req.path === '/font-fallback.js') {
      return res.sendFile(req.path.substring(1), { root: './public' });
    }

    next();

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
  });

  // Force HTTP for problematic clients
  app.use((req, res, next) => {
    const userAgent = req.headers['user-agent'] || '';
    if (req.query.mode === 'http' ||
        req.headers['x-forwarded-proto'] === 'http' ||
        userAgent.includes('Mobile')) {
      req.headers['x-forwarded-proto'] = 'http';
    }
    next();
  });

  // Add custom headers for debugging and compatibility
  app.use((req, res, next) => {
    // Extract user agent information
    const userAgent = req.headers['user-agent'] || '';
    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(userAgent);
    const isTablet = /iPad|Android(?!.*Mobile)|Tablet/i.test(userAgent);
    const isIOS = /iPhone|iPad|iPod/i.test(userAgent);
    const isAndroid = /Android/i.test(userAgent);
    const isReplitApp = /Replit|replit.com/i.test(userAgent);
    const isReplitMobile = isReplitApp && isMobile;
    const platform = detectPlatform(userAgent);

    // Set minimal security headers - avoid strict ones that might cause problems
    res.setHeader('X-Frame-Options', 'ALLOW-FROM https://replit.com');

    // Add debug headers for diagnostics
    res.setHeader('X-Device-Mobile', isMobile ? 'true' : 'false');
    res.setHeader('X-Device-Tablet', isTablet ? 'true' : 'false');
    res.setHeader('X-Device-Platform', platform);
    res.setHeader('X-Is-Replit-App', isReplitApp ? 'true' : 'false');
    res.setHeader('X-Is-Replit-Webview', isReplitMobile ? 'true' : 'false');
    res.setHeader('X-Protocol', req.protocol);
    res.setHeader('X-Forwarded-Proto', req.headers['x-forwarded-proto'] || '');
    res.setHeader('X-Secure', req.secure ? 'true' : 'false');
    res.setHeader('X-Host', req.headers.host || '');

    // Add compatibility mode indication
    if (req.query.compatibility === 'true' || req.query.compat === 'true' || isReplitMobile) {
      res.setHeader('X-Compatibility-Mode', 'true');
    }

    next();
  });


  // Special routes for SSL compatibility
  app.use((req, res, next) => {
    // Skip compatibility checks for static assets and API
    if (req.path.startsWith('/api/') || 
        req.path.includes('.') || 
        req.path === '/replit-check' ||
        req.path === '/ssl-check') {
      return next();
    }

    // Only check for SSL issues, skip the direct access redirect
    const referer = req.headers.referer || '';
    const hasSSLError = referer.includes('ERR_SSL_PROTOCOL_ERROR');
    const isDirectAccess = !referer || referer === '';
    
    if (hasSSLError && (req.path === '/' || req.path === '/index.html')) {
      return res.sendFile('public/no-ssl.html', { root: process.cwd() });
    }

    // Allow direct browser access
    next();
  });

  // Add diagnostic endpoint
  app.get('/ssl-check', (req, res) => {
    const userAgent = req.headers['user-agent'] || '';
    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(userAgent);
    const isReplitApp = /Replit|replit.com/i.test(userAgent);
    const platform = detectPlatform(userAgent);

    res.send(`
      <html>
        <head>
          <title>DogeWallet SSL Diagnostics</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, sans-serif; margin: 0; padding: 20px; }
            div { margin-bottom: 10px; }
            code { background: #f0f0f0; padding: 2px 4px; }
            .section { margin-top: 20px; border-top: 1px solid #eee; padding-top: 10px; }
            .success { color: green; }
            .warning { color: orange; }
            .error { color: red; }
          </style>
          <script src="/websocket-fix.js"></script>
          <script src="/font-fallback.js"></script>
        </head>
        <body>
          <h1>SSL/Compatibility Diagnostics</h1>

          <div class="section">
            <h2>Server Information</h2>
            <div><strong>Protocol:</strong> ${req.protocol}</div>
            <div><strong>Forwarded Protocol:</strong> ${req.headers['x-forwarded-proto'] || 'none'}</div>
            <div><strong>Secure:</strong> ${req.secure ? 'Yes' : 'No'}</div>
            <div><strong>Host:</strong> ${req.headers.host || 'unknown'}</div>
          </div>

          <div class="section">
            <h2>Device Information</h2>
            <div><strong>Platform:</strong> ${platform}</div>
            <div><strong>Mobile Device:</strong> ${isMobile ? 'Yes' : 'No'}</div>
            <div><strong>Replit App:</strong> ${isReplitApp ? 'Yes' : 'No'}</div>
            <div><strong>User Agent:</strong> <code>${userAgent}</code></div>
          </div>

          <div class="section">
            <h2>Tests</h2>
            <div id="fontTest">Loading font test...</div>
            <div id="websocketTest">Loading WebSocket test...</div>
            <div id="securityTest">Loading security test...</div>
          </div>

          <div class="section">
            <h2>Recommended Mode</h2>
            <div id="recommendation">Analyzing your configuration...</div>
          </div>

          <div class="section">
            <h2>Access Options</h2>
            <ul>
              <li><a href="/">Standard Mode</a></li>
              <li><a href="/direct">Direct Mode (HTTP)</a></li>
              <li><a href="/?mode=http">HTTP Mode</a></li>
              <li><a href="/text/">Text-Only Mode</a></li>
            </ul>
          </div>

          <script>
            // Font test
            try {
              const testFont = new FontFace('TestFont', 'url(https://fonts.gstatic.com/s/roboto/v30/KFOlCnqEu92Fr1MmEU9fBBc4.woff2)');
              testFont.load().then(
                () => { document.getElementById('fontTest').innerHTML = '<span class="success">✓</span> Font loading works properly'; },
                () => { document.getElementById('fontTest').innerHTML = '<span class="error">✗</span> Font loading issue detected'; }
              );
            } catch (e) {
              document.getElementById('fontTest').innerHTML = '<span class="error">✗</span> Font API not supported: ' + e.message;
            }

            // WebSocket test
            try {
              if (window.WebSocket.isCompatibilityMode) {
                document.getElementById('websocketTest').innerHTML = '<span class="warning">⚠</span> WebSockets disabled in compatibility mode';
              } else {
                const socket = new WebSocket('wss://echo.websocket.org');
                socket.onopen = () => {
                  document.getElementById('websocketTest').innerHTML = '<span class="success">✓</span> WebSockets working properly';
                  socket.close();
                };
                socket.onerror = () => {
                  document.getElementById('websocketTest').innerHTML = '<span class="error">✗</span> WebSocket connection failed';
                };
                // Timeout for WebSocket test
                setTimeout(() => {
                  if (document.getElementById('websocketTest').textContent.includes('Loading')) {
                    document.getElementById('websocketTest').innerHTML = '<span class="warning">⚠</span> WebSocket test timed out';
                  }
                }, 5000);
              }
            } catch (e) {
              document.getElementById('websocketTest').innerHTML = '<span class="error">✗</span> WebSocket error: ' + e.message;
            }

            // Security test
            try {
              fetch('/').then(
                () => { document.getElementById('securityTest').innerHTML = '<span class="success">✓</span> Fetching main page succeeded'; },
                () => { document.getElementById('securityTest').innerHTML = '<span class="error">✗</span> Fetching main page failed'; }
              );
            } catch (e) {
              document.getElementById('securityTest').innerHTML = '<span class="error">✗</span> Fetch API error: ' + e.message;
            }

            // Make recommendation
            setTimeout(() => {
              const fontResult = document.getElementById('fontTest').textContent;
              const wsResult = document.getElementById('websocketTest').textContent;
              const securityResult = document.getElementById('securityTest').textContent;

              let recommendationHtml = '';

              if (fontResult.includes('✓') && wsResult.includes('✓') && securityResult.includes('✓')) {
                recommendationHtml = '<span class="success">Standard Mode</span> - Your device is fully compatible.';
              } else if (wsResult.includes('✗') && securityResult.includes('✓')) {
                recommendationHtml = '<span class="warning">Direct Mode</span> - Use this mode due to WebSocket issues.';
              } else if (securityResult.includes('✗')) {
                recommendationHtml = '<span class="error">Text-Only Mode</span> - Use this mode for maximum compatibility.';
              } else {
                recommendationHtml = '<span class="warning">HTTP Mode</span> - This should work better on your device.';
              }

              document.getElementById('recommendation').innerHTML = recommendationHtml;
            }, 3000);
          </script>
        </body>
      </html>
    `);
  });
}

/**
 * Detect platform from user agent
 */
function detectPlatform(userAgent: string): string {
  if (!userAgent) return 'Other';

  if (userAgent.includes('Android')) return 'Android';
  if (userAgent.includes('iPhone') || userAgent.includes('iPad') || userAgent.includes('iPod')) return 'iOS';
  if (userAgent.includes('Windows')) return 'Windows';
  if (userAgent.includes('Mac OS')) return 'MacOS';
  if (userAgent.includes('Linux')) return 'Linux';

  return 'Other';
}