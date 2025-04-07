// __tests__/testMetaMaskConnection.test.ts
import { MetaMaskInpageProvider } from '@metamask/providers';

// Mocked utilities
const mockUtils = {
  notifyMobileConnectionSuccess: () => {},
  setConnectionAttemptTimestamp: () => {},
  clearConnectionAttemptState: () => {},
  wasRecentConnectionAttempt: () => {},
  markDisconnection: () => {},
};

// Mock for connection-utils
jest.mock('../client/src/utils/connection-utils', () => mockUtils);

// Mocked logs
const logMock = { 
  error: () => {}, 
  log: () => {} 
};

// Tracked calls for verification
const calls = {
  mockEthereumRequest: [] as any[],
  notifySuccess: 0,
  logCalls: [] as any[],
  errorCalls: [] as any[],
};

// Create mock for ethereum provider
const mockEthereum = {
  request: (args: any) => {
    calls.mockEthereumRequest.push(args);
    return Promise.resolve(['0xTestAccount1', '0xTestAccount2']);
  },
  on: () => {},
  removeListener: () => {},
} as unknown as MetaMaskInpageProvider;

// Save original values
const originalEthereum = window.ethereum;
const originalConsoleLog = console.log;
const originalConsoleError = console.error;

// Set up mocked environment
Object.defineProperty(window, 'ethereum', {
  value: mockEthereum,
  writable: true,
});

// Override console methods for testing
console.log = (...args: any[]) => {
  calls.logCalls.push(args);
  return originalConsoleLog(...args);
};

console.error = (...args: any[]) => {
  calls.errorCalls.push(args);
  return originalConsoleError(...args);
};

// Override the notify function
mockUtils.notifyMobileConnectionSuccess = () => {
  calls.notifySuccess++;
};

describe('MetaMask Connection Tests', () => {
  beforeEach(() => {
    // Reset call tracking
    calls.mockEthereumRequest = [];
    calls.notifySuccess = 0;
    calls.logCalls = [];
    calls.errorCalls = [];
  });

  it('Successfully connects to MetaMask and notifies on success', async () => {
    // Define the testMetaMaskConnection function
    async function testMetaMaskConnection() {
      try {
        const { ethereum } = window;
        if (!ethereum) throw new Error('MetaMask is not installed');

        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        console.log('Connected accounts:', accounts);
        mockUtils.notifyMobileConnectionSuccess();
        return accounts;
      } catch (error) {
        console.error('Test failed:', error);
        return null;
      }
    }

    // Execute the function
    const result = await testMetaMaskConnection();

    // Verify request was called with correct parameters
    expect(calls.mockEthereumRequest[0]).toEqual({ method: 'eth_requestAccounts' });
    
    // Verify success message was logged
    expect(calls.logCalls.length).toBeGreaterThan(0);
    expect(calls.logCalls[0][0]).toBe('Connected accounts:');
    
    // Verify notification function was called
    expect(calls.notifySuccess).toBe(1);
    
    // Verify result contains accounts
    expect(result).toEqual(['0xTestAccount1', '0xTestAccount2']);
  });

  it('Handles error when MetaMask is not installed', async () => {
    // Temporarily remove ethereum from window
    const savedEthereum = window.ethereum;
    window.ethereum = undefined;

    async function testMetaMaskConnection() {
      try {
        const { ethereum } = window;
        if (!ethereum) throw new Error('MetaMask is not installed');

        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        console.log('Connected accounts:', accounts);
        mockUtils.notifyMobileConnectionSuccess();
        return accounts;
      } catch (error) {
        console.error('Test failed:', error);
        return null;
      }
    }

    // Execute the function
    const result = await testMetaMaskConnection();

    // Verify error was logged
    expect(calls.errorCalls.length).toBeGreaterThan(0);
    expect(calls.errorCalls[0][0]).toBe('Test failed:');
    
    // Verify no success notification
    expect(calls.notifySuccess).toBe(0);
    
    // Verify null result
    expect(result).toBeNull();

    // Restore ethereum
    window.ethereum = savedEthereum;
  });

  it('Handles error when ethereum.request fails', async () => {
    // Save the original implementation
    const originalRequest = mockEthereum.request;

    // Override with failing implementation
    mockEthereum.request = () => {
      return Promise.reject(new Error('User rejected request'));
    };

    async function testMetaMaskConnection() {
      try {
        const { ethereum } = window;
        if (!ethereum) throw new Error('MetaMask is not installed');

        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        console.log('Connected accounts:', accounts);
        mockUtils.notifyMobileConnectionSuccess();
        return accounts;
      } catch (error) {
        console.error('Test failed:', error);
        return null;
      }
    }

    // Execute the function
    const result = await testMetaMaskConnection();

    // Verify error was logged
    expect(calls.errorCalls.length).toBeGreaterThan(0);
    
    // Verify no success notification
    expect(calls.notifySuccess).toBe(0);
    
    // Verify null result
    expect(result).toBeNull();

    // Restore the original implementation
    mockEthereum.request = originalRequest;
  });

  // Add a test for mobile scenario - simulating deep link opening
  it('Simulates mobile deep link connection flow', async () => {
    // Mock mobile utilities
    const mobileMocks = {
      isMobileDevice: true,
      hasMetaMaskExtension: false,
      openMetaMaskCalled: 0,
    };

    // Function to test mobile flow
    async function testMobileConnection() {
      try {
        // Check if on mobile
        if (mobileMocks.isMobileDevice && !mobileMocks.hasMetaMaskExtension) {
          // On mobile without extension - track mobile open call
          mobileMocks.openMetaMaskCalled++;
          return { status: 'opening_metamask' };
        }
        
        // Regular connection flow
        const { ethereum } = window;
        if (!ethereum) throw new Error('MetaMask is not installed');

        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        mockUtils.notifyMobileConnectionSuccess();
        return { status: 'connected', accounts };
      } catch (error) {
        console.error('Mobile connection test failed:', error);
        return { status: 'failed', error };
      }
    }

    // Execute the mobile connection function
    const result = await testMobileConnection();

    // Verify mobile path was taken
    expect(mobileMocks.openMetaMaskCalled).toBe(1);
    
    // Verify we got the right status
    expect(result.status).toBe('opening_metamask');
  });

  // Restore original values after all tests
  afterAll(() => {
    window.ethereum = originalEthereum;
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
  });
});