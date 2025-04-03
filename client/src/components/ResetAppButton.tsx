import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { resetAppState } from '@/lib/reset-app-state';
import { Trash2 } from 'lucide-react';

interface ResetAppButtonProps {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showIcon?: boolean;
  buttonText?: string;
}

export function ResetAppButton({
  variant = 'destructive',
  size = 'default',
  showIcon = true,
  buttonText = 'Reset App'
}: ResetAppButtonProps) {
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  
  const handleReset = () => {
    resetAppState();
  };
  
  return (
    <>
      <Button 
        variant={variant} 
        size={size}
        onClick={() => setShowConfirmDialog(true)}
        className="doge-button-glow"
      >
        {showIcon && <Trash2 className="mr-2 h-4 w-4 doge-glow" />}
        {buttonText}
      </Button>
      
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="stable-gold-glow">Reset Application State?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will completely clear all application data, including your wallets, 
              transaction history, and settings. This cannot be undone unless you have created 
              a backup of your data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="doge-button-glow">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleReset} className="doge-button-glow">
              Yes, Reset Everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default ResetAppButton;