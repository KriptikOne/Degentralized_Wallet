// Simple test script for testing authentication
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static('.'));

// Serve the test HTML page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'test-auth.html'));
});

// Start the server
app.listen(PORT, () => {
  console.log(`Authentication test server running on port ${PORT}`);
  console.log(`Open your browser and navigate to http://localhost:${PORT}`);
});