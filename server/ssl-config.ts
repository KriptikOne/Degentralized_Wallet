import type { Express } from 'express';
import helmet from 'helmet';

/**
 * SSL/TLS Configuration Helper
 * Adds security headers and SSL-related configurations to Express app
 */
export function configureSSL(app: Express): void {
  // Use Helmet for security headers with relaxed settings for compatibility
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'", "*", "https:", "http:", "wss:", "ws:", "data:", "blob:"],
          scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "*", "https:", "http:"],
          styleSrc: ["'self'", "'unsafe-inline'", "*", "https:", "http:"],
          imgSrc: ["'self'", "data:", "blob:", "*", "https:", "http:"],
          connectSrc: ["'self'", "*", "https:", "http:", "wss:", "ws:"],
          fontSrc: ["'self'", "*", "https:", "http:", "data:"],
          mediaSrc: ["'self'", "*", "https:", "http:", "data:"],
          frameSrc: ["'self'", "*", "https:", "http:"],
          objectSrc: ["'none'"],
          // Important: Remove upgradeInsecureRequests to allow HTTP connections in problem environments
          upgradeInsecureRequests: null,
        },
      },
      // Relaxed CORS settings for maximum compatibility
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
      // Disable HSTS to prevent issues with HTTP/HTTPS switching
      strictTransportSecurity: false,
      // Disable X-Frame-Options for embedded views
      frameguard: false,
    })
  );

  // HTTP compatibility mode middleware
  app.use((req, res, next) => {
    // Check for explicit HTTP mode request
    const forceHttp = req.query.mode === 'http' || req.query.protocol === 'http';
    
    // If in HTTP mode, remove any strict security headers that might cause issues
    if (forceHttp) {
      // Remove HTTPS-only headers
      res.removeHeader('Strict-Transport-Security');
      res.removeHeader('Content-Security-Policy');
      
      // Add HTTP compatibility header
      res.setHeader('X-HTTP-Compatibility-Mode', 'true');
    }

    next();
  });

  // Add custom headers
  app.use((req, res, next) => {
    // Set minimal security headers - avoid strict ones that might cause problems
    res.setHeader('X-Powered-By', 'Express');
    res.setHeader('X-Frame-Options', 'ALLOW-FROM https://replit.com');
    
    // Add debug headers for diagnostics
    res.setHeader('X-Device-Mobile', req.headers['user-agent']?.includes('Mobile') ? 'true' : 'false');
    res.setHeader('X-Device-Tablet', req.headers['user-agent']?.includes('Tablet') ? 'true' : 'false');
    res.setHeader('X-Device-Platform', detectPlatform(req.headers['user-agent'] || ''));
    res.setHeader('X-Is-Replit-App', req.headers['user-agent']?.includes('Replit') ? 'true' : 'false');
    res.setHeader('X-Is-Replit-Webview', (req.headers['user-agent']?.includes('Replit') && 
                                        req.headers['user-agent']?.includes('Mobile')) ? 'true' : 'false');
    res.setHeader('X-Protocol', req.protocol);
    res.setHeader('X-Forwarded-Proto', req.headers['x-forwarded-proto'] || '');
    res.setHeader('X-Secure', req.secure ? 'true' : 'false');
    res.setHeader('X-Host', req.headers.host || '');
    res.setHeader('X-Is-Replit-Domain', (req.headers.host || '').includes('.replit.') ? 'true' : 'false');
    
    // Add compatibility mode indication
    if (req.query.compatibility === 'true' || req.query.compat === 'true') {
      res.setHeader('X-Compatibility-Mode', 'true');
    }
    
    next();
  });
  
  // Add CORS middleware with maximum permissiveness for compatibility
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD');
    res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, User-Agent, X-CSRF-Token, X-Replit-User-Id, X-Replit-User-Name');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
    
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    
    next();
  });
  
  // Handle direct URL routes for compatibility
  app.use((req, res, next) => {
    // Detect direct URL access pattern (?direct=true)
    if (req.query.direct === 'true') {
      // Only for root routes
      if (req.path === '/' || req.path === '/index.html') {
        return res.sendFile('public/replit-direct.html', { root: process.cwd() });
      }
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