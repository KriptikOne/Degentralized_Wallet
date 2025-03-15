import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { configureSSL } from "./ssl-config";
import path from "path";
import fs from "fs";
import { nanoid } from "nanoid";


const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Apply SSL and security configuration
configureSSL(app);

// SSL Protocol Error Handler Middleware - runs before other middleware
app.use((req, res, next) => {
  const referer = req.headers.referer || '';
  const userAgent = req.headers['user-agent'] || '';
  const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(userAgent);
  const isReplitApp = /Replit|replit.com/i.test(userAgent);
  const isReplitWebview = isReplitApp && isMobile;

  // Log request for debugging
  console.log(`[Request] ${req.method} ${req.path} - UserAgent: ${userAgent.substring(0, 50)}...`);

  // Handle direct entry routes (high priority)
  if (req.path === '/direct' || req.path === '/direct.html') {
    console.log('Serving direct HTML entry point');
    return res.sendFile('public/direct.html', { root: process.cwd() });
  }

  // Handle SSL Protocol Error cases
  if (req.path === '/' || req.path === '/index.html') {
    // First check for Replit outage indicator in query params
    if (req.query.replit_outage === 'true' || req.query.outage === 'true') {
      console.log('Replit outage detected via query param, redirecting to outage page');
      return res.redirect('/replit-outage');
    }

    // Check if this is a Replit domain for outage detection
    const host = req.headers.host || '';
    const isReplitDomain = host.includes('replit') || host.includes('.repl.co');

    // If there's an SSL error in the URL, query parameter, or Replit mobile
    if (referer.includes('ERR_SSL_PROTOCOL_ERROR') || 
        req.query.ssl_error === 'true' || 
        req.query.error === 'ssl' ||
        isReplitWebview) {

      // Check if this might be a Replit outage by testing for known symptoms
      const replitOutageSymptoms = 
        referer.includes('ERR_SSL_PROTOCOL_ERROR') && 
        isReplitDomain &&
        (new Date().toISOString().includes('2025-03-15') || new Date().toISOString().includes('2025-03-16')); // Date range for known outage

      if (replitOutageSymptoms) {
        console.log('Potential Replit outage detected, redirecting to outage info page');
        return res.redirect('/replit-outage');
      }

      console.log('SSL error detected, serving no-ssl.html');
      return res.sendFile('public/no-ssl.html', { root: process.cwd() });
    }

    // Special direct entry - an alternative entry point
    if (req.query.direct === 'true') {
      console.log('Direct mode requested, using direct.html');
      return res.sendFile('public/direct.html', { root: process.cwd() });
    }

    // HTTP compatibility mode
    if (req.query.mode === 'http') {
      console.log('HTTP mode requested, continuing to app with HTTP compatibility');
      req.headers['x-forwarded-proto'] = 'http';
      req.headers['x-doge-compat-mode'] = 'http';
      return next();
    }

    // Bypass mode
    if (req.query.bypass === 'true') {
      console.log('Bypass mode requested, continuing to app with security relaxed');
      req.headers['x-doge-compat-mode'] = 'bypass';
      return next();
    }
  }

  // Text mode access (maximum compatibility)
  if (req.path.startsWith('/text')) {
    console.log('Text mode requested');
  }

  // SSL check diagnostics
  if (req.path === '/ssl-check' || req.path === '/ssl-check.html') {
    console.log('SSL diagnostics requested');
    return res.sendFile('public/ssl-check.html', { root: process.cwd() });
  }

  // Otherwise continue to the normal app flow
  next();
});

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

// Enhanced SSL/HTTPS detection middleware
app.use((req, res, next) => {
  // Get protocol from headers (we can't directly modify req.protocol as it's read-only)
  const protocol = req.headers['x-forwarded-proto'] as string || req.protocol;
  const host = req.headers.host || '';
  const isReplitDomain = host.includes('replit') || host.includes('.repl.co');

  // Add protocol info to response headers for debugging
  res.setHeader('X-Protocol', protocol);
  res.setHeader('X-Secure', protocol === 'https' ? 'true' : 'false');
  res.setHeader('X-Host', host);
  res.setHeader('X-Is-Replit-Domain', isReplitDomain ? 'true' : 'false');

  // Set necessary security headers to avoid mixed content issues
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');

  // Add CORS headers to allow access from different origins and protocols
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, User-Agent');

  // Add headers for Replit iframe embedding
  res.setHeader('X-Frame-Options', "ALLOW-FROM https://replit.com");
  // Note: Content-Security-Policy is now managed by Helmet

  // Skip redirect for assets and API calls
  if (req.path.startsWith('/api/') || 
      req.path.includes('.') || 
      req.path === '/replit-check' ||
      req.path === '/replit-outage' ||
      req.path === '/ssl-check') {
    return next();
  }

  // For Replit webviews with potential SSL issues, provide alternate routes
  const isReplitWebview = (req as any).isReplitWebview;
  // Check if this is an API request
  const isApiRequest = req.path.startsWith('/api/');
  // Check if this is a compatibility mode request
  const isCompatMode = req.headers['x-doge-compat-mode'] === 'http' || 
                      req.headers['x-doge-compat-mode'] === 'bypass' || 
                      req.query.mode === 'http' ||
                      req.query.bypass === 'true';
  // Get referer for redirect decisions
  const referer = req.headers.referer || '';

  if (isReplitDomain && (req.path === '/' || req.path === '/index.html') && !isApiRequest && !isCompatMode) {
    // For debugging SSL issues
    if (req.query.debug === 'ssl') {
      res.setHeader('Content-Type', 'application/json');
      return res.send({
        protocol,
        host,
        headers: req.headers,
        isReplitDomain,
        isReplitWebview,
        isCompatMode
      });
    }

    // Direct access path - skip redirection for direct paths
    if (req.path.startsWith('/direct') || req.query.direct === 'true') {
      return next();
    }

    // First try - provide /direct as a reliable entry point
    if (!referer || !referer.includes(host)) {
      return res.redirect('/direct');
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
      req.path === '/replit-outage' ||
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

  // Primary and fallback ports
  const PRIMARY_PORT = process.env.PORT ? parseInt(process.env.PORT) : 5000;
  const FALLBACK_PORTS = [3000, 3001, 8000, 8080, 4000];

  // Function to attempt binding to a specific port
  const attemptBind = (port: number): Promise<number> => {
    return new Promise((resolve, reject) => {
      const tempServer = server.listen(port, "0.0.0.0", () => {
        resolve(port);
      });

      tempServer.on('error', (error: any) => {
        if (error.code === 'EADDRINUSE') {
          console.log(`Port ${port} is already in use, trying another port...`);
          tempServer.close();
          reject(error);
        } else {
          reject(error);
        }
      });
    });
  };

  // Try ports in sequence
  async function startServer() {
    // Try the primary port first, then fallbacks
    let PORT = PRIMARY_PORT;
    let success = false;

    try {
      // Try primary port
      PORT = await attemptBind(PRIMARY_PORT);
      success = true;
    } catch (error: any) {
      if (error.code === 'EADDRINUSE') {
        // If primary port is in use, try fallback ports
        console.log(`Primary port ${PRIMARY_PORT} is in use, trying fallback ports...`);

        for (const fallbackPort of FALLBACK_PORTS) {
          try {
            PORT = await attemptBind(fallbackPort);
            success = true;
            break;
          } catch (portError) {
            // Continue to the next fallback port
            continue;
          }
        }
      } else {
        throw error;
      }
    }

    if (!success) {
      throw new Error(`Could not bind to any available port. Tried: ${[PRIMARY_PORT, ...FALLBACK_PORTS].join(', ')}`);
    }

    log(`serving on port ${PORT}`);
    console.log(`Server running at http://0.0.0.0:${PORT}/`);
    console.log(`REPLIT_DOMAINS: ${process.env.REPLIT_DOMAINS || 'not defined'}`);
    console.log(`✅ Server startup completed, listening on port ${PORT}`);

    // Self-test with global fetch
    setTimeout(async () => {
      try {
        const response = await fetch(`http://localhost:${PORT}/`);
        console.log(`✅ Self-test connection successful, status code: ${response.status}`);
      } catch (error) {
        console.error(`❌ Self-test connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }, 1000);
  }

  // Start the server with error handling
  try {
    await startServer();
  } catch (error) {
    console.error(`❌ Failed to start server: ${error instanceof Error ? error.message : 'Unknown error'}`);
    process.exit(1);
  }
})();

app.use("*", async (req, res, next) => {
  // Skip if response is already sent
  if (res.headersSent) {
    return next();
  }

  const url = req.originalUrl;

  try {
    const clientTemplate = path.resolve(
      __dirname,
      "..",
      "client",
      "index.html",
    );

    // always reload the index.html file from disk incase it changes
    let template = await fs.promises.readFile(clientTemplate, "utf-8");
    template = template.replace(
      `src="/src/main.tsx"`,
      `src="/src/main.tsx?v=${nanoid()}"`,
    );
    const page = await vite.transformIndexHtml(url, template);
    res.status(200).set({ "Content-Type": "text/html" }).end(page);
  } catch (e) {
    vite.ssrFixStacktrace(e as Error);
    next(e);
  }
});