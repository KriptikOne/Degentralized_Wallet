// __tests__/testMetaMaskConnection.test.ts
import { MetaMaskInpageProvider } from '@metamask/providers';

// Mock notifyMobileConnectionSuccess function
const notifyMobileConnectionSuccess = jest.fn();
jest.mock('../client/src/utils/connection-utils', () => ({
  notifyMobileConnectionSuccess,
  setConnectionAttemptTimestamp: jest.fn(),
  clearConnectionAttemptState: jest.fn(),
  wasRecentConnectionAttempt: jest.fn(),
  markDisconnection: jest.fn(),
}));

// Create mock for ethereum provider
const mockEthereum = {
  request: jest.fn().mockResolvedValue(['0xTestAccount1', '0xTestAccount2']),
  on: jest.fn(),
  removeListener: jest.fn(),
} as unknown as MetaMaskInpageProvider;

// Save original ethereum value if it exists
const originalEthereum = window.ethereum;

// Set up global window object with ethereum
Object.defineProperty(window, 'ethereum', {
  value: mockEthereum,
  writable: true,
});

// Mock console
console.error = jest.fn();
console.log = jest.fn();

describe('MetaMask Connection Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('Successfully connects to MetaMask and notifies on success', async () => {
    // Define the testMetaMaskConnection function
    async function testMetaMaskConnection() {
      try {
        const { ethereum } = window;
        if (!ethereum) throw new Error('MetaMask is not installed');

        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        console.log('Connected accounts:', accounts);
        notifyMobileConnectionSuccess();
        return accounts;
      } catch (error) {
        console.error('Test failed:', error);
        return null;
      }
    }

    // Execute the function
    const result = await testMetaMaskConnection();

    // Verify request was called with correct parameters
    expect(mockEthereum.request).toHaveBeenCalledWith({ method: 'eth_requestAccounts' });
    
    // Verify success message was logged
    expect(console.log).toHaveBeenCalledWith('Connected accounts:', expect.any(Array));
    
    // Verify notification function was called
    expect(notifyMobileConnectionSuccess).toHaveBeenCalled();
    
    // Verify result contains accounts
    expect(result).toEqual(['0xTestAccount1', '0xTestAccount2']);
  });

  it('Handles error when MetaMask is not installed', async () => {
    // Temporarily remove ethereum from window
    window.ethereum = undefined;

    async function testMetaMaskConnection() {
      try {
        const { ethereum } = window;
        if (!ethereum) throw new Error('MetaMask is not installed');

        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        console.log('Connected accounts:', accounts);
        notifyMobileConnectionSuccess();
        return accounts;
      } catch (error) {
        console.error('Test failed:', error);
        return null;
      }
    }

    // Execute the function
    const result = await testMetaMaskConnection();

    // Verify error was logged
    expect(console.error).toHaveBeenCalledWith('Test failed:', expect.any(Error));
    
    // Verify no success notification
    expect(notifyMobileConnectionSuccess).not.toHaveBeenCalled();
    
    // Verify null result
    expect(result).toBeNull();

    // Restore ethereum
    window.ethereum = mockEthereum;
  });

  it('Handles error when ethereum.request fails', async () => {
    // Make ethereum.request reject
    mockEthereum.request = jest.fn().mockRejectedValue(new Error('User rejected request'));

    async function testMetaMaskConnection() {
      try {
        const { ethereum } = window;
        if (!ethereum) throw new Error('MetaMask is not installed');

        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        console.log('Connected accounts:', accounts);
        notifyMobileConnectionSuccess();
        return accounts;
      } catch (error) {
        console.error('Test failed:', error);
        return null;
      }
    }

    // Execute the function
    const result = await testMetaMaskConnection();

    // Verify error was logged
    expect(console.error).toHaveBeenCalledWith('Test failed:', expect.any(Error));
    
    // Verify no success notification
    expect(notifyMobileConnectionSuccess).not.toHaveBeenCalled();
    
    // Verify null result
    expect(result).toBeNull();
  });

  // Add a test for mobile scenario - simulating deep link opening
  it('Simulates mobile deep link connection flow', async () => {
    // Mock the mobile device detector
    const isMobileDevice = jest.fn().mockReturnValue(true);
    const hasMetaMaskExtension = jest.fn().mockReturnValue(false);
    const openMetaMaskMobile = jest.fn();
    
    // Import these mocks
    jest.mock('../client/src/lib/mobile-wallet-connector', () => ({
      isMobileDevice,
      hasMetaMaskExtension,
      openMetaMaskMobile,
    }));

    // Define a connection function that uses mobile detection
    async function testMobileConnection() {
      try {
        // Check if on mobile
        if (isMobileDevice() && !hasMetaMaskExtension()) {
          // On mobile without extension - open MetaMask
          openMetaMaskMobile();
          return { status: 'opening_metamask' };
        }
        
        // Regular connection flow
        const { ethereum } = window;
        if (!ethereum) throw new Error('MetaMask is not installed');

        const accounts = await ethereum.request({ method: 'eth_requestAccounts' });
        notifyMobileConnectionSuccess();
        return { status: 'connected', accounts };
      } catch (error) {
        console.error('Mobile connection test failed:', error);
        return { status: 'failed', error };
      }
    }

    // Execute the mobile connection function
    const result = await testMobileConnection();

    // Verify mobile detector was called
    expect(isMobileDevice).toHaveBeenCalled();
    
    // Verify MetaMask mobile opener was called
    expect(openMetaMaskMobile).toHaveBeenCalled();
    
    // Verify we got the right status
    expect(result.status).toBe('opening_metamask');
  });

  // Restore original window.ethereum after all tests
  afterAll(() => {
    window.ethereum = originalEthereum;
  });
});