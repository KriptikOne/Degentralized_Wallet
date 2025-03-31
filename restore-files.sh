#!/bin/bash

# This script restores files from the specified commit
COMMIT="c5165cfdb59b70ea6b58e257d91d2514aaefc25f"

# Get a list of client files
grep "^client" filelist.txt > client_src_files.txt

# Create directories if they don't exist
cat client_src_files.txt | xargs -I{} dirname {} | sort -u | xargs -I{} mkdir -p {}

# Restore each file
while read file; do
  echo "Restoring $file"
  git show "$COMMIT:$file" > "$file"
done < client_src_files.txt

echo "Client files restored successfully!"