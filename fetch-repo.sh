
#!/bin/bash

echo "🧹 Cleaning up working directory..."

# Create a backup directory if it doesn't exist
mkdir -p ./backups/pre-reset-$(date +%Y%m%d_%H%M%S)

# Backup important files that should be preserved
echo "📦 Backing up essential files..."
if [ -f .replit ]; then
  cp .replit ./backups/pre-reset-$(date +%Y%m%d_%H%M%S)/ 2>/dev/null
fi
if [ -f replit.nix ]; then
  cp replit.nix ./backups/pre-reset-$(date +%Y%m%d_%H%M%S)/ 2>/dev/null
fi

# Clone the fresh repository
echo "🔄 Cloning repository from GitHub..."
REPO_URL="https://github.com/GreatApe42069/Degentralized_Wallet.git"
TEMP_DIR="./temp_repo"

# Remove temp directory if it exists
if [ -d "$TEMP_DIR" ]; then
  rm -rf "$TEMP_DIR"
fi

# Clone the repository to a temporary directory
git clone "$REPO_URL" "$TEMP_DIR"

if [ -d "$TEMP_DIR" ]; then
  echo "✅ Repository successfully cloned"
  
  # List of files/directories to preserve
  PRESERVE=".git .replit replit.nix .config node_modules"
  
  # Create temporary directory for preserving files
  mkdir -p ./temp_preserve
  
  # Move files to preserve to temporary directory
  for item in $PRESERVE; do
    if [ -e "$item" ]; then
      cp -r "$item" ./temp_preserve/ 2>/dev/null
    fi
  done
  
  # Clear current directory except for temp directories and backup
  find . -mindepth 1 -maxdepth 1 \
    ! -name "temp_repo" \
    ! -name "temp_preserve" \
    ! -name "backups" \
    ! -name "fetch-repo.sh" \
    -exec rm -rf {} \;
  
  # Copy preserved files back
  if [ -d "./temp_preserve" ]; then
    cp -r ./temp_preserve/* ./ 2>/dev/null
    rm -rf ./temp_preserve
  fi
  
  # Copy fresh repository files
  cp -r "$TEMP_DIR"/* ./ 2>/dev/null
  
  # Clean up
  rm -rf "$TEMP_DIR"
  
  echo "✅ Repository successfully restored!"
  echo "🚀 Run 'npm install' to reinstall dependencies if needed."
else
  echo "❌ Failed to clone repository."
fi
