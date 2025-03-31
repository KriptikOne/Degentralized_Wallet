import { useEffect, useRef } from 'react';
import { useNotifications } from '@/lib/notifications-context';
import { startTransactionMonitoring, stopTransactionMonitoring } from '@/lib/transaction-monitor';

// Global flag to track if monitoring is already initialized
// This prevents multiple initializations across component re-renders
let hasInitializedMonitoring = false;

export function TransactionMonitorInitializer() {
  const { addNotification, updateNotification } = useNotifications();
  
  useEffect(() => {
    // Only initialize transaction monitoring once
    if (hasInitializedMonitoring) {
      console.log("Transaction monitoring already initialized, skipping additional initialization");
      return;
    }
    
    console.log("Initializing transaction monitoring (first time)");
    
    // Mark as initialized globally
    hasInitializedMonitoring = true;
    
    // First stop any existing monitoring to be safe
    stopTransactionMonitoring();
    
    // Start monitoring for transactions
    startTransactionMonitoring(addNotification, updateNotification);
    
    // Clean up on unmount
    return () => {
      console.log("Cleaning up transaction monitoring");
      stopTransactionMonitoring();
    };
  }, [addNotification, updateNotification]);
  
  // This component doesn't render anything
  return null;
}