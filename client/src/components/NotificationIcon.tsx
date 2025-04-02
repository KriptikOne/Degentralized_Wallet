import { useState } from 'react';
import { Bell, Store, CreditCard, ReceiptText, DollarSign, ArrowDownCircle } from 'lucide-react';
import { useNotifications, TransactionNotification, NotificationType } from '@/lib/notifications-context';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Check, Loader2, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// Helper function to get notification icon based on type
const getNotificationIcon = (type: NotificationType) => {
  switch (type) {
    case 'transaction':
      return <ArrowDownCircle className="h-4 w-4 mr-2 doge-glow-strong" />;
    case 'invoice':
      return <ReceiptText className="h-4 w-4 mr-2 doge-glow-strong" />;
    case 'payment-request':
      return <CreditCard className="h-4 w-4 mr-2 doge-glow-strong" />;
    case 'tip':
      return <DollarSign className="h-4 w-4 mr-2 doge-glow-strong" />;
    case 'store-payment':
      return <Store className="h-4 w-4 mr-2 doge-glow-strong" />;
    default:
      return <Bell className="h-4 w-4 mr-2 doge-glow-strong" />;
  }
};

// Helper function to get notification title based on type and status
const getNotificationTitle = (notification: TransactionNotification) => {
  switch (notification.type) {
    case 'transaction':
      return `${notification.status === 'pending' ? 'Pending' : 'Confirmed'} Transaction`;
    case 'invoice':
      return `${notification.status === 'confirmed' ? 'Paid' : 'New'} Invoice`;
    case 'payment-request':
      return 'Payment Request';
    case 'tip':
      return 'Tip Received';
    case 'store-payment':
      return `Store Payment ${notification.status === 'confirmed' ? 'Confirmed' : 'Processing'}`;
    case 'system':
      return 'System Notification';
    default:
      return 'Notification';
  }
};

// Helper function to format address to a shortened version
const formatAddress = (address: string) => {
  if (!address || address.length <= 12) return address || 'unknown';
  return `${address.substring(0, 8)}...${address.substring(address.length - 4)}`;
};

// Helper function to get notification description based on type and status
const getNotificationDescription = (notification: TransactionNotification) => {
  switch (notification.type) {
    case 'transaction':
      return `${notification.amount} DOGE ${notification.status === 'pending' ? 'pending from' : 'received from'} ${formatAddress(notification.address)}`;
    case 'invoice':
      return `${notification.amount} DOGE for invoice #${notification.invoiceId || 'unknown'}`;
    case 'payment-request':
      return `${notification.amount} DOGE requested by ${formatAddress(notification.address)}`;
    case 'tip':
      return `${notification.amount} DOGE tip from ${formatAddress(notification.address)}`;
    case 'store-payment':
      return `${notification.amount} DOGE to ${notification.storeName || 'store'}`;
    case 'system':
      return notification.description || 'System notification';
    default:
      return `${notification.amount} DOGE ${notification.status === 'pending' ? 'pending' : 'confirmed'}`;
  }
};

export function NotificationIcon() {
  const { notifications, pendingCount, totalCount, markAllAsSeen, clearNotifications } = useNotifications();
  const [open, setOpen] = useState(false);

  // Format the timestamp to a readable format
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  // Handle dialog open/close
  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      markAllAsSeen();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="relative p-0 h-10 w-10">
          <Bell className="h-5 w-5 doge-glow-strong" />
          
          {/* Yellow indicator for pending transactions */}
          {pendingCount > 0 && (
            <span className="absolute top-1 right-1 h-3 w-3 rounded-full bg-yellow-400 animate-pulse doge-glow-strong" />
          )}
          
          {/* Green indicator for confirmed transactions */}
          {pendingCount === 0 && totalCount > 0 && (
            <span className="absolute top-1 right-1 h-3 w-3 rounded-full bg-green-500 doge-glow" />
          )}
          
          {/* Badge for notification count */}
          {totalCount > 0 && (
            <Badge variant="destructive" className="absolute -bottom-1 -right-1 h-5 min-w-5 flex items-center justify-center rounded-full p-0 text-[10px] doge-glow-pulse">
              {totalCount}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Notifications</DialogTitle>
          <DialogDescription>
            Your wallet activity and notifications appear here
          </DialogDescription>
        </DialogHeader>
        
        <div className="flex justify-end mb-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="text-xs" 
            onClick={clearNotifications}
          >
            <Trash2 className="h-3 w-3 mr-1 doge-glow-strong" />
            Clear All
          </Button>
        </div>
        
        <ScrollArea className="max-h-[60vh]">
          {notifications.length > 0 ? (
            <div className="space-y-2 pr-4">
              {notifications.map((notification: TransactionNotification) => (
                <div 
                  key={notification.id} 
                  className="p-3 rounded-lg border border-muted flex items-start justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center">
                      <span className={`w-2 h-2 rounded-full mr-2 ${
                        notification.status === 'pending' ? 'bg-yellow-400' : 'bg-green-500'
                      }`} />
                      {getNotificationIcon(notification.type)}
                      <h4 className="font-medium text-sm">
                        {notification.title || getNotificationTitle(notification)}
                      </h4>
                    </div>
                    
                    <p className="text-sm text-muted-foreground">
                      {notification.description || getNotificationDescription(notification)}
                    </p>
                    
                    <div className="text-xs text-muted-foreground flex items-center">
                      <span className="mr-1">
                        {notification.status === 'pending' ? (
                          <Loader2 className="h-3 w-3 inline animate-spin mr-1" />
                        ) : (
                          <Check className="h-3 w-3 inline text-green-500 mr-1" />
                        )}
                      </span>
                      {formatTime(notification.timestamp)}
                    </div>
                    
                    {notification.status === 'confirmed' && notification.txid && (
                      <div className="text-xs font-mono text-muted-foreground">
                        TxID: {notification.txid.substring(0, 8)}...{notification.txid.substring(notification.txid.length - 8)}
                      </div>
                    )}
                    
                    {notification.type === 'invoice' && notification.invoiceId && (
                      <div className="text-xs font-mono text-muted-foreground">
                        Invoice: #{notification.invoiceId}
                      </div>
                    )}
                    
                    {notification.type === 'store-payment' && notification.storeName && (
                      <div className="text-xs text-muted-foreground">
                        Store: {notification.storeName}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              No notifications yet
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}