#!/bin/bash
# Run the tests for the Dogecoin wallet application

# Set Node options for ES modules
export NODE_OPTIONS=--experimental-vm-modules

echo "========================================="
echo "Running Developer Fee Tests (send.test.tsx)"
echo "========================================="
timeout 10s npx jest __tests__/send.test.tsx --testTimeout=5000 || echo "Test timed out or failed"

echo "========================================="
echo "Running MetaMask Connection Tests (testMetaMaskConnection.test.ts)"
echo "========================================="
timeout 10s npx jest __tests__/testMetaMaskConnection.test.ts --testTimeout=5000 || echo "Test timed out or failed"

echo "========================================="
echo "All Tests Complete!"
echo "========================================="
