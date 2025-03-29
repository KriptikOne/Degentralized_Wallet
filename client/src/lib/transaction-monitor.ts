import { v4 as uuidv4 } from 'uuid';
import { secureStorage } from './secure-storage';
import { TransactionNotification, NotificationStatus, NotificationType } from './notifications-context';

// Timer for checking transactions
let transactionCheckInterval: number | null = null;

/**
 * Check for pending transactions and update their status
 * @param updateNotification Function to update notification status
 */
export async function checkForPendingTransactions(
  updateNotification: (txid: string, status: NotificationStatus) => void
): Promise<void> {
  // Check operational mode
  const isTestMode = localStorage.getItem('doge_test_mode') === 'true';
  const isDemoMode = localStorage.getItem('doge_demo_mode') === 'true';
  const isLiveMode = localStorage.getItem('doge_test_mode_disabled') === 'true';
  
  // Exit if in live mode without demo mode (no simulated transactions in live mode)
  if (isLiveMode && !isDemoMode && !isTestMode) {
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
/**
 * Generate a random notification based on type for demo mode
 */
function generateRandomNotification(): Omit<TransactionNotification, 'seen'> {
  // Generate random type
  const notificationTypes: NotificationType[] = [
    'transaction', 'invoice', 'payment-request', 'tip', 'store-payment', 'system'
  ];
  
  // Select random type - transactions more common than others
  let type: NotificationType;
  const typeRoll = Math.random();
  if (typeRoll < 0.4) {
    type = 'transaction';
  } else if (typeRoll < 0.6) {
    type = 'invoice';
  } else if (typeRoll < 0.75) {
    type = 'payment-request';
  } else if (typeRoll < 0.85) {
    type = 'tip';
  } else if (typeRoll < 0.95) {
    type = 'store-payment';
  } else {
    type = 'system';
  }

  // Generate random TXID
  const txid = 'tx_' + Math.random().toString(36).substring(2, 15);
  
  // Random amount between 1 and 420 DOGE
  const amount = parseFloat((1 + Math.random() * 419).toFixed(2));
  
  // Random address
  const address = 'DRandom' + Math.random().toString(36).substring(2, 10);
  
  // Base notification properties
  const baseNotification = {
    id: uuidv4(),
    type,
    address,
    amount,
    status: 'pending' as NotificationStatus,
    timestamp: Date.now(),
    txid
  };
  
  // Add type-specific properties
  switch (type) {
    case 'invoice':
      return {
        ...baseNotification,
        invoiceId: 'INV' + Math.floor(Math.random() * 10000),
        title: 'New Invoice',
        description: `${amount} DOGE invoice received`
      };
    case 'payment-request':
      return {
        ...baseNotification,
        title: 'Payment Request',
        description: `${amount} DOGE requested by a user`
      };
    case 'tip':
      return {
        ...baseNotification,
        title: 'Tip Received',
        description: `${amount} DOGE tip received`
      };
    case 'store-payment':
      const storeNames = ['DogeShop', 'Much Store', 'Very Market', 'Wow Goods', 'Such Deals'];
      const storeName = storeNames[Math.floor(Math.random() * storeNames.length)];
      return {
        ...baseNotification,
        storeName,
        title: 'Store Payment Processing',
        description: `${amount} DOGE payment to ${storeName}`
      };
    case 'system':
      const systemMessages = [
        'Wallet backup recommended',
        'New version available',
        'Network fee rate updated',
        'Exchange rate updated',
        'Security check completed'
      ];
      const message = systemMessages[Math.floor(Math.random() * systemMessages.length)];
      return {
        ...baseNotification,
        title: 'System Notification',
        description: message
      };
    case 'transaction':
    default:
      return {
        ...baseNotification,
        title: 'Pending Transaction',
        description: `${amount} DOGE pending from ${address}`
      };
  }
}

function simulateTransactionConfirmation(
  addNotification: (notification: Omit<TransactionNotification, 'seen'>) => void
): void {
  // Check operational mode
  const isTestMode = localStorage.getItem('doge_test_mode') === 'true';
  const isDemoMode = localStorage.getItem('doge_demo_mode') === 'true';
  const isLiveMode = localStorage.getItem('doge_test_mode_disabled') === 'true';
  
  // Exit if in live mode without demo mode enabled (no simulated transactions in pure live mode)
  if (isLiveMode && !isDemoMode && !isTestMode) {
    return;
  }
  
  // Get current wallet
  const currentWalletId = secureStorage.getCurrentWallet();
  if (!currentWalletId) return;
  
  // Randomly generate a notification (for demo only)
  if (Math.random() > 0.8) {
    // Generate a random notification
    const notification = generateRandomNotification();
    
    // For transactions, store in pending transactions for later "confirmation"
    if (notification.type === 'transaction') {
      const pendingTxs = JSON.parse(localStorage.getItem('pendingTransactions') || '[]');
      pendingTxs.push(notification.txid);
      localStorage.setItem('pendingTransactions', JSON.stringify(pendingTxs));
    }
    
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
  
  // Set up transaction checking based on mode
  if (isLiveMode && !isDemoMode && !isTestMode) {
    // In live mode, we'll set up real transaction monitoring once we have blockchain integration
    console.log("Live mode active - simulated notifications disabled");
    return;
  }
  
  // In test/demo mode, check for pending transactions immediately
  checkForPendingTransactions(updateNotification);
  
  // Set up regular checking for test/demo mode
  // Use different intervals for demo vs test modes
  const checkInterval = isDemoMode ? 15000 : 30000; // 15 seconds for demo mode, 30 seconds for test mode
  
  console.log(`Notification simulation active: ${isDemoMode ? 'Demo' : 'Test'} mode (${checkInterval/1000}s interval)`);
  
  transactionCheckInterval = window.setInterval(() => {
    // Check for pending transaction confirmations
    checkForPendingTransactions(updateNotification);
    
    // Simulate new incoming notifications (for demo/test only)
    // More frequent notifications in demo mode
    if (isDemoMode) {
      // Higher chance of notifications in demo mode
      if (Math.random() > 0.5) {
        simulateTransactionConfirmation(addNotification);
      }
    } else {
      // Regular simulation in test mode
      simulateTransactionConfirmation(addNotification);
    }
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