#!/bin/bash

# Free up ports the app might use
echo "🚀 Starting Degentralized Wallet Application..."
echo "Cleaning up existing processes..."

echo "Freeing port 3001..."
lsof -ti:3001 | xargs -r kill -9 2>/dev/null || true

echo "Freeing port 5000..."
lsof -ti:5000 | xargs -r kill -9 2>/dev/null || true

echo "Starting application server..."
PORT=3001 npm run dev