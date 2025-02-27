import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';

// Define the types of notifications
export type NotificationStatus = 'pending' | 'confirmed';

export interface TransactionNotification {
  id: string;
  address: string;
  amount: number;
  status: NotificationStatus;
  timestamp: number;
  txid: string;
  seen: boolean;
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

    // Show toast notification
    toast({
      title: `${notification.status === 'pending' ? 'Pending' : 'Confirmed'} Transaction`,
      description: `${notification.amount} DOGE ${notification.status === 'pending' ? 'pending from' : 'received from'} ${notification.address.substring(0, 8)}...`,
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
      
      // Show toast for status change
      if (status === 'confirmed') {
        toast({
          title: 'Transaction Confirmed',
          description: `${notification.amount} DOGE received from ${notification.address.substring(0, 8)}... (TxID: ${txid.substring(0, 8)}...)`,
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