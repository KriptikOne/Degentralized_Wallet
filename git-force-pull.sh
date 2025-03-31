
#!/bin/bash

echo "🔄 Fetching latest changes from GitHub repository..."
REPO_URL="https://github.com/GreatApe42069/Degentralized_Wallet.git"

# Check if git is initialized
if [ ! -d ".git" ]; then
  echo "⚠️ Git repository not initialized. Initializing..."
  git init
fi

# Check if remote exists
if ! git remote | grep -q "origin"; then
  echo "⚠️ Remote 'origin' not found. Adding remote..."
  git remote add origin "$REPO_URL"
fi

# Fetch latest changes
echo "📥 Fetching latest changes..."
git fetch origin

# Hard reset to the latest main branch
echo "⚠️ Force pulling (discarding all local changes)..."
git reset --hard origin/main

# Clean untracked files
echo "🧹 Cleaning untracked files..."
git clean -fd

echo "✅ Repository successfully updated!"
echo "🚀 Run 'npm install' to reinstall dependencies if needed."
