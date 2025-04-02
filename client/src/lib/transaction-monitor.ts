import { v4 as uuidv4 } from 'uuid';
import { secureStorage } from './secure-storage';
import { TransactionNotification, NotificationStatus, NotificationType } from './notifications-context';

// Timer for checking transactions
let transactionCheckInterval: number | null = null;

// Flag to track if transaction monitoring is active
let isTransactionMonitoringActive = false;

// Timer for demo mode notifications
let demoNotificationInterval: number | null = null;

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
  
  // Limit the number of pending transactions to prevent too many notifications
  const pendingTxs = JSON.parse(localStorage.getItem('pendingTransactions') || '[]');
  if (pendingTxs.length > 3) {
    // If we have more than 3 pending transactions, trim the list
    localStorage.setItem('pendingTransactions', JSON.stringify(pendingTxs.slice(0, 3)));
  }
  
  // Simulate checking for confirmed transactions (in a real app, this would call an API)
  setTimeout(() => {
    // In a real implementation, this would check the blockchain
    // For demo purposes, we'll simulate some random confirmations
    if (Math.random() > 0.9) { // Significantly reduced frequency (only 10% chance)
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
  }, 30000); // Increased delay to 30 seconds
}

/**
 * Simulate a transaction confirmation for demo purposes
 * In a real app, this would be replaced with actual blockchain monitoring
 */
/**
 * Generate a random notification based on type for demo mode
 */
function generateRandomNotification(): Omit<TransactionNotification, 'seen'> {
  // Define all notification types
  const notificationTypes: NotificationType[] = [
    'transaction', 'invoice', 'payment-request', 'tip', 'store-payment', 'system'
  ];
  
  // Select random type - make all types equally common for demo purposes
  // This gives a better demonstration of all notification types
  let type: NotificationType;
  
  // In demo mode, we want to make all notification types appear
  // This ensures users can see all the different notification styles
  type = notificationTypes[Math.floor(Math.random() * notificationTypes.length)];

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
  
  // Always generate a notification in this function
  // We control frequency with the interval and probability in startTransactionMonitoring
  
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
  // If monitoring is already active, don't start again
  if (isTransactionMonitoringActive) {
    console.log("Transaction monitoring already active, not starting again");
    return;
  }
  
  // Stop any existing monitoring to be safe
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
  const checkInterval = isDemoMode ? 30000 : 120000; // 30 seconds for demo mode, 2 minutes for test mode
  
  console.log(`Notification simulation active: ${isDemoMode ? 'Demo' : 'Test'} mode (${checkInterval/1000}s interval)`);
  
  // For demo mode, create notifications with specified timing
  if (isDemoMode) {
    // Generate the first notification after a 15-second delay to demonstrate functionality
    setTimeout(() => {
      console.log("Generating initial demo notification (15-second delay)");
      simulateTransactionConfirmation(addNotification);
      
      // Store notifications we've sent to avoid repeating them
      const sentNotificationTypes = new Set<NotificationType>();
      sentNotificationTypes.add(generateRandomNotification().type);
      
      // Set up a dedicated interval specifically for demo mode to ensure consistent notifications
      // Show one notification every 45 seconds
      const notificationInterval = window.setInterval(() => {
        // If we've cycled through all notification types, don't send more
        if (sentNotificationTypes.size >= 6) {
          console.log("Demo mode - all notification types have been shown, stopping demo notifications");
          if (demoNotificationInterval) {
            window.clearInterval(demoNotificationInterval);
            demoNotificationInterval = null;
          }
          return;
        }
        
        console.log("Demo mode - generating scheduled notification (45-second interval)");
        
        // Generate a new notification and ensure we cycle through all types
        let notification = generateRandomNotification();
        
        // If we've already shown this type, keep generating until we get a new one
        // This ensures we cycle through all types
        while (sentNotificationTypes.has(notification.type) && sentNotificationTypes.size < 6) {
          notification = generateRandomNotification();
        }
        
        // Add this type to our sent list
        sentNotificationTypes.add(notification.type);
        
        // Add the notification
        addNotification(notification);
        
        console.log(`Demo mode - notification types shown: ${sentNotificationTypes.size}/6`);
      }, 45000);
      
      // Store this interval so it can be cleaned up
      demoNotificationInterval = notificationInterval;
    }, 15000);
  }
  
  // Set up the interval for checking pending transactions (confirmations)
  transactionCheckInterval = window.setInterval(() => {
    // Check for pending transaction confirmations
    checkForPendingTransactions(updateNotification);
    
    // Simulate new incoming notifications in test mode only
    // Demo mode has its own dedicated interval set above
    if (!isDemoMode && isTestMode) {
      // Very rare simulation in test mode (10% chance)
      if (Math.random() > 0.9) {
        console.log("Test mode - generating random notification (10% chance)");
        simulateTransactionConfirmation(addNotification);
      }
    }
  }, checkInterval);
  
  // Mark as active
  isTransactionMonitoringActive = true;
}



/**
 * Stop transaction monitoring
 */
export function stopTransactionMonitoring(): void {
  // Clear the main transaction check interval
  if (transactionCheckInterval !== null) {
    clearInterval(transactionCheckInterval);
    transactionCheckInterval = null;
  }
  
  // Clear demo-specific notification interval if it exists
  if (demoNotificationInterval) {
    console.log("Cleaning up demo notification interval");
    clearInterval(demoNotificationInterval);
    demoNotificationInterval = null;
  }
  
  // Mark as inactive
  isTransactionMonitoringActive = false;
}