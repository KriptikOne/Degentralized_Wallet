import { Express } from "express";
import { createServer, Server } from "http";
import path from "path";
import fs from "fs";

export function registerRoutes(app: Express): Server {
  // Create HTTP server
  const server = createServer(app);

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      server: "DogeWallet",
      environment: process.env.NODE_ENV,
      requestDetails: {
        protocol: req.protocol,
        host: req.headers.host,
        userAgent: req.headers["user-agent"],
        secure: req.secure,
        forwardedProto: req.headers["x-forwarded-proto"]
      },
      features: {
        drc20: true,
        inscriptions: true,
        ai: true
      }
    });
  });

  // SSL check endpoint
  app.get("/api/ssl-check", (req, res) => {
    const userAgent = req.headers["user-agent"] || "";
    const protocol = req.headers["x-forwarded-proto"] || req.protocol;
    const host = req.headers.host || "";
    
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      sslInfo: {
        protocol,
        isSecure: protocol === "https",
        host,
        headers: req.headers,
        userAgent,
        isMobile: /Mobile|Android|iPhone|iPad|iPod/i.test(userAgent),
        isReplitApp: /Replit/i.test(userAgent),
        isReplitWebview: /Replit/i.test(userAgent) && /Mobile/i.test(userAgent)
      }
    });
  });

  // Add a simple text-based view fallback for low-bandwidth or compatibility situations
  app.get("/text", (req, res) => {
    res.redirect("/text/");
  });

  app.get("/text/", (req, res) => {
    const walletData = {
      address: "DGTxSEZKx5U84JCwAWfE3Lc2hYy5agBfMJ",
      balance: "1,234.56 DOGE",
      valueUSD: "$123.45 USD",
      transactions: [
        { type: "received", amount: "100 DOGE", date: "2025-03-14", from: "DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L" },
        { type: "sent", amount: "50 DOGE", date: "2025-03-13", to: "DFQc4tnCjQ8Q3bKSDgqLAs2XpNEDZ2Jja1" }
      ]
    };

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>DogeWallet - Text Mode</title>
        <style>
          body {
            font-family: monospace;
            line-height: 1.5;
            margin: 20px;
            max-width: 800px;
          }
          h1, h2 {
            color: #ba9f33;
          }
          a {
            color: #1e88e5;
            text-decoration: none;
          }
          a:hover {
            text-decoration: underline;
          }
          pre {
            background: #f5f5f5;
            padding: 10px;
            border-radius: 5px;
            white-space: pre-wrap;
          }
          .nav {
            margin-bottom: 20px;
          }
          .nav a {
            margin-right: 15px;
          }
          .transaction {
            margin: 10px 0;
            padding: 10px;
            border-left: 3px solid #ccc;
          }
          .received {
            border-left-color: #4caf50;
          }
          .sent {
            border-left-color: #f44336;
          }
        </style>
      </head>
      <body>
        <h1>DogeWallet (Text Mode)</h1>
        <p>This is a simplified text-only version of DogeWallet for compatibility and accessibility.</p>
        
        <div class="nav">
          <a href="/text/">Home</a>
          <a href="/text/send">Send</a>
          <a href="/text/receive">Receive</a>
          <a href="/text/transactions">Transactions</a>
          <a href="/text/settings">Settings</a>
          <a href="/">Switch to Full App</a>
        </div>
        
        <h2>Wallet Overview</h2>
        <pre>
Address: ${walletData.address}
Balance: ${walletData.balance} (${walletData.valueUSD})
        </pre>
        
        <h2>Recent Transactions</h2>
        ${walletData.transactions.map(tx => `
          <div class="transaction ${tx.type}">
            <strong>${tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}</strong>: ${tx.amount}<br>
            Date: ${tx.date}<br>
            ${tx.type === 'received' ? `From: ${tx.from}` : `To: ${tx.to}`}
          </div>
        `).join('')}
        
        <h2>Quick Actions</h2>
        <p>
          <a href="/text/send">Send DOGE</a> | 
          <a href="/text/receive">Receive DOGE</a> | 
          <a href="/text/transactions">View All Transactions</a>
        </p>
        
        <hr>
        <p>
          <small>DogeWallet Text Mode | <a href="/">Switch to Full App</a></small><br>
          <small>Current time: ${new Date().toLocaleString()}</small>
        </p>
      </body>
      </html>
    `;

    res.send(htmlContent);
  });

  // Text-mode send page
  app.get("/text/send", (req, res) => {
    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>DogeWallet - Send (Text Mode)</title>
        <style>
          body {
            font-family: monospace;
            line-height: 1.5;
            margin: 20px;
            max-width: 800px;
          }
          h1, h2 {
            color: #ba9f33;
          }
          a {
            color: #1e88e5;
            text-decoration: none;
          }
          a:hover {
            text-decoration: underline;
          }
          pre {
            background: #f5f5f5;
            padding: 10px;
            border-radius: 5px;
          }
          .nav {
            margin-bottom: 20px;
          }
          .nav a {
            margin-right: 15px;
          }
          form {
            margin: 20px 0;
          }
          label {
            display: block;
            margin-top: 10px;
          }
          input, textarea {
            width: 100%;
            padding: 8px;
            margin-top: 5px;
            font-family: monospace;
          }
          button {
            background: #ba9f33;
            color: white;
            border: none;
            padding: 10px 15px;
            margin-top: 15px;
            cursor: pointer;
          }
          button:hover {
            background: #a28c2d;
          }
        </style>
      </head>
      <body>
        <h1>Send DOGE (Text Mode)</h1>
        
        <div class="nav">
          <a href="/text/">Home</a>
          <a href="/text/send">Send</a>
          <a href="/text/receive">Receive</a>
          <a href="/text/transactions">Transactions</a>
          <a href="/text/settings">Settings</a>
          <a href="/">Switch to Full App</a>
        </div>
        
        <h2>Send Dogecoin</h2>
        <p>Your current balance: 1,234.56 DOGE ($123.45 USD)</p>
        
        <form action="/text/send" method="post">
          <label for="recipient">Recipient Address:</label>
          <input type="text" id="recipient" name="recipient" placeholder="e.g. DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L" required>
          
          <label for="amount">Amount (DOGE):</label>
          <input type="number" id="amount" name="amount" step="0.00000001" min="0.00000001" placeholder="e.g. 100" required>
          
          <label for="fee">Fee Rate (DOGE/KB):</label>
          <input type="number" id="fee" name="fee" value="0.01" step="0.001" min="0.001">
          
          <label for="memo">Memo (Optional):</label>
          <textarea id="memo" name="memo" rows="3" placeholder="Add an optional note about this transaction"></textarea>
          
          <button type="submit">Send Transaction</button>
        </form>
        
        <h3>Important Notes:</h3>
        <pre>
- Always double-check the recipient address
- Transaction fees are based on transaction size
- Transactions cannot be reversed once sent
- Current exchange rate: 1 DOGE = $0.10 USD
        </pre>
        
        <hr>
        <p>
          <small>DogeWallet Text Mode | <a href="/send">Switch to Full App Send Page</a></small><br>
          <small>Current time: ${new Date().toLocaleString()}</small>
        </p>
      </body>
      </html>
    `;

    res.send(htmlContent);
  });

  // Text-mode receive page
  app.get("/text/receive", (req, res) => {
    const walletData = {
      address: "DGTxSEZKx5U84JCwAWfE3Lc2hYy5agBfMJ",
    };

    const htmlContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>DogeWallet - Receive (Text Mode)</title>
        <style>
          body {
            font-family: monospace;
            line-height: 1.5;
            margin: 20px;
            max-width: 800px;
          }
          h1, h2 {
            color: #ba9f33;
          }
          a {
            color: #1e88e5;
            text-decoration: none;
          }
          a:hover {
            text-decoration: underline;
          }
          pre {
            background: #f5f5f5;
            padding: 10px;
            border-radius: 5px;
            overflow-wrap: break-word;
            word-wrap: break-word;
          }
          .address-box {
            border: 1px dashed #ccc;
            padding: 15px;
            margin: 20px 0;
            text-align: center;
            background: #f9f9f9;
            word-break: break-all;
          }
          .nav {
            margin-bottom: 20px;
          }
          .nav a {
            margin-right: 15px;
          }
          button {
            background: #ba9f33;
            color: white;
            border: none;
            padding: 10px 15px;
            margin-top: 5px;
            cursor: pointer;
          }
          button:hover {
            background: #a28c2d;
          }
        </style>
      </head>
      <body>
        <h1>Receive DOGE (Text Mode)</h1>
        
        <div class="nav">
          <a href="/text/">Home</a>
          <a href="/text/send">Send</a>
          <a href="/text/receive">Receive</a>
          <a href="/text/transactions">Transactions</a>
          <a href="/text/settings">Settings</a>
          <a href="/">Switch to Full App</a>
        </div>
        
        <h2>Your Dogecoin Address</h2>
        <p>Share this address to receive Dogecoin from others:</p>
        
        <div class="address-box">
          <strong>${walletData.address}</strong>
          <br><br>
          <button onclick="copyToClipboard('${walletData.address}')">Copy Address</button>
        </div>
        
        <h3>Creating Payment Request</h3>
        <p>You can create a payment request with a specific amount:</p>
        
        <form action="#" onsubmit="return false;">
          <label for="amount">Amount (DOGE):</label><br>
          <input type="number" id="amount" name="amount" step="0.00000001" min="0.00000001" placeholder="e.g. 100" style="padding: 8px; margin: 5px 0; width: 100%;">
          
          <label for="description">Description (Optional):</label><br>
          <input type="text" id="description" name="description" placeholder="e.g. Payment for services" style="padding: 8px; margin: 5px 0; width: 100%;">
          
          <button style="margin-top: 10px;" onclick="generatePaymentRequest()">Generate Payment Request</button>
        </form>
        
        <div id="payment-request" style="display: none; margin-top: 20px;">
          <h3>Payment Request:</h3>
          <pre id="payment-url">dogecoin:${walletData.address}?amount=100</pre>
          <button onclick="copyToClipboard(document.getElementById('payment-url').textContent)">Copy Payment URL</button>
        </div>
        
        <script>
          function copyToClipboard(text) {
            const el = document.createElement('textarea');
            el.value = text;
            document.body.appendChild(el);
            el.select();
            document.execCommand('copy');
            document.body.removeChild(el);
            alert('Copied to clipboard: ' + text);
          }
          
          function generatePaymentRequest() {
            const amount = document.getElementById('amount').value;
            const description = document.getElementById('description').value;
            
            if (!amount) {
              alert('Please enter an amount');
              return;
            }
            
            let url = 'dogecoin:${walletData.address}?amount=' + amount;
            if (description) {
              url += '&message=' + encodeURIComponent(description);
            }
            
            document.getElementById('payment-url').textContent = url;
            document.getElementById('payment-request').style.display = 'block';
          }
        </script>
        
        <hr>
        <p>
          <small>DogeWallet Text Mode | <a href="/receive">Switch to Full App Receive Page</a></small><br>
          <small>Current time: ${new Date().toLocaleString()}</small>
        </p>
      </body>
      </html>
    `;

    res.send(htmlContent);
  });

  // Route to determine if the server is available from a Replit webview
  app.get("/replit-check", (req, res) => {
    const userAgent = req.headers["user-agent"] || "";
    const isReplitApp = userAgent.includes("Replit");
    const isMobile = /Mobile|Android|iPhone|iPad|iPod/i.test(userAgent);
    const isReplitWebview = isReplitApp && isMobile;
    
    res.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      server: "DogeWallet",
      environment: process.env.NODE_ENV,
      userAgent,
      isReplitApp,
      isReplitWebview,
      protocol: req.protocol,
      headers: req.headers
    });
  });
  
  // Route to serve the SSL check page
  app.get("/ssl-check", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public/ssl-check.html"));
  });

  // Add convenience routes for static test files
  app.get("/test", (req, res) => {
    res.redirect("/test.html");
  });
  
  app.get("/test.html", (req, res) => {
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>DogeWallet API Test</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          body { font-family: sans-serif; margin: 20px; }
          button { margin: 5px; padding: 10px; }
          pre { background: #f1f1f1; padding: 10px; overflow: auto; }
        </style>
      </head>
      <body>
        <h1>DogeWallet API Test</h1>
        <button onclick="testHealth()">Test Health API</button>
        <button onclick="testSSLCheck()">Test SSL Check API</button>
        <button onclick="testReplitCheck()">Test Replit Check</button>
        <button onclick="testReactApp()">Test React App</button>
        <hr>
        <pre id="result">Results will appear here...</pre>
        
        <script>
          async function testHealth() {
            try {
              const res = await fetch('/api/health');
              const data = await res.json();
              document.getElementById('result').textContent = JSON.stringify(data, null, 2);
            } catch (err) {
              document.getElementById('result').textContent = 'Error: ' + err.message;
            }
          }
          
          async function testSSLCheck() {
            try {
              const res = await fetch('/api/ssl-check');
              const data = await res.json();
              document.getElementById('result').textContent = JSON.stringify(data, null, 2);
            } catch (err) {
              document.getElementById('result').textContent = 'Error: ' + err.message;
            }
          }
          
          async function testReplitCheck() {
            try {
              const res = await fetch('/replit-check');
              const data = await res.json();
              document.getElementById('result').textContent = JSON.stringify(data, null, 2);
            } catch (err) {
              document.getElementById('result').textContent = 'Error: ' + err.message;
            }
          }
          
          async function testReactApp() {
            try {
              const res = await fetch('/');
              const html = await res.text();
              const isReact = html.includes('react') || html.includes('React');
              document.getElementById('result').textContent = 
                'React App Test: ' + (isReact ? 'Detected React' : 'No React detected') + 
                '\n\nStatus: ' + res.status + ' ' + res.statusText +
                '\n\nFirst 500 chars of response:\n' + html.substring(0, 500);
            } catch (err) {
              document.getElementById('result').textContent = 'Error: ' + err.message;
            }
          }
        </script>
      </body>
      </html>
    `;
    
    res.send(html);
  });

  return server;
}