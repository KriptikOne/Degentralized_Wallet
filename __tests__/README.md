# Degentralized Wallet Test Suite

This directory contains test suites for the Dogecoin Wallet application. These tests validate the core functionality of the wallet, focusing on two key areas:

1. **Developer Fee Implementation**
2. **MetaMask Connection & Mobile Wallet Handling**

## Test Files

- **send.test.tsx**: Tests the developer fee implementation in the Send component
- **testMetaMaskConnection.test.tsx**: Tests connection to MetaMask and mobile wallet handling
- **setupTests.js**: Sets up the testing environment and mocks required globals

## How to Run Tests

```bash
# Run all tests
bash run-tests.sh

# Run specific test suites
NODE_OPTIONS=--experimental-vm-modules npx jest __tests__/send.test.tsx
NODE_OPTIONS=--experimental-vm-modules npx jest __tests__/testMetaMaskConnection.test.tsx
```

## Developer Fee Tests

The developer fee tests validate:

1. Component renders correctly with the expected UI elements
2. Developer fees are added to transactions when sending DOGE
3. Fee calculations work properly for different amounts
4. Dust thresholds are respected to prevent creating dust outputs

The test mocks:
- SnapService for transaction communication
- Wallet context for balance access
- Toast notifications
- Secure storage for wallet access

## MetaMask Connection Tests

The MetaMask connection tests validate:

1. Successful connection to MetaMask
2. Error handling when MetaMask is not installed
3. Error handling when the user rejects connection requests
4. Mobile device detection and deep linking

These tests specifically focus on our connection event handling, which is crucial for the mobile connection experience.

## Type Definitions

Note that there may be TypeScript errors in the test files due to the technique used to expose internal component methods for testing. These errors don't affect test execution and are a limitation of the current implementation approach.

## Future Test Improvements

1. Add tests for other transaction types (Doginals, DRC-20, DUNES)
2. Expand mobile connection tests with more edge cases
3. Add end-to-end tests for complete transaction flows
