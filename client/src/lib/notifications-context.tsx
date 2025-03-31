import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

// Define the types of notifications
export type NotificationStatus = 'pending' | 'confirmed';
export type NotificationType = 'transaction' | 'invoice' | 'payment-request' | 'tip' | 'store-payment' | 'system';

export interface TransactionNotification {
  id: string;
  type: NotificationType;
  address: string;
  amount: number;
  status: NotificationStatus;
  timestamp: number;
  txid: string;
  seen: boolean;
  title?: string;
  description?: string;
  storeName?: string;
  invoiceId?: string;
}

interface NotificationsContextType {
  notifications: TransactionNotification[];
  pendingCount: number;
  totalCount: number;
  addNotification: (notification: Omit<TransactionNotification, 'seen'>) => void;
  updateNotification: (txid: string, status: NotificationStatus) => void;
  markAllAsSeen: () => void;
  clearNotifications: () => void;
}

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<TransactionNotification[]>([]);
  const { toast } = useToast();

  // Calculate counts
  const pendingCount = notifications.filter(n => n.status === 'pending' && !n.seen).length;
  const totalCount = notifications.filter(n => !n.seen).length;

  // Load notifications from localStorage on mount
  useEffect(() => {
    try {
      const savedNotifications = localStorage.getItem('doge_notifications');
      if (savedNotifications) {
        setNotifications(JSON.parse(savedNotifications));
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    }
  }, []);

  // Save notifications to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('doge_notifications', JSON.stringify(notifications));
    } catch (error) {
      console.error('Error saving notifications:', error);
    }
  }, [notifications]);

  // Add a new notification
  const addNotification = (notification: Omit<TransactionNotification, 'seen'>) => {
    const newNotification = { ...notification, seen: false };
    
    setNotifications(prevNotifications => {
      // Check if this notification already exists
      const exists = prevNotifications.some(n => n.id === notification.id);
      if (exists) return prevNotifications;
      
      // Add new notification at the beginning of the array
      return [newNotification, ...prevNotifications];
    });

    // Generate toast title and description based on notification type
    let toastTitle = notification.title;
    let toastDescription = notification.description;

    if (!toastTitle || !toastDescription) {
      switch (notification.type) {
        case 'transaction':
          toastTitle = `${notification.status === 'pending' ? 'Pending' : 'Confirmed'} Transaction`;
          toastDescription = `${notification.amount} DOGE ${notification.status === 'pending' ? 'pending from' : 'received from'} ${notification.address.substring(0, 8)}...`;
          break;
        case 'invoice':
          toastTitle = `New Invoice ${notification.status === 'confirmed' ? 'Paid' : 'Received'}`;
          toastDescription = `${notification.amount} DOGE for invoice #${notification.invoiceId || 'unknown'}`;
          break;
        case 'payment-request':
          toastTitle = 'Payment Request';
          toastDescription = `${notification.amount} DOGE requested by ${notification.address.substring(0, 8)}...`;
          break;
        case 'tip':
          toastTitle = 'Tip Received';
          toastDescription = `${notification.amount} DOGE tip from ${notification.address.substring(0, 8)}...`;
          break;
        case 'store-payment':
          toastTitle = `Store Payment ${notification.status === 'confirmed' ? 'Confirmed' : 'Processing'}`;
          toastDescription = `${notification.amount} DOGE to ${notification.storeName || 'store'}`;
          break;
        case 'system':
          toastTitle = 'System Notification';
          toastDescription = notification.description || 'New system notification';
          break;
        default:
          toastTitle = 'New Notification';
          toastDescription = `${notification.amount} DOGE ${notification.status === 'pending' ? 'pending' : 'confirmed'}`;
      }
    }

    // Show toast notification
    toast({
      title: toastTitle,
      description: toastDescription,
      duration: 5000,
    });
  };

  // Update an existing notification
  const updateNotification = (txid: string, status: NotificationStatus) => {
    setNotifications(prevNotifications => {
      const notificationIndex = prevNotifications.findIndex(n => n.txid === txid);
      
      if (notificationIndex === -1) return prevNotifications;
      
      const updatedNotifications = [...prevNotifications];
      const notification = { ...updatedNotifications[notificationIndex], status, seen: false };
      updatedNotifications[notificationIndex] = notification;
      
      // Show toast for status change based on notification type
      if (status === 'confirmed') {
        let toastTitle = notification.title;
        let toastDescription = notification.description;

        if (!toastTitle || !toastDescription) {
          switch (notification.type) {
            case 'transaction':
              toastTitle = 'Transaction Confirmed';
              toastDescription = `${notification.amount} DOGE received from ${notification.address.substring(0, 8)}... (TxID: ${txid.substring(0, 8)}...)`;
              break;
            case 'invoice':
              toastTitle = 'Invoice Paid';
              toastDescription = `${notification.amount} DOGE paid for invoice #${notification.invoiceId || 'unknown'}`;
              break;
            case 'payment-request':
              toastTitle = 'Payment Completed';
              toastDescription = `${notification.amount} DOGE sent to ${notification.address.substring(0, 8)}...`;
              break;
            case 'store-payment':
              toastTitle = 'Store Payment Confirmed';
              toastDescription = `${notification.amount} DOGE payment to ${notification.storeName || 'store'} confirmed`;
              break;
            default:
              toastTitle = 'Notification Updated';
              toastDescription = `${notification.amount} DOGE transaction confirmed (TxID: ${txid.substring(0, 8)}...)`;
          }
        }

        toast({
          title: toastTitle,
          description: toastDescription,
          duration: 5000,
        });
      }
      
      return updatedNotifications;
    });
  };

  // Mark all notifications as seen
  const markAllAsSeen = () => {
    setNotifications(prevNotifications => 
      prevNotifications.map(notification => ({ ...notification, seen: true }))
    );
  };

  // Clear all notifications
  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <NotificationsContext.Provider 
      value={{ 
        notifications, 
        pendingCount, 
        totalCount,
        addNotification, 
        updateNotification, 
        markAllAsSeen,
        clearNotifications
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
}