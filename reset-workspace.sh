
#!/bin/bash

echo "🧹 Cleaning up working directory..."

# 1. Backup current state (optional)
echo "📦 Creating backup of current state..."
mkdir -p ./backups/pre-reset
cp -r ./* ./backups/pre-reset/ 2>/dev/null

# 2. Clone fresh copy from GitHub repository
echo "🔄 Cloning fresh repository copy..."
mkdir -p ./temp_repo
cd ./temp_repo

# Get GitHub authentication (this will prompt for credentials if needed)
git config --global credential.helper store
git credential-cache exit

# Clone the repository (replace with your actual repository URL)
echo "🔄 Cloning repository..."
git clone https://github.com/GreatApe42069/Degentralized_Wallet_temp_auth_test.git ./fresh_repo

# 3. Replace working directory with fresh clone
if [ -d "./fresh_repo" ]; then
  echo "✅ Repository successfully cloned"
  
  # Go back to main directory
  cd ..
  
  # Get a list of files to keep (don't delete)
  keep_files=".git .replit replit.nix backups node_modules .config"
  
  # First, create a temporary directory for files we want to keep
  mkdir -p ./temp_keep
  for file in $keep_files; do
    if [ -e "$file" ]; then
      cp -r "$file" ./temp_keep/
    fi
  done
  
  # Delete everything except the temporary directory
  find . -mindepth 1 -maxdepth 1 -not -name "temp_keep" -not -name "temp_repo" -exec rm -rf {} \;
  
  # Copy back the files we want to keep
  cp -r ./temp_keep/* ./
  rm -rf ./temp_keep
  
  # Copy files from fresh repository
  cp -r ./temp_repo/fresh_repo/* ./
  
  # Clean up temporary repository
  rm -rf ./temp_repo
  
  echo "✅ Repository state restored successfully!"
  echo "Run 'npm install' to reinstall dependencies if needed."
else
  echo "❌ Failed to clone repository. Please check your internet connection and GitHub credentials."
  cd ..
  rm -rf ./temp_repo
fi
