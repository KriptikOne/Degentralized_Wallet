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
    
    // Check if we're in demo mode
    const isDemoMode = localStorage.getItem("doge_demo_mode") === "true";
    
    // Clean up on component first initialization for demo mode
    if (isDemoMode) {
      // Reset the notifications in localStorage before we start monitoring
      localStorage.removeItem("doge_notifications");
      localStorage.removeItem("pendingTransactions");
      localStorage.removeItem("doge_init_cleanup"); // Reset cleanup flag for next session
    }
    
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