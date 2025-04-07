#!/bin/bash
# Run the tests for the Dogecoin wallet application

# Set Node options for ES modules
export NODE_OPTIONS=--experimental-vm-modules

echo "========================================="
echo "Running Developer Fee Tests (send.test.tsx)"
echo "========================================="
npx jest __tests__/send.test.tsx

echo "========================================="
echo "Running MetaMask Connection Tests (testMetaMaskConnection.test.ts)"
echo "========================================="
npx jest __tests__/testMetaMaskConnection.test.ts

echo "========================================="
echo "All Tests Complete!"
echo "========================================="
