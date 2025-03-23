import type { Express } from 'express';
import helmet from 'helmet';

export function configureSSL(app: Express): void {
  // Use relaxed CSP settings to ensure compatibility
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

  // Set CORS and other security headers
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', '*');
    res.header('Access-Control-Allow-Headers', '*');
    res.header('X-Content-Type-Options', 'nosniff');
    res.header('X-Frame-Options', 'ALLOW-FROM https://replit.com');

    // Set correct MIME types
    if (req.path.endsWith('.js')) {
      res.type('application/javascript');
    } else if (req.path.endsWith('.css')) {
      res.type('text/css');
    }

    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    
    next();
  });
}

/**
 * Detect platform from user agent (utility function)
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