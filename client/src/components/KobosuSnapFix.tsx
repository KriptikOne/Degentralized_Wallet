import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";

// Declare the window function from our utility script
declare global {
  interface Window {
    fixKobosuSnap?: () => Promise<boolean>;
    showKobosuDiagnostics?: () => void;
  }
}

/**
 * Helper function to safely check for specific error patterns
 */
function isKobosuSnapError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  
  try {
    const errorObj = error as Record<string, any>;
    
    // Check for "Cannot read properties of undefined (reading 'reduce')" error
    if (errorObj.message && 
        typeof errorObj.message === 'string' && 
        errorObj.message.includes('reduce')) {
      return true;
    }
    
    // Check for "t.unspents is not iterable" error
    if (errorObj.message && 
        typeof errorObj.message === 'string' && 
        errorObj.message.includes('unspents is not iterable')) {
      return true;
    }
    
    // Check for MetaMask RPC errors with code -32603
    if (errorObj.code === -32603 && 
        errorObj.message && 
        typeof errorObj.message === 'string' && 
        (errorObj.message.includes('Cannot read properties of undefined') ||
         errorObj.message.includes('unspents'))) {
      return true;
    }
  } catch (e) {
    console.warn('Error checking for Kobosu snap error:', e);
  }
  
  return false;
}

export function KobosuSnapFix() {
  const [isFixing, setIsFixing] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isUtilityAvailable, setIsUtilityAvailable] = useState(false);
  
  // Check if the utility script is loaded
  useEffect(() => {
    // Check if the fix utility is available
    const checkUtility = () => {
      setIsUtilityAvailable(typeof window.fixKobosuSnap === 'function');
    };
    
    // Initial check
    checkUtility();
    
    // Script may load after component mounts, so check again after a delay
    const timerId = setTimeout(checkUtility, 1000);
    
    return () => clearTimeout(timerId);
  }, []);
  
  const handleFix = async () => {
    if (!window.fixKobosuSnap) {
      console.error("DoggyFi Kobosu snap fix utility not available");
      setHasError(true);
      return;
    }
    
    setIsFixing(true);
    
    try {
      await window.fixKobosuSnap();
    } catch (error) {
      console.error("Error running Kobosu snap fix utility:", error);
      
      // Use our specialized error detector function
      if (isKobosuSnapError(error)) {
        console.warn("Detected specific Kobosu snap error during fix attempt - this may require multiple attempts");
        localStorage.setItem('doge_balance_fetch_error', 'true');
      }
      
      setHasError(true);
    } finally {
      setIsFixing(false);
    }
  };
  
  const openDiagnostics = () => {
    if (window.showKobosuDiagnostics) {
      window.showKobosuDiagnostics();
    }
  };
  
  // If we detect the specific error in the console, show this component
  const [showComponent, setShowComponent] = useState(false);
  
  useEffect(() => {
    // Check localStorage for a balance fetch error flag
    const hasBalanceErrors = localStorage.getItem('doge_balance_fetch_error') === 'true';
    
    // Check if we have a cached address but 0 balance
    const hasAddress = localStorage.getItem('doge_cached_address') !== null;
    const hasZeroBalance = localStorage.getItem('doge_cached_balance') === '0';
    
    // If we have an address but zero balance, or explicit balance errors, show the component
    setShowComponent(hasAddress && (hasZeroBalance || hasBalanceErrors));
    
    // Also add a listener for wallet data update events to check again
    const handleWalletUpdate = (event: CustomEvent) => {
      const data = event.detail;
      if (data && data.address && (!data.balance || data.balance === '0')) {
        setShowComponent(true);
      }
    };
    
    window.addEventListener('wallet_data_updated', handleWalletUpdate as EventListener);
    
    return () => {
      window.removeEventListener('wallet_data_updated', handleWalletUpdate as EventListener);
    };
  }, []);
  
  if (!showComponent) {
    return null;
  }
  
  return (
    <Card className="w-full max-w-md mx-auto my-4 shadow-lg border-yellow-500/50">
      <CardHeader className="bg-yellow-500/10">
        <div className="flex items-center gap-2">
          <AlertTriangle className="text-yellow-500 h-5 w-5" />
          <CardTitle className="text-lg text-yellow-500">Balance Issue Detected</CardTitle>
        </div>
        <CardDescription>
          Your Dogecoin balance is showing as 0 DOGE. This might be caused by a known issue with the DoggyFi Kobosu snap.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        <p className="text-sm mb-4">
          The error "{`Cannot read properties of undefined (reading 'reduce')`}" may appear in your console. This is a known issue with the DoggyFi Kobosu snap that can be fixed.
        </p>
        {hasError && (
          <div className="bg-red-900/20 border border-red-900/50 rounded-md p-3 mb-4">
            <p className="text-sm text-red-400">
              An error occurred while trying to fix the issue. Please try manually disconnecting and reconnecting to MetaMask, or click "Show Diagnostics" for more details.
            </p>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button 
          variant="outline"
          onClick={openDiagnostics}
          disabled={!isUtilityAvailable}
        >
          Show Diagnostics
        </Button>
        <Button 
          variant="default"
          onClick={handleFix}
          disabled={isFixing || !isUtilityAvailable}
        >
          {isFixing ? "Fixing..." : "Fix Balance Issue"}
        </Button>
      </CardFooter>
    </Card>
  );
}

export default KobosuSnapFix;