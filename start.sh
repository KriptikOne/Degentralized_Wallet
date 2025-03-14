#!/bin/bash

echo "🔍 Checking for processes on port 5000..."
# Force kill any processes running on port 5000 to avoid conflicts
lsof -ti:5000 | xargs -r kill -9 || true

echo "🚀 Starting DogeSeekAI application..."
npm run dev