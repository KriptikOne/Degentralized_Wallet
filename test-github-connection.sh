
#!/bin/bash

echo "Testing GitHub connection..."
echo "Current Git configuration:"
git config --list

echo "\nTrying to authenticate with GitHub..."
# This will prompt for credentials if needed
git ls-remote https://github.com/$(git config --get remote.origin.url | sed 's/.*github.com[:\/]\(.*\)\.git/\1/') HEAD

echo "\nIf you see a commit hash above, the connection is working."
echo "If you're prompted for credentials, please enter them to authenticate."
