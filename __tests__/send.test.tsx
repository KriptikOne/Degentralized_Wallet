// __tests__/send.test.tsx
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { act } from 'react-dom/test-utils';
import Send from '../client/src/pages/send';
import { snapService } from '../client/src/lib/snap-service';
import { useWallet } from '../client/src/contexts/wallet-context';
import { useToast } from '../client/src/hooks/use-toast';
import { secureStorage } from '../client/src/lib/secure-storage';

// Mock DEV_FEE_CONFIG to ensure it's properly passed
jest.mock('../client/src/lib/developer-fee-config', () => ({
  DEV_FEE_CONFIG: {
    addresses: ['DBs4WcRE7eysKwRxHNX88XZVCQ9M6QSUSz'],
    percentages: [0.01],
    dustThreshold: 100,
  },
}));

// Mock external dependencies
jest.mock('../client/src/lib/snap-service', () => ({
  snapService: {
    sendTransaction: jest.fn().mockResolvedValue('txid_mock_987654321'),
    getAddress: jest.fn().mockResolvedValue('DTestSender987654321'),
  },
}));

jest.mock('../client/src/contexts/wallet-context', () => ({
  useWallet: jest.fn(() => ({
    balance: '15.0', // Mock balance in DOGE
    address: 'DTestSender987654321',
    isLoading: false,
    refreshWalletData: jest.fn(),
  })),
}));

// Mock toast
jest.mock('../client/src/hooks/use-toast', () => {
  const mockToast = jest.fn();
  return {
    useToast: jest.fn(() => ({
      toast: mockToast,
    })),
  };
});

jest.mock('../client/src/lib/secure-storage', () => ({
  secureStorage: {
    getCurrentWallet: jest.fn().mockReturnValue('wallet_id_mock'),
    getWallets: jest.fn().mockReturnValue([
      { id: 'wallet_id_mock', address: 'DTestSender987654321' },
    ]),
  },
}));

// Mock navigation
jest.mock('wouter', () => ({
  useLocation: () => [null, jest.fn()],
}));

// Mock fetch for exchange rate
global.fetch = jest.fn(() =>
  Promise.resolve({
    json: () => Promise.resolve({ rate: 0.15, source: 'test' }),
    ok: true,
  })
) as jest.Mock;

describe('Send Component and Developer Fee Integration', () => {
  // Reset mocks before each test to avoid interference
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: jest.fn(() => null),
        setItem: jest.fn(),
        removeItem: jest.fn(),
      },
      writable: true,
    });
  });

  /** Test 1: Check if the Send component renders correctly */
  it('renders the Send component with initial UI elements', async () => {
    render(<Send />);

    // Wait for component to load
    await waitFor(() => {
      expect(screen.getByText(/Send Doge/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/Paste wallet address/i)).toBeInTheDocument();
      expect(screen.getByText(/Available/i)).toBeInTheDocument();
    });
  });

  /** Test 2: Simulate a successful transaction with developer fees */
  it('sends a transaction successfully with developer fees', async () => {
    render(<Send />);
    
    // Wait for component to load
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Paste wallet address/i)).toBeInTheDocument();
    });

    // Simulate entering a recipient address
    const recipientInput = screen.getByPlaceholderText(/Paste wallet address/i);
    fireEvent.change(recipientInput, { target: { value: 'DTestRecipient987' } });

    // Get the amount input (using a more specific selector if needed)
    const amountInputs = screen.getAllByRole('textbox');
    const amountInput = amountInputs.find(input => 
      input.className.includes('text-5xl') || 
      input.getAttribute('name') === 'amount'
    );
    
    // Simulate entering an amount
    if (amountInput) {
      fireEvent.change(amountInput, { target: { value: '2.5' } });
    }

    // Simulate clicking the send button
    const sendButton = screen.getByRole('button', { name: /Next/i });
    
    await act(async () => {
      fireEvent.click(sendButton);
      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    // Verify snapService.sendTransaction was called with correct parameters including DEV_FEE_CONFIG
    await waitFor(() => {
      expect(snapService.sendTransaction).toHaveBeenCalledWith(
        'DTestRecipient987',
        250000000, // 2.5 DOGE converted to satoshis
        0, // Default address index
        expect.any(Object) // Developer fee configuration
      );
    });

    // Verify toast was called with success message
    expect(useToast().toast).toHaveBeenCalled();
  });

  /** Test 3: Make sure developer fees are calculated correctly */
  it('calculates developer fees correctly', async () => {
    render(<Send />);
    
    // Wait for component to load
    await waitFor(() => {
      expect(screen.getByTestId('send-component')).toBeInTheDocument();
    });

    // Access the component's internal functions using the exposed method
    const sendComponent = screen.getByTestId('send-component');
    const calculateDevFees = sendComponent.calculateDevFees;
    
    // Test with various amounts
    // 1. Test with 1 DOGE (100,000,000 satoshis)
    const result1 = calculateDevFees(100000000);
    // With 1% fee, should be 1,000,000 satoshis (0.01 DOGE)
    expect(result1.fees[0]).toBe(1000000);
    expect(result1.totalFees).toBe(1000000);
    
    // 2. Test with 10 DOGE
    const result2 = calculateDevFees(1000000000);
    // With 1% fee, should be 10,000,000 satoshis (0.1 DOGE)
    expect(result2.fees[0]).toBe(10000000);
    expect(result2.totalFees).toBe(10000000);
  });

  /** Test 4: Verify dust threshold is respected */
  it('respects dust threshold for very small transactions', async () => {
    render(<Send />);
    
    // Wait for component to load
    await waitFor(() => {
      expect(screen.getByTestId('send-component')).toBeInTheDocument();
    });

    // Access the component's internal functions
    const sendComponent = screen.getByTestId('send-component');
    const calculateDevFees = sendComponent.calculateDevFees;
    
    // Test with a small amount - 10,000 satoshis (0.0001 DOGE)
    // With 1% fee, would be 100 satoshis, equal to the dust threshold
    const result1 = calculateDevFees(10000);
    // Should be exactly 100 satoshis (1% of 10000)
    expect(result1.fees[0]).toBe(100);
    expect(result1.totalFees).toBe(100);
    
    // Test with a very small amount - 1000 satoshis (0.00001 DOGE)
    // With 1% fee, would be 10 satoshis, which is below the dust threshold of 100
    const result2 = calculateDevFees(1000);
    // Should be raised to the dust threshold of 100 satoshis
    expect(result2.fees[0]).toBe(100);
    expect(result2.totalFees).toBe(100);
    
    // Test with an extremely small amount - 10 satoshis (0.0000001 DOGE)
    // With 1% fee, would be 0.1 satoshi (rounds to 0), which is below dust threshold
    const result3 = calculateDevFees(10);
    // Should be 0 since the calculated fee rounds to 0 (we don't apply dust threshold to zero fees)
    expect(result3.fees[0]).toBe(0);
    expect(result3.totalFees).toBe(0);
  });
});