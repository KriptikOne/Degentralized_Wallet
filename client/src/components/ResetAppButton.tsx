import React from 'react';
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';

// Keys to clear when resetting the application
const APP_STORAGE_KEYS = [
  // Wallet data
  'doge_wallets',
  'wallets',
  'wallet_data', 
  'current_wallet',
  'doge_current_wallet',
  'doge_cached_address',
  'doge_cached_balance',
  'doge_cached_balance_timestamp',
  'doge_last_synced',
  'last_wallet_id',
  
  // Authentication data
  'doge_pin',
  'doge_password',
  'doge_password_hash',
  'doge_users',
  'doge_current_user',
  'doge_logged_in',
  'doge_security_settings',
  'doge_last_activity',
  'doge_timeout_duration',
  'doge_demo_mode',
  'doge_lock_timeout',
  'doge_backup_timestamp',
  
  // MetaMask connection data
  'doge_metamask_connected',
  'metamask_connected',
  'snap_connected',
  
  // Token data
  'doge_drc20_tokens',
  'doge_dune_tokens',
  'doge_inscriptions', 
  'doge_cached_drc20',
  'doge_cached_dunes',
  'doge_cached_dunes_timestamp',
  'doge_cached_transactions',
  'doge_cached_transactions_timestamp',
  'tokens',
  'token_list',
  'drc20_tokens',
  'dune_tokens',
  'inscriptions',
  
  // App state keys
  'doge_settings',
  'doge_transactions',
  'doge_contacts',
  'doge_theme',
  'doge_notifications',
  'doge_exchange_rate',
  'doge_fee_rate',
  'doge_cursor_settings',
  'doge_profile_settings',
  'transactions',
  'contacts',
  'settings',
  'theme',
  'notifications',
  'exchange_rate',
  'fee_rate',
  
  // Sample data flags
  'shown_sample_data',
  'hide_empty_state',
  'initialized',
  'doge_hide_example_data'
];

interface ResetAppButtonProps {
  variant?: "reset" | "factory" | "demo";
  children?: React.ReactNode;
}

export function ResetAppButton({ variant = "reset", children }: ResetAppButtonProps) {
  const { toast } = useToast();
  
  const resetApp = () => {
    console.log(`Performing ${variant} reset...`);
    
    try {
      // Clear localStorage
      APP_STORAGE_KEYS.forEach(key => {
        if (localStorage.getItem(key) !== null) {
          localStorage.removeItem(key);
        }
      });
      
      // Clear sessionStorage
      sessionStorage.clear();
      
      // If demo mode is requested, set up demo data
      if (variant === "demo") {
        setupDemoMode();
      }
      
      toast({
        title: "Reset Complete",
        description: "Application has been reset to initial state. Reloading page...",
      });
      
      // Reload the page after a brief delay
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (error) {
      console.error("Error during reset:", error);
      toast({
        title: "Reset Failed",
        description: "An error occurred while resetting the application.",
        variant: "destructive",
      });
    }
  };
  
  const setupDemoMode = () => {
    // Demo wallet with the creator's permanent address
    const demoWallet = {
      id: 1,
      name: "Demo Wallet",
      address: "DC8iWykpcZS6HVZdCNLvJehunRyXotGoHH", // Creator's permanent address
      balance: 14250.75,
      createdAt: new Date().toISOString(),
      isDemo: true
    };
    
    // Set up demo wallet
    localStorage.setItem('doge_wallets', JSON.stringify([demoWallet]));
    localStorage.setItem('doge_current_wallet', '1');
    localStorage.setItem('doge_demo_mode', 'true');
    
    // Set demo transaction data
    const demoTransactions = [
      {
        id: "demo-tx-1",
        amount: 500,
        from: "Your Previous Wallet",
        to: demoWallet.address,
        timestamp: Date.now() - 86400000 * 7, // 7 days ago
        confirmations: 120,
        fee: 1.2,
        type: "received",
        status: "confirmed"
      },
      {
        id: "demo-tx-2",
        amount: 50,
        from: demoWallet.address,
        to: "DMxVr5cBYmxrAzMjWYwTxehjjxGrrtRBnt",
        timestamp: Date.now() - 86400000 * 3, // 3 days ago
        confirmations: 42,
        fee: 0.8,
        type: "sent",
        status: "confirmed"
      },
      {
        id: "demo-tx-3",
        amount: 1250.25,
        from: "DTnt5B8mTXcDtoUdnhtQvTKYXgM6MHaLfm",
        to: demoWallet.address,
        timestamp: Date.now() - 86400000, // 1 day ago
        confirmations: 15,
        fee: 0.5,
        type: "received",
        status: "confirmed"
      }
    ];
    localStorage.setItem('doge_transactions', JSON.stringify(demoTransactions));
    
    // Set user as logged in for demo mode
    localStorage.setItem('doge_logged_in', 'true');
    
    console.log("Demo mode setup complete");
  };
  
  const getResetTitle = () => {
    switch(variant) {
      case "factory": return "Factory Reset";
      case "demo": return "Enable Demo Mode";
      default: return "Reset Application";
    }
  };
  
  const getResetDescription = () => {
    switch(variant) {
      case "factory": 
        return "This will completely reset the application to factory settings. All data including wallets, transactions, and settings will be permanently deleted.";
      case "demo": 
        return "This will enable demo mode with sample wallet data. Any existing wallets or data will be removed.";
      default: 
        return "This will reset the application state. You will lose all wallet data and settings.";
    }
  };
  
  const getButtonText = () => {
    return children || (variant === "demo" ? "Enable Demo Mode" : "Reset App");
  };
  
  const getButtonVariant = () => {
    switch(variant) {
      case "factory": return "destructive";
      case "demo": return "outline";
      default: return "secondary";
    }
  };
  
  return (
    <>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button 
            variant={getButtonVariant() as any} 
            className={variant === "factory" ? "bg-red-600 hover:bg-red-700" : ""}
          >
            {getButtonText()}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{getResetTitle()}</AlertDialogTitle>
            <AlertDialogDescription>
              {getResetDescription()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {variant === "factory" && (
            <Alert variant="destructive">
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>
                This action cannot be undone. All your data will be permanently deleted.
              </AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={resetApp}>
              {variant === "demo" ? "Enable Demo Mode" : "Confirm Reset"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default ResetAppButton;