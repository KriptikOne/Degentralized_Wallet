import { useEffect } from 'react';
import { useNotifications } from '@/lib/notifications-context';
import { startTransactionMonitoring, stopTransactionMonitoring } from '@/lib/transaction-monitor';

export function useTransactionMonitor() {
  const { addNotification, updateNotification } = useNotifications();

  useEffect(() => {
    // Start monitoring for transactions
    startTransactionMonitoring(addNotification, updateNotification);

    // Clean up on unmount
    return () => {
      stopTransactionMonitoring();
    };
  }, [addNotification, updateNotification]);
}