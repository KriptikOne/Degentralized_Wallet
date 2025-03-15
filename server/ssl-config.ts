import type { Express } from 'express';
import helmet from 'helmet';

/**
 * SSL/TLS Configuration Helper
 * Adds security headers and SSL-related configurations to Express app
 */
export function configureSSL(app: Express): void {
  // Use Helmet for security headers with extremely relaxed settings for maximum compatibility
  app.use(
    helmet({
      contentSecurityPolicy: false, // Disable CSP completely for maximum compatibility
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
      strictTransportSecurity: false, // Disable HSTS to prevent issues with HTTP/HTTPS switching
      frameguard: false, // Allow framing from any source
      dnsPrefetchControl: false, // Allow DNS prefetching
      referrerPolicy: false, // Don't restrict referrer information
      xssFilter: false, // Modern browsers have this built-in
    })
  );

  // Handle Replit Mobile Webview specifically
  app.use((req, res, next) => {
    const userAgent = req.headers['user-agent'] || '';
    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(userAgent);
    const isReplitApp = /Replit|replit.com/i.test(userAgent);
    const isReplitMobile = isReplitApp && isMobile;
    const host = req.headers.host || '';
    const isReplitDomain = host.includes('.replit.') || host.includes('.repl.co');
    
    // Force HTTP mode for mobile
    if (isReplitMobile) {
      req.query.mode = 'http';
      req.query.bypass = 'true';
    }
    
    // Add detection info to request for other middleware
    (req as any).isReplitMobile = isReplitMobile;
    (req as any).isReplitDomain = isReplitDomain;
    
    // Special handling for Replit mobile webview to avoid SSL issues
    if (isReplitMobile && isReplitDomain && (req.path === '/' || req.path === '/index.html')) {
      // Unless explicitly bypassed, redirect to a special handling page
      if (req.query.bypass !== 'true' && req.query.mode !== 'http' && !req.path.startsWith('/direct')) {
        return res.redirect('/direct.html');
      }
    }
    
    next();
  });

  // HTTP compatibility mode middleware - much more permissive for Replit mobile
  app.use((req, res, next) => {
    const userAgent = req.headers['user-agent'] || '';
    const isReplitMobile = (req as any).isReplitMobile || false;
    
    // Check for explicit HTTP mode request or Replit mobile
    const forceHttp = req.query.mode === 'http' || 
                      req.query.protocol === 'http' || 
                      isReplitMobile;
    
    // If in HTTP mode or Replit mobile, remove any strict security headers
    if (forceHttp) {
      // Remove all restrictive security headers
      res.removeHeader('Strict-Transport-Security');
      res.removeHeader('Content-Security-Policy');
      res.removeHeader('X-Content-Type-Options');
      res.removeHeader('X-XSS-Protection');
      res.removeHeader('X-Frame-Options');
      
      // Add compatibility headers
      res.setHeader('X-HTTP-Compatibility-Mode', 'true');
      
      // Set very permissive CSP for HTTP mode
      if (isReplitMobile) {
        res.setHeader('Content-Security-Policy', "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:");
      }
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
  
  // Add extremely permissive CORS middleware for maximum compatibility
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH, HEAD');
    res.setHeader('Access-Control-Allow-Headers', '*');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
    
    // Handle preflight requests immediately
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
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