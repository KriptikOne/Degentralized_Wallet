import React from 'react';
import { Button } from './ui/button';
import { Trash2 } from 'lucide-react';
import { resetWalletState } from '../reset-wallet';
import { useToast } from '@/hooks/use-toast';

interface ResetWalletButtonProps {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  showIcon?: boolean;
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
}

export function ResetWalletButton({
  variant = 'destructive',
  showIcon = true,
  size = 'default',
  className = '',
}: ResetWalletButtonProps) {
  const { toast } = useToast();

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset all wallet data? This will clear all wallets, tokens, and app settings.')) {
      const result = resetWalletState();
      
      toast({
        title: 'Wallet State Reset',
        description: `Successfully cleared ${result.removedItems} items. Page will refresh automatically.`,
        variant: 'default',
      });
      
      // Reload the page after a short delay to allow the toast to be seen
      setTimeout(() => {
        // Clear any network caches if possible
        if ('caches' in window) {
          try {
            // Clear frontend caches
            caches.keys().then(names => {
              names.forEach(name => {
                caches.delete(name);
              });
            });
            console.log("🧹 Cleared browser caches");
          } catch (error) {
            console.error("❌ Error clearing caches:", error);
          }
        }
        
        // Force a clean reload (no cache)
        window.location.href = window.location.pathname + '?reset=' + Date.now();
      }, 1500);
    }
  };

  return (
    <Button 
      variant={variant} 
      size={size} 
      onClick={handleReset}
      className={className}
    >
      {showIcon && <Trash2 className="mr-2 h-4 w-4" />}
      Reset Wallet State
    </Button>
  );
}

export default ResetWalletButton;