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

// Basic request logging middleware
app.use((req, res, next) => {
  const userAgent = req.headers['user-agent'] || '';
  // Log request for debugging
  console.log(`[Request] ${req.method} ${req.path} - UserAgent: ${userAgent.substring(0, 50)}...`);
  next();
});

// Simple CORS middleware
app.use((req, res, next) => {
  // Add CORS headers to allow access from different origins and protocols
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, User-Agent');
  
  // Add headers for Replit iframe embedding
  res.setHeader('X-Frame-Options', "ALLOW-FROM https://replit.com");
  
  next();
});

// Serve standalone test HTML files from root directory
app.get('/auth-test.html', (req, res) => {
  const filePath = path.join(process.cwd(), 'auth-test.html');
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).send('Test file not found');
  }
});

// Serve test scripts from root directory
app.get('/test-auth-flow-script.js', (req, res) => {
  const filePath = path.join(process.cwd(), 'test-auth-flow-script.js');
  if (fs.existsSync(filePath)) {
    res.setHeader('Content-Type', 'application/javascript');
    res.sendFile(filePath);
  } else {
    res.status(404).send('Test script not found');
  }
});

// Serve fix scripts from root directory
app.get('/fix-auth-flow.js', (req, res) => {
  const filePath = path.join(process.cwd(), 'fix-auth-flow.js');
  if (fs.existsSync(filePath)) {
    res.setHeader('Content-Type', 'application/javascript');
    res.sendFile(filePath);
  } else {
    res.status(404).send('Fix script not found');
  }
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

  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Error handler should be last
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

  // Use port 5000 as the primary port for compatibility with Replit workflows
  const PORT = process.env.PORT || 5000;
  const ALTERNATIVE_PORT = 8080;

  // Simple server startup function
  async function startServer() {
    // Listen on PORT 5000 first (for Replit workflow compatibility)
    server.listen(PORT, '0.0.0.0', () => {
      log(`serving on port ${PORT}`);
      console.log(`Server running at http://0.0.0.0:${PORT}/`);
      console.log(`✅ Server startup completed, listening on port ${PORT}`);
      
      // Create a redirect server on 8080 that points to the main server
      const http = await import('http');
      const redirectServer = http.createServer((req, res) => {
        res.writeHead(302, { 'Location': `http://${req.headers.host?.replace(String(ALTERNATIVE_PORT), String(PORT))}${req.url}` });
        res.end();
      });
      
      // Start the redirect server (non-blocking)
      redirectServer.listen(ALTERNATIVE_PORT, '0.0.0.0', () => {
        console.log(`📌 Redirect server running on port ${ALTERNATIVE_PORT} -> ${PORT}`);
      });
      
      redirectServer.on('error', (err) => {
        console.log(`⚠️ Could not start redirect server: ${err.message}`);
      });
    });

    server.on('error', (error: any) => {
      console.error(`❌ Server error: ${error.message}`);
      process.exit(1);
    });
  }

  // Start the server with error handling
  try {
    await startServer();
  } catch (error) {
    console.error(`❌ Failed to start server: ${error instanceof Error ? error.message : 'Unknown error'}`);
    process.exit(1);
  }
})();

