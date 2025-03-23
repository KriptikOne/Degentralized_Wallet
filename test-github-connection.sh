
#!/bin/bash

echo "Testing GitHub connection..."
echo "Current Git configuration:"
git config --list

echo -e "\nSetting Git to use HTTPS with credential prompt:"
git config --global credential.helper store
git config --global credential.helper cache

echo -e "\nForcing Git authentication:"
# This command will force a credential prompt
git credential-cache exit
git credential reject
  
echo -e "\nAttempting to connect to GitHub with explicit credential prompt:"
# Using clone with fake repo to force auth
git clone https://github.com/GreatApe42069/Degentralized_Wallet_temp_auth_test.git 2>&1 || echo "Auth prompt should appear above"

echo -e "\nTrying to push to origin repository:"
git push --dry-run origin main

echo -e "\nIf you were not prompted for credentials, try running this command:"
echo "git push -u origin main"
