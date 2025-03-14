import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Mobile browser detection middleware
app.use((req, res, next) => {
  const userAgent = req.headers['user-agent'] || '';
  const isMobile = /Mobile|Android|iPhone|iPad|iPod|Windows Phone/i.test(userAgent);
  const isReplitApp = /Replit|replit.com/i.test(userAgent);
  const isReplitWebview = isMobile && isReplitApp;
  
  // Store detection results in request for use in other middleware
  (req as any).isMobile = isMobile;
  (req as any).isReplitApp = isReplitApp;
  (req as any).isReplitWebview = isReplitWebview;
  
  // Add detected info to response headers for debugging
  res.setHeader('X-Is-Mobile', isMobile ? 'true' : 'false');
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
  
  // For Replit webviews with SSL errors, redirect to our special SSL check page
  const isReplitWebview = (req as any).isReplitWebview;
  if (isReplitWebview && req.path === '/' && protocol !== 'https') {
    return res.redirect('/ssl-check');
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

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on port 5000
  // this serves both the API and the client
  const PORT = 5000;
  server.listen(PORT, "0.0.0.0", () => {
    log(`serving on port ${PORT}`);
  });
})();
