import { v4 as uuidv4 } from 'uuid';
import { secureStorage } from './secure-storage';
import { TransactionNotification, NotificationStatus } from './notifications-context';

// Timer for checking transactions
let transactionCheckInterval: number | null = null;

/**
 * Check for pending transactions and update their status
 * @param updateNotification Function to update notification status
 */
export async function checkForPendingTransactions(
  updateNotification: (txid: string, status: NotificationStatus) => void
): Promise<void> {
  // Only process transactions in test or demo mode, not in live mode
  const isTestMode = localStorage.getItem('doge_test_mode') === 'true';
  const isDemoMode = localStorage.getItem('doge_demo_mode') === 'true';
  const isLiveMode = localStorage.getItem('doge_test_mode_disabled') === 'true';
  
  // Exit if we're in live mode (not in test or demo mode)
  if (!isTestMode && !isDemoMode && isLiveMode) {
    return;
  }
  
  // Get current wallet
  const currentWalletId = secureStorage.getCurrentWallet();
  if (!currentWalletId) return;
  
  // Simulate checking for confirmed transactions (in a real app, this would call an API)
  setTimeout(() => {
    // In a real implementation, this would check the blockchain
    // For demo purposes, we'll simulate some random confirmations
    if (Math.random() > 0.5) {
      // Get a list of transactions from localStorage for simulation
      const pendingTxs = JSON.parse(localStorage.getItem('pendingTransactions') || '[]');
      if (pendingTxs.length > 0) {
        // Simulate confirming the oldest transaction
        const txToConfirm = pendingTxs[0];
        updateNotification(txToConfirm, 'confirmed');
        
        // Remove from pending
        localStorage.setItem('pendingTransactions', 
          JSON.stringify(pendingTxs.slice(1)));
      }
    }
  }, 5000);
}

/**
 * Simulate a transaction confirmation for demo purposes
 * In a real app, this would be replaced with actual blockchain monitoring
 */
function simulateTransactionConfirmation(
  addNotification: (notification: Omit<TransactionNotification, 'seen'>) => void
): void {
  // Only simulate transactions in test or demo mode, not in live mode
  const isTestMode = localStorage.getItem('doge_test_mode') === 'true';
  const isDemoMode = localStorage.getItem('doge_demo_mode') === 'true';
  const isLiveMode = localStorage.getItem('doge_test_mode_disabled') === 'true';
  
  // Exit if we're in live mode (not in test or demo mode)
  if (!isTestMode && !isDemoMode && isLiveMode) {
    return;
  }
  
  // Get current wallet
  const currentWalletId = secureStorage.getCurrentWallet();
  if (!currentWalletId) return;
  
  // Randomly generate a transaction (for demo only)
  if (Math.random() > 0.8) {
    // Generate random TXID
    const txid = 'tx_' + Math.random().toString(36).substring(2, 15);
    
    // Store in pending transactions for later "confirmation"
    const pendingTxs = JSON.parse(localStorage.getItem('pendingTransactions') || '[]');
    pendingTxs.push(txid);
    localStorage.setItem('pendingTransactions', JSON.stringify(pendingTxs));
    
    // Create notification
    const notification: Omit<TransactionNotification, 'seen'> = {
      id: uuidv4(),
      address: 'DRandom' + Math.random().toString(36).substring(2, 10),
      amount: parseFloat((Math.random() * 100).toFixed(2)),
      status: 'pending',
      timestamp: Date.now(),
      txid
    };
    
    // Add notification
    addNotification(notification);
  }
}

/**
 * Fetch actual transactions from the blockchain (or API)
 * This is a placeholder for the real implementation
 */
export async function fetchActualTransactions(
  walletId: number
): Promise<any[]> {
  // This would normally call an API or blockchain explorer
  // For demo purposes, we'll return mock data
  return [];
}

/**
 * Start monitoring for transactions
 * @param addNotification Function to add new notifications
 * @param updateNotification Function to update notification status
 */
export function startTransactionMonitoring(
  addNotification: (notification: Omit<TransactionNotification, 'seen'>) => void,
  updateNotification: (txid: string, status: NotificationStatus) => void
): void {
  // Stop any existing monitoring
  stopTransactionMonitoring();
  
  // Get current mode status
  const isTestMode = localStorage.getItem('doge_test_mode') === 'true';
  const isDemoMode = localStorage.getItem('doge_demo_mode') === 'true';
  const isLiveMode = localStorage.getItem('doge_test_mode_disabled') === 'true';
  
  // In live mode, only set up monitoring if we have a connected wallet
  // This prevents the simulation of transactions in live mode
  if (!isTestMode && !isDemoMode && isLiveMode) {
    // For now, we don't do anything in live mode since we need a real connection to the blockchain
    // We'll add real transaction monitoring here once we have actual blockchain integration
    console.log("Live mode active - simulated transactions disabled");
    return;
  }
  
  // In test/demo mode, check for pending transactions immediately
  checkForPendingTransactions(updateNotification);
  
  // Set up regular checking for test/demo mode
  const checkInterval = 30000; // 30 seconds
  transactionCheckInterval = window.setInterval(() => {
    // Check for pending transaction confirmations
    checkForPendingTransactions(updateNotification);
    
    // Simulate new incoming transactions (for demo/test only)
    simulateTransactionConfirmation(addNotification);
  }, checkInterval);
}

/**
 * Stop transaction monitoring
 */
export function stopTransactionMonitoring(): void {
  if (transactionCheckInterval !== null) {
    clearInterval(transactionCheckInterval);
    transactionCheckInterval = null;
  }
}