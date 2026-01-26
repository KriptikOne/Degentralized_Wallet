#!/bin/bash

# Branch Setup Script for Degentralized Wallet
# This script helps set up the multi-branch strategy

set -e

echo "=========================================="
echo "Degentralized Wallet - Branch Setup"
echo "=========================================="
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if we're in a git repository
if ! git rev-parse --git-dir > /dev/null 2>&1; then
    echo -e "${RED}Error: Not in a git repository${NC}"
    exit 1
fi

# Get current branch
CURRENT_BRANCH=$(git branch --show-current)
echo -e "${GREEN}Current branch: ${CURRENT_BRANCH}${NC}"
echo ""

# Function to create branch if it doesn't exist
create_branch() {
    local branch_name=$1
    local base_branch=${2:-main}
    
    if git show-ref --verify --quiet refs/heads/$branch_name; then
        echo -e "${YELLOW}Branch '$branch_name' already exists locally${NC}"
    else
        echo -e "${GREEN}Creating branch '$branch_name' from '$base_branch'${NC}"
        git checkout -b $branch_name $base_branch
        echo -e "${GREEN}✓ Branch '$branch_name' created${NC}"
    fi
    
    # Check if branch exists on remote
    if git ls-remote --heads origin $branch_name | grep -q $branch_name; then
        echo -e "${YELLOW}Branch '$branch_name' already exists on remote${NC}"
    else
        echo -e "${GREEN}Pushing '$branch_name' to remote${NC}"
        git push -u origin $branch_name
        echo -e "${GREEN}✓ Branch '$branch_name' pushed to remote${NC}"
    fi
}

# Main menu
echo "Select an option:"
echo "1) Create all branches (android, chrome-extension)"
echo "2) Create android branch only"
echo "3) Create chrome-extension branch only"
echo "4) Setup Android platform (Capacitor)"
echo "5) Setup Chrome extension manifest"
echo "6) Show branch status"
echo "7) Exit"
echo ""
read -p "Enter choice [1-7]: " choice

case $choice in
    1)
        echo ""
        echo "Creating all platform branches..."
        echo ""
        
        # Ensure we're on main
        if [ "$CURRENT_BRANCH" != "main" ]; then
            echo -e "${YELLOW}Switching to main branch first${NC}"
            git checkout main
        fi
        
        # Create android branch
        create_branch "android" "main"
        echo ""
        
        # Create chrome-extension branch
        create_branch "chrome-extension" "main"
        echo ""
        
        echo -e "${GREEN}✓ All branches created successfully!${NC}"
        echo ""
        echo "Next steps:"
        echo "1. Setup Android platform: ./setup-branches.sh (option 4)"
        echo "2. Setup Chrome extension: ./setup-branches.sh (option 5)"
        ;;
        
    2)
        echo ""
        echo "Creating android branch..."
        echo ""
        
        if [ "$CURRENT_BRANCH" != "main" ]; then
            git checkout main
        fi
        
        create_branch "android" "main"
        echo ""
        echo -e "${GREEN}✓ Android branch created!${NC}"
        echo ""
        echo "Next step: Run option 4 to setup Android platform"
        ;;
        
    3)
        echo ""
        echo "Creating chrome-extension branch..."
        echo ""
        
        if [ "$CURRENT_BRANCH" != "main" ]; then
            git checkout main
        fi
        
        create_branch "chrome-extension" "main"
        echo ""
        echo -e "${GREEN}✓ Chrome extension branch created!${NC}"
        echo ""
        echo "Next step: Run option 5 to setup extension manifest"
        ;;
        
    4)
        echo ""
        echo "Setting up Android platform with Capacitor..."
        echo ""
        
        # Check if android branch exists
        if ! git show-ref --verify --quiet refs/heads/android; then
            echo -e "${RED}Error: android branch doesn't exist. Create it first (option 2)${NC}"
            exit 1
        fi
        
        # Switch to android branch
        git checkout android
        
        # Check if Capacitor is installed
        if ! command -v cap &> /dev/null; then
            echo "Installing Capacitor globally..."
            npm install -g @capacitor/cli
        fi
        
        # Check if Capacitor dependencies are installed
        echo "Installing Capacitor dependencies..."
        npm install @capacitor/core @capacitor/cli @capacitor/android
        
        # Initialize Capacitor if not already done
        if [ ! -f "capacitor.config.json" ]; then
            echo "Initializing Capacitor..."
            npx cap init "Degentralized Wallet" "com.degentralized.wallet" --web-dir=dist
        else
            echo -e "${YELLOW}Capacitor already initialized${NC}"
        fi
        
        # Add Android platform if not already added
        if [ ! -d "android" ]; then
            echo "Adding Android platform..."
            npx cap add android
        else
            echo -e "${YELLOW}Android platform already added${NC}"
        fi
        
        # Build web assets
        echo "Building web assets..."
        npm run build
        
        # Sync with Android
        echo "Syncing with Android platform..."
        npx cap sync android
        
        # Commit changes
        echo "Committing Android platform..."
        git add android/ capacitor.config.json capacitor.config.ts package.json package-lock.json
        git commit -m "chore: initialize Android platform with Capacitor" || echo "No changes to commit"
        
        echo ""
        echo -e "${GREEN}✓ Android platform setup complete!${NC}"
        echo ""
        echo "Android platform is now ready at: ./android/"
        echo "To build: cd android && ./gradlew assembleDebug"
        ;;
        
    5)
        echo ""
        echo "Setting up Chrome extension manifest..."
        echo ""
        
        # Check if chrome-extension branch exists
        if ! git show-ref --verify --quiet refs/heads/chrome-extension; then
            echo -e "${RED}Error: chrome-extension branch doesn't exist. Create it first (option 3)${NC}"
            exit 1
        fi
        
        # Switch to chrome-extension branch
        git checkout chrome-extension
        
        # Build web assets if needed
        if [ ! -d "dist" ]; then
            echo "Building web assets..."
            npm run build
        fi
        
        # Create extension manifest
        echo "Creating extension manifest..."
        cat > dist/manifest.json << 'EOF'
{
  "manifest_version": 3,
  "name": "Degentralized Wallet",
  "version": "1.0.0",
  "description": "Self-reliant Dogecoin wallet with SPV node",
  "action": {
    "default_popup": "index.html",
    "default_icon": {
      "16": "favicon.ico",
      "48": "favicon.ico",
      "128": "favicon.ico"
    }
  },
  "permissions": [
    "storage",
    "tabs"
  ],
  "host_permissions": [
    "https://*/*",
    "http://*/*"
  ],
  "content_security_policy": {
    "extension_pages": "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"
  },
  "icons": {
    "16": "favicon.ico",
    "48": "favicon.ico",
    "128": "favicon.ico"
  }
}
EOF
        
        # Commit changes
        echo "Committing extension manifest..."
        git add dist/manifest.json
        git commit -m "chore: add Chrome extension manifest v3" || echo "No changes to commit"
        
        echo ""
        echo -e "${GREEN}✓ Chrome extension manifest created!${NC}"
        echo ""
        echo "Extension is ready to package:"
        echo "  cd dist && zip -r ../degentralized-extension.zip ."
        ;;
        
    6)
        echo ""
        echo "Branch Status:"
        echo "=========================================="
        echo ""
        
        # Show all branches
        echo "Local branches:"
        git branch -vv
        echo ""
        
        echo "Remote branches:"
        git branch -r
        echo ""
        
        # Show current branch details
        echo "Current branch: $CURRENT_BRANCH"
        echo "Last commit:"
        git log -1 --oneline
        echo ""
        
        # Check for Android platform
        if [ -d "android" ]; then
            echo -e "${GREEN}✓ Android platform: EXISTS${NC}"
        else
            echo -e "${YELLOW}○ Android platform: NOT FOUND${NC}"
        fi
        
        # Check for extension manifest
        if [ -f "dist/manifest.json" ]; then
            echo -e "${GREEN}✓ Extension manifest: EXISTS${NC}"
        else
            echo -e "${YELLOW}○ Extension manifest: NOT FOUND${NC}"
        fi
        
        echo ""
        ;;
        
    7)
        echo "Exiting..."
        exit 0
        ;;
        
    *)
        echo -e "${RED}Invalid choice${NC}"
        exit 1
        ;;
esac

echo ""
echo "=========================================="
echo "Done!"
echo "=========================================="
