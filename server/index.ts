import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Enhanced Mobile/Device detection middleware
app.use((req, res, next) => {
  const userAgent = req.headers['user-agent'] || '';
  
  // Detailed device detection
  const isMobile = /Mobile|Android|iPhone|iPad|iPod|Windows Phone|webOS|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
  const isTablet = /iPad|Android(?!.*Mobile)|Tablet/i.test(userAgent);
  const isIOS = /iPhone|iPad|iPod/i.test(userAgent);
  const isAndroid = /Android/i.test(userAgent);
  const isSamsung = /Samsung|SM-|Galaxy/i.test(userAgent);
  const isReplitApp = /Replit|replit.com/i.test(userAgent);
  const isReplitWebview = isMobile && isReplitApp;
  
  // Browser detection
  const isChrome = /Chrome/i.test(userAgent) && !/Edg|Edge/i.test(userAgent);
  const isSafari = /Safari/i.test(userAgent) && !/Chrome|Edg|Edge/i.test(userAgent);
  const isFirefox = /Firefox|FxiOS/i.test(userAgent);
  const isEdge = /Edg|Edge/i.test(userAgent);
  
  // OS detection
  const isIOS_version = (userAgent.match(/OS (\d+)_(\d+)/i) || [0, 0, 0]);
  const isAndroid_version = (userAgent.match(/Android (\d+)\.(\d+)/i) || [0, 0, 0]);
  
  // Store detection results in request for use in other middleware
  (req as any).isMobile = isMobile;
  (req as any).isTablet = isTablet;
  (req as any).isIOS = isIOS;
  (req as any).isAndroid = isAndroid;
  (req as any).isSamsung = isSamsung;
  (req as any).isReplitApp = isReplitApp;
  (req as any).isReplitWebview = isReplitWebview;
  (req as any).browser = {
    isChrome: isChrome,
    isSafari: isSafari,
    isFirefox: isFirefox,
    isEdge: isEdge
  };
  (req as any).osInfo = {
    ios: isIOS ? `${isIOS_version[1]}.${isIOS_version[2]}` : null,
    android: isAndroid ? `${isAndroid_version[1]}.${isAndroid_version[2]}` : null
  };
  
  // Add detected info to response headers for debugging
  res.setHeader('X-Device-Mobile', isMobile ? 'true' : 'false');
  res.setHeader('X-Device-Tablet', isTablet ? 'true' : 'false');
  res.setHeader('X-Device-Platform', isIOS ? 'iOS' : isAndroid ? 'Android' : 'Other');
  res.setHeader('X-Is-Replit-App', isReplitApp ? 'true' : 'false');
  res.setHeader('X-Is-Replit-Webview', isReplitWebview ? 'true' : 'false');
  
  next();
});

// SSL/HTTPS detection middleware
app.use((req, res, next) => {
  // Get protocol from headers (we can't directly modify req.protocol as it's read-only)
  const protocol = req.headers['x-forwarded-proto'] as string || req.protocol;
  
  // Add protocol info to response headers for debugging
  res.setHeader('X-Protocol', protocol);
  res.setHeader('X-Secure', protocol === 'https' ? 'true' : 'false');
  
  // Set necessary security headers to avoid mixed content issues
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  
  // Add CORS headers to allow access from different origins and protocols
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, User-Agent');
  
  // For Replit webviews with potential SSL issues, provide alternative paths
  const isReplitWebview = (req as any).isReplitWebview;
  if (isReplitWebview && (req.path === '/' || req.path === '/index.html') && !req.query.bypass) {
    // If we're already in https, go to the SSL check to confirm everything works
    if (protocol === 'https') {
      return res.redirect('/ssl-check');
    } else {
      // If we're not in https, go to the special no-SSL page
      return res.redirect('/replit-check');
    }
  }
  
  next();
});

// Loading page middleware - show the Doge loading page on first visit
app.use((req, res, next) => {
  // Skip for API routes, static assets, and the loading page itself
  if (req.path.startsWith('/api/') || 
      req.path.startsWith('/text/') || 
      req.path.includes('.') || 
      req.path === '/loading' ||
      req.path === '/replit-check' ||
      req.path === '/doge-error' ||
      req.path === '/mobile-error' ||
      req.path === '/no-ssl' ||
      req.path === '/ssl-check' ||
      req.query.loaded === 'true') {
    return next();
  }
  
  // Only show loading page for the root route on first visit
  if (req.path === '/' || req.path === '/index.html') {
    // Check if this is a direct refresh or back navigation
    const referer = req.headers.referer || '';
    const host = req.headers.host || '';
    
    // If there's a referer from the same host, this is likely a refresh or navigation
    // rather than initial visit, so we'll skip the loading page
    if (referer && referer.includes(host)) {
      return next();
    }
    
    // Otherwise show the loading page for first visit
    return res.redirect('/loading');
  }
  
  next();
});

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  const server = registerRoutes(app);

  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    const stack = err.stack || "";
    
    // Log the error
    console.error(`[ERROR] ${message}\n${stack}`);
    
    // Check if this is an API request or a regular page request
    if (req.path.startsWith('/api/') || req.accepts('json')) {
      return res.status(status).json({ 
        message, 
        error: process.env.NODE_ENV === 'production' ? undefined : err.toString(),
        stack: process.env.NODE_ENV === 'production' ? undefined : stack
      });
    }
    
    // For regular page requests, redirect to our Doge error page
    const errorType = status >= 500 ? 'Server Error' : 'Application Error';
    const redirectUrl = `/doge-error?type=${encodeURIComponent(errorType)}&message=${encodeURIComponent(message)}&stack=${encodeURIComponent(stack.substring(0, 200))}`;
    
    return res.redirect(redirectUrl);
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000 since Replit is configured for this port
  // this serves both the API and the client
  const PORT = 5000;
  server.listen(PORT, "0.0.0.0", () => {
    log(`serving on port ${PORT}`);
  });
})();
