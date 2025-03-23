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

  // Use PORT env var or default to 3001
  const PRIMARY_PORT = process.env.PORT ? parseInt(process.env.PORT) : 3001;
  // Add fallback ports to try if primary is in use
  const FALLBACK_PORTS: number[] = [3000, 3002, 3005, 3010, 5000, 8080];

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

