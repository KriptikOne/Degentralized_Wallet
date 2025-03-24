#!/bin/bash
echo "Starting GitHub push process..."

# Configure git to increase timeout
git config --global http.postBuffer 524288000
git config --global http.lowSpeedLimit 1000
git config --global http.lowSpeedTime 300

# Add all changes
git add .

# Commit if there are changes
git diff --staged --quiet || git commit -m "Fix: Port configuration for Replit compatibility and add start script"

# Push to GitHub with verbose output
echo "Pushing to GitHub..."
git push -v origin dogewallet-ui-consistency

echo "GitHub push process completed."