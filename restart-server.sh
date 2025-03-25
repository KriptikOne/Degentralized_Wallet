#!/bin/bash

echo "Stopping any running Node.js servers..."
pkill -f "node" || true

echo "Killing any processes using port 3000..."
kill $(lsof -t -i:3000) 2>/dev/null || true

echo "Cleaning up /tmp/*.sock files..."
rm -f /tmp/*.sock 2>/dev/null

echo "Waiting a moment for everything to terminate..."
sleep 3

echo "Server processes killed and ports released."
echo "You can now restart the workflow."