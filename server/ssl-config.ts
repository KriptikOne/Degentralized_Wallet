import type { Express } from 'express';
import helmet from 'helmet';

export function configureSSL(app: Express): void {
  // Completely disable Helmet security restrictions for maximum compatibility
  app.use(helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'", "*", "data:", "blob:", "'unsafe-inline'", "'unsafe-eval'"],
      connectSrc: ["'self'", "*", "wss:", "ws:"],
      frameSrc: ["'self'", "*"],
      imgSrc: ["'self'", "*", "data:", "blob:"],
      scriptSrc: ["'self'", "*", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "*", "'unsafe-inline'"],
      scriptSrcAttr: ["'unsafe-inline'", "'unsafe-hashes'"],
      workerSrc: ["'self'", "blob:", "data:"],
      childSrc: ["'self'", "blob:", "data:"],
      fontSrc: ["'self'", "data:", "chrome-extension:"]
    }
  }));

  // Allow all origins and methods
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', '*');
    res.header('Access-Control-Allow-Headers', '*');
    res.header('Cross-Origin-Opener-Policy', 'unsafe-none');
    res.header('Cross-Origin-Embedder-Policy', 'unsafe-none');
    res.header('Cross-Origin-Resource-Policy', 'cross-origin');

    // Remove any security headers that might cause issues
    res.removeHeader('X-Frame-Options');
    res.removeHeader('X-Content-Type-Options');
    res.removeHeader('Strict-Transport-Security');

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    next();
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
    // Handle direct.html as an entry point for Replit mobile
    if (req.path === '/direct' || req.path === '/direct.html') {
      return res.sendFile('public/direct.html', { root: process.cwd() });
    }

    // Handle older direct URL access pattern (?direct=true)
    if (req.query.direct === 'true' && (req.path === '/' || req.path === '/index.html')) {
      return res.sendFile('public/direct.html', { root: process.cwd() });
    }

    next();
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