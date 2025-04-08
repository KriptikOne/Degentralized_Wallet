// __tests__/send.test.tsx

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { act } from 'react-test-renderer';
import Send from '../path/to/send.tsx'; // Update with the correct path to send.tsx
import { snapService } from '../path/to/snap-service.ts'; // Update with the correct path to snap-service.ts
import { useWallet } from '../path/to/wallet-context.ts'; // Update with the correct path
import { useToast } from '../path/to/use-toast.ts'; // Update with the correct path
import { secureStorage } from '../path/to/secure-storage.ts'; // Update with the correct path

// Mock external dependencies
jest.mock('../path/to/snap-service.ts', () => ({
  snapService: {
    sendTransaction: jest.fn().mockResolvedValue('txid_mock_987654321'),
    getAddress: jest.fn().mockResolvedValue('DTestSender987654321'),
  },
}));

jest.mock('../path/to/wallet-context.ts', () => ({
  useWallet: jest.fn(() => ({
    balance: '15.0', // Mock balance in DOGE
    isLoading: false,
  })),
}));

jest.mock('../path/to/use-toast.ts', () => ({
  useToast: jest.fn(() => ({
    toast: jest.fn(),
  })),
}));

jest.mock('../path/to/secure-storage.ts', () => ({
  secureStorage: {
    getCurrentWallet: jest.fn().mockReturnValue('wallet_id_mock'),
    getWallets: jest.fn().mockReturnValue([
      { id: 'wallet_id_mock', address: 'DTestSender987654321' },
    ]),
  },
}));

// Mock navigation (assuming you're using wouter or similar)
jest.mock('wouter', () => ({
  useLocation: () => [null, jest.fn()],
}));

describe('Send Component and Snap Service Integration', () => {
  // Reset mocks before each test to avoid interference
  beforeEach(() => {
    jest.clearAllMocks();
  });

  /** Test 1: Check if the Send component renders correctly */
  it('renders the Send component with initial UI elements', () => {
    render(<Send />);
    expect(screen.getByText('Send Doge')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Paste wallet address')).toBeInTheDocument();
    expect(screen.getByText('Available: Ð15.0')).toBeInTheDocument(); // Matches mocked balance
  });

  /** Test 2: Simulate a successful transaction */
  it('sends a transaction successfully with valid inputs', async () => {
    const { toast } = useToast();
    const [_, navigate] = useLocation();

    render(<Send />);

    // Simulate entering a recipient address
    const recipientInput = screen.getByPlaceholderText('Paste wallet address');
    fireEvent.change(recipientInput, { target: { value: 'DTestRecipient987' } });

    // Simulate entering an amount
    const amountInput = screen.getByRole('textbox', { name: /amount/i });
    fireEvent.change(amountInput, { target: { value: '2.5' } });

    // Simulate clicking the send button
    const sendButton = screen.getByRole('button', { name: /Next/i });
    await act(async () => {
      fireEvent.click(sendButton);
    });

    // Wait for the asynchronous transaction call and verify it
    await waitFor(() => {
      expect(snapService.sendTransaction).toHaveBeenCalledWith(
        'DTestRecipient987',
        250000000, // Assuming DOGE is converted to 8 decimals (2.5 * 10^8)
        expect.any(Object) // Options object, adjust as per your snap-service.ts
      );
    });

    // Verify success toast
    expect(toast).toHaveBeenCalledWith({
      title: 'Transaction sent',
      description: '2.5 DOGE has been sent to DTestRecipient987',
    });

    // Verify navigation to home
    expect(navigate).toHaveBeenCalledWith('/');
  });

  /** Test 3: Handle insufficient balance */
  it('prevents transaction when balance is insufficient', async () => {
    const { toast } = useToast();

    // Override wallet balance to be insufficient
    useWallet.mockReturnValueOnce({ balance: '1.0', isLoading: false });

    render(<Send />);

    // Enter an amount greater than balance
    const amountInput = screen.getByRole('textbox', { name: /amount/i });
    fireEvent.change(amountInput, { target: { value: '2.0' } });

    // Enter recipient
    const recipientInput = screen.getByPlaceholderText('Paste wallet address');
    fireEvent.change(recipientInput, { target: { value: 'DTestRecipient987' } });

    // Click send button
    const sendButton = screen.getByRole('button', { name: /Next/i });
    await act(async () => {
      fireEvent.click(sendButton);
    });

    // Verify no transaction was sent
    expect(snapService.sendTransaction).not.toHaveBeenCalled();

    // Verify error toast
    expect(toast).toHaveBeenCalledWith({
      title: 'Insufficient balance',
      description: 'You do not have enough balance to complete this transaction.',
      variant: 'destructive',
    });
  });

  /** Test 4: Handle invalid input */
  it('blocks transaction with invalid amount', async () => {
    const { toast } = useToast();

    render(<Send />);

    // Enter an invalid (negative) amount
    const amountInput = screen.getByRole('textbox', { name: /amount/i });
    fireEvent.change(amountInput, { target: { value: '-1.0' } });

    // Enter recipient
    const recipientInput = screen.getByPlaceholderText('Paste wallet address');
    fireEvent.change(recipientInput, { target: { value: 'DTestRecipient987' } });

    // Click send button
    const sendButton = screen.getByRole('button', { name: /Next/i });
    await act(async () => {
      fireEvent.click(sendButton);
    });

    // Verify no transaction was sent
    expect(snapService.sendTransaction).not.toHaveBeenCalled();

    // Verify invalid input toast
    expect(toast).toHaveBeenCalledWith({
      title: 'Invalid input',
      description: 'Please enter a valid recipient address and amount',
      variant: 'destructive',
    });
  });
});