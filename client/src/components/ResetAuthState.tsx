import React from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const ResetAuthState: React.FC = () => {
  const { toast } = useToast();
  
  // Function to reset all authentication state
  const resetAuthState = () => {
    console.log("⚠️ RESETTING ALL AUTH STATE");
    
    // Clear all test mode flags
    localStorage.removeItem("doge_test_mode");
    localStorage.removeItem("doge_test_auth_type");
    
    // Explicitly disable test mode
    localStorage.setItem("doge_test_mode_disabled", "true");
    
    // Clear verification state
    localStorage.removeItem("doge_password_verified");
    localStorage.removeItem("doge_pin_verified");
    localStorage.removeItem("doge_security_unlocked");
    localStorage.removeItem("doge_logged_in");
    
    // Reset inactivity timer and related flags
    localStorage.removeItem("doge_last_activity");
    
    console.log("✅ Auth state reset complete, test mode disabled");
    
    return true;
  };
  
  // Handle reset button click
  const handleResetClick = () => {
    console.log("Reset button clicked");
    
    try {
      // Call the reset function
      resetAuthState();
      
      // Show success toast
      toast({
        title: 'Authentication Reset',
        description: 'Authentication state has been reset. App will reload in 3 seconds.',
        variant: 'default',
      });
      
      // Log the reset for debugging
      console.log("✅ Auth state reset completed");
      
      // Reload the app after a short delay
      setTimeout(() => {
        window.location.reload();
      }, 3000);
    } catch (error) {
      console.error("Failed to reset auth state:", error);
      toast({
        title: 'Reset Failed',
        description: 'Failed to reset authentication state',
        variant: 'destructive',
      });
    }
  };
  
  // Always show the button for now - this helps us test it
  console.log("DEBUG: ResetAuthState component - reset button should be visible");
  // const isTestMode = localStorage.getItem('doge_test_mode') === 'true';
  // if (!isTestMode) {
  //   return null;
  // }
  
  return (
    <Button
      variant="destructive"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-2"
      onClick={handleResetClick}
    >
      <AlertCircle size={16} />
      RESET AUTH STATE
    </Button>
  );
};

export default ResetAuthState;