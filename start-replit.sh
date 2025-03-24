#!/bin/bash
# Kill any existing Node processes
pkill -f node || true
# Wait a moment to ensure ports are released
sleep 2
# Start the application
npm run dev