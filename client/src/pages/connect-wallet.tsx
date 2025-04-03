import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMetaMaskSnap } from "@/hooks/use-metamask-snap";
import { AlertTriangle, Download, InfoIcon, Loader2, RefreshCw, Shield, Smartphone, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { snapService } from "@/lib/snap-service";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useLocation } from "wouter";
import { 
  getMobileWalletConnectionMessage,
  openMetaMaskMobileForSnap,
  openMetaMaskMobile,
  isMobileDevice,
  hasMetaMaskExtension
} from "@/lib/mobile-wallet-connector";

/**
 * Helper function to get search params from URL
 */
function useSearchParams() {
  const [location] = useLocation();
  return new URLSearchParams(location.split('?')[1] || '');
}

export default function ConnectWallet() {
  // Get URL search params to determine UI layout
  const searchParams = useSearchParams();
  const showDetailedView = searchParams.get('details') === 'true';
  const { 
    isConnected, 
    isInstalled, 
    error, 
    isInitializing, 
    isMobile,
    isInAppBrowser,
    connectSnap, 
    disconnectSnap, 
    checkStatus 
  } = useMetaMaskSnap();
  const [seedPhrase, setSeedPhrase] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connecting' | 'connected' | 'error' | 'cached'>('idle');
  const [cachedAddress, setCachedAddress] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<string | null>(null);
  const [isMetaMaskAvailable, setIsMetaMaskAvailable] = useState<boolean>(false);
  const [lastConnectionTime, setLastConnectionTime] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const { toast } = useToast();

  // Check for cached wallet data and MetaMask availability on page load
  useEffect(() => {
    const checkMetaMaskAvailability = () => {
      const hasMetaMask = typeof window !== 'undefined' && window.ethereum !== undefined;
      setIsMetaMaskAvailable(hasMetaMask);
      return hasMetaMask;
    };

    const savedAddress = localStorage.getItem('doge_cached_address');
    const isExplicitlyConnected = localStorage.getItem('doge_metamask_connected') === 'true';
    const lastConnected = localStorage.getItem('doge_last_connected');
    
    if (lastConnected) {
      setLastConnectionTime(parseInt(lastConnected, 10));
    }
    
    if (savedAddress) {
      setCachedAddress(savedAddress);
      
      // If we have a cached address but no active connection, mark as cached state
      if (!isConnected && !isInitializing) {
        setConnectionStatus('cached');
      }
    }
    
    // Set up listener for connection events
    const handleConnectionEvent = () => {
      console.log("Connection event detected");
      checkStatus();
      
      // Update last connection time
      const now = Date.now();
      localStorage.setItem('doge_last_connected', now.toString());
      setLastConnectionTime(now);
      
      // Fetch address and balance
      setTimeout(async () => {
        try {
          const address = await snapService.getAddress();
          if (address) {
            setCachedAddress(address);
            
            // Try to get balance
            try {
              const balance = await snapService.getBalance();
              if (balance) {
                setWalletBalance(balance);
              }
            } catch (balanceErr) {
              console.warn("Could not fetch balance after connection:", balanceErr);
            }
          }
        } catch (err) {
          console.warn("Could not fetch address after connection event:", err);
        }
      }, 1000);
    };
    
    // Handle MetaMask mobile app opening event
    const handleMobileOpening = (event: CustomEvent) => {
      console.log("MetaMask mobile opening event received", event.detail);
      
      // Display a toast notification
      toast({
        title: "MetaMask App",
        description: event.detail?.message || "Launching MetaMask app. Please return to this app after connecting.",
        variant: "default",
      });
      
      // Update UI state to show we're waiting for the mobile app
      setConnectionStatus('connecting');
    };
    
    // Handle MetaMask mobile return failed event
    const handleMobileReturnFailed = (event: CustomEvent) => {
      console.log("MetaMask mobile return failed event received", event.detail);
      
      // Display a toast notification
      toast({
        title: "Connection Issue",
        description: event.detail?.message || "Failed to connect with MetaMask mobile app. Please try again.",
        variant: "destructive",
      });
      
      // Update UI state to show the connection failed
      setConnectionStatus('error');
      // Show an error message in the UI (we'll use local state for this instead of the hook's setError)
      setLocalError("MetaMask mobile connection failed. Please try again or install the MetaMask app if you haven't already.");
    };
    
    // Handle successful MetaMask mobile connection
    const handleMobileConnected = (event: CustomEvent) => {
      console.log("MetaMask mobile successfully connected", event.detail);
      
      // Display a success toast notification
      toast({
        title: "Connection Successful",
        description: event.detail?.message || "Successfully connected to MetaMask mobile app.",
        variant: "default",
      });
      
      // Update UI state to show we're connected
      setConnectionStatus('connected');
      // Clear any local errors
      setLocalError(null);
      
      // Also trigger the normal connection handler to fetch wallet data
      handleConnectionEvent();
    };
    
    // Set up all event listeners
    window.addEventListener('metamaskConnected', handleConnectionEvent);
    window.addEventListener('metamaskMobileOpening', handleMobileOpening as EventListener);
    window.addEventListener('metamaskMobileReturnFailed', handleMobileReturnFailed as EventListener);
    window.addEventListener('metamaskMobileConnected', handleMobileConnected as EventListener);
    
    // If MetaMask is available and we have a cached connection, try to verify it
    if (checkMetaMaskAvailability() && isExplicitlyConnected && savedAddress) {
      setConnectionStatus('cached');
      
      // Try to verify connection status silently
      checkStatus();
    }
    
    return () => {
      window.removeEventListener('metamaskConnected', handleConnectionEvent);
      window.removeEventListener('metamaskMobileOpening', handleMobileOpening as EventListener);
      window.removeEventListener('metamaskMobileReturnFailed', handleMobileReturnFailed as EventListener);
      window.removeEventListener('metamaskMobileConnected', handleMobileConnected as EventListener);
    };
  }, [isConnected, isInitializing, checkStatus]);
  
  // Auto-reconnect logic (limited attempts, only when explicitly needed)
  useEffect(() => {
    if (error && !isConnected && reconnectAttempts < 2 && !isReconnecting) {
      // Don't auto-reconnect if the error appears to be user rejection
      if (error.includes("rejected") || error.includes("denied") || error.includes("cancelled")) {
        console.log("Not attempting auto-reconnect for user rejection error");
        return;
      }
      
      const attemptReconnect = async () => {
        setIsReconnecting(true);
        setConnectionStatus('connecting');
        console.log(`Attempting auto-reconnect (attempt ${reconnectAttempts + 1}/2)...`);
        
        try {
          // First try to disconnect (cleanup) then reconnect
          await disconnectSnap();
          // Small delay before reconnecting
          await new Promise(resolve => setTimeout(resolve, 1500));
          await connectSnap();
          
          // Verify connection by requesting address
          try {
            const address = await snapService.getAddress();
            if (address) {
              console.log("Reconnection successful, address verified:", address);
              setConnectionStatus('connected');
              setCachedAddress(address);
              
              // Update last connection time
              const now = Date.now();
              localStorage.setItem('doge_last_connected', now.toString());
              setLastConnectionTime(now);
              
              // Reset reconnect attempts on success
              setReconnectAttempts(0);
              
              // Try to get balance
              try {
                const balance = await snapService.getBalance();
                if (balance) {
                  setWalletBalance(balance);
                }
              } catch (balanceErr) {
                console.warn("Could not fetch balance after reconnection:", balanceErr);
              }
            }
          } catch (verifyErr) {
            console.error("Reconnection appeared successful but address verification failed:", verifyErr);
            setConnectionStatus('error');
            setReconnectAttempts(prev => prev + 1);
          }
        } catch (err) {
          console.error("Auto-reconnect failed:", err);
          setConnectionStatus('error');
          setReconnectAttempts(prev => prev + 1);
        } finally {
          setIsReconnecting(false);
        }
      };
      
      // Don't reconnect immediately - give a short delay
      const timer = setTimeout(() => {
        attemptReconnect();
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [error, isConnected, reconnectAttempts, isReconnecting, connectSnap, disconnectSnap]);
  
  // Update connection status based on isConnected
  useEffect(() => {
    if (isConnected) {
      setConnectionStatus('connected');
      // Clear any local errors when we establish a successful connection
      setLocalError(null);
      
      // Update last connection time on successful connection
      const now = Date.now();
      localStorage.setItem('doge_last_connected', now.toString());
      setLastConnectionTime(now);
      
      // Fetch the balance when connected
      if (cachedAddress) {
        snapService.getBalance()
          .then(balance => {
            setWalletBalance(balance);
          })
          .catch(err => {
            console.warn("Failed to fetch balance after connection:", err);
          });
      }
    } else if (error) {
      setConnectionStatus('error');
    } else if (isInitializing) {
      setConnectionStatus('connecting');
    } else if (cachedAddress && !isConnected && !isInitializing) {
      // If we have a cached address but no active connection
      setConnectionStatus('cached');
    }
  }, [isConnected, error, isInitializing, cachedAddress]);

  // Format the balance for display
  const formatBalance = (balanceStr: string | null): string => {
    if (!balanceStr) return '0';
    
    try {
      const balance = parseFloat(balanceStr);
      return balance.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 8
      });
    } catch {
      return balanceStr;
    }
  };
  
  // Format the last connection time
  const formatLastConnected = (timestamp: number | null): string => {
    if (!timestamp) return 'Never';
    
    const now = Date.now();
    const diffMs = now - timestamp;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  };

  const handleImportWallet = async () => {
    if (!seedPhrase.trim()) {
      toast({
        title: "Error",
        description: "Please enter a valid seed phrase",
        variant: "destructive",
      });
      return;
    }

    setIsImporting(true);
    try {
      // Make sure we're connected before attempting to import
      if (!isConnected) {
        await connectSnap();
        // Allow some time for the connection to establish
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      
      await snapService.importWallet(seedPhrase.trim());
      
      // Add retry logic for getting the address after import
      let address;
      let attempts = 0;
      const maxAttempts = 3;
      
      while (!address && attempts < maxAttempts) {
        try {
          attempts++;
          console.log(`Getting address after import (attempt ${attempts}/${maxAttempts})`);
          address = await snapService.getAddress();
          
          // Cache the address
          if (address) {
            localStorage.setItem('doge_cached_address', address);
            setCachedAddress(address);
            
            // Update last connection time
            const now = Date.now();
            localStorage.setItem('doge_last_connected', now.toString());
            setLastConnectionTime(now);
            
            // Try to get balance
            try {
              const balance = await snapService.getBalance();
              if (balance) {
                setWalletBalance(balance);
              }
            } catch (balanceErr) {
              console.warn("Could not fetch balance after import:", balanceErr);
            }
          }
        } catch (err) {
          console.error(`Address fetch attempt ${attempts} failed:`, err);
          // Add delay between retries
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }
        }
      }
      
      if (address) {
        toast({
          title: "Success",
          description: `Wallet imported successfully! Address: ${address.substring(0, 10)}...`,
        });
        setSeedPhrase("");
      } else {
        throw new Error("Failed to retrieve wallet address after import");
      }
    } catch (err) {
      console.error("Import error:", err);
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to import wallet",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <div className="relative">
              <Wallet className="h-6 w-6" />
              {isConnected && (
                <div className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-green-500 border border-white" />
              )}
              {connectionStatus === 'cached' && !isConnected && (
                <div className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-blue-500 border border-white" />
              )}
              {isReconnecting && (
                <div className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-yellow-500 border border-white animate-pulse" />
              )}
            </div>
            Connect with MetaMask
          </CardTitle>
          <CardDescription>
            Connect your wallet using the Dogecoin MetaMask Snap
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Connection status indicators */}
          {/* We're moving this to be inside the isConnected block */}
          
          {connectionStatus === 'connecting' && (
            <Alert className="bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-900">
              <Loader2 className="h-4 w-4 text-yellow-500 animate-spin" />
              <AlertTitle className="text-yellow-700 dark:text-yellow-300">Connecting...</AlertTitle>
              <AlertDescription className="text-yellow-600 dark:text-yellow-400 text-sm">
                {isReconnecting 
                  ? `Reconnection attempt ${reconnectAttempts + 1}/2 in progress...` 
                  : "Establishing connection to MetaMask..."}
              </AlertDescription>
            </Alert>
          )}
          
          {connectionStatus === 'cached' && !isConnected && !error && (
            <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-900">
              <RefreshCw className="h-4 w-4 text-blue-500" />
              <AlertTitle className="text-blue-700 dark:text-blue-300">Wallet Data Available</AlertTitle>
              <AlertDescription className="text-blue-600 dark:text-blue-400 text-sm">
                Your wallet appears to be disconnected but we have cached data. 
                Click Connect to access your wallet.
              </AlertDescription>
            </Alert>
          )}
          
          {(error || localError) && (
            <Alert className="bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-900">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <AlertTitle className="text-red-700 dark:text-red-300">Connection Error</AlertTitle>
              <AlertDescription className="text-red-600 dark:text-red-400 text-sm space-y-2">
                <p>{localError || error}</p>
                {reconnectAttempts >= 2 && (
                  <p className="text-xs mt-1">Auto-reconnect failed after multiple attempts. Please try manually reconnecting.</p>
                )}
              </AlertDescription>
            </Alert>
          )}
          
          {!isMetaMaskAvailable && (
            <Alert className="bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-900">
              <InfoIcon className="h-4 w-4 text-amber-500" />
              <AlertTitle className="text-amber-700 dark:text-amber-300">MetaMask Not Detected</AlertTitle>
              <AlertDescription className="text-amber-600 dark:text-amber-400 text-sm">
                Please install MetaMask extension to use this feature.
              </AlertDescription>
            </Alert>
          )}

          {/* Wallet details section - Only shown for disconnected cached state */}
          {cachedAddress && !isConnected && connectionStatus === 'cached' && (
            <div className="mt-2 p-3 bg-muted/30 rounded-md space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Wallet Address</p>
                {lastConnectionTime && (
                  <p className="text-xs text-muted-foreground">Last connected: {formatLastConnected(lastConnectionTime)}</p>
                )}
              </div>
              <p className="text-xs font-mono break-all">{cachedAddress}</p>
              
              {walletBalance && (
                <div className="mt-2">
                  <Separator className="my-2" />
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">Balance</p>
                    <p className="text-sm font-semibold">{formatBalance(walletBalance)} DOGE</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Connect/Disconnect button */}
          {isConnected || (showDetailedView && cachedAddress) ? (
            <div className="space-y-3 w-full mt-4">
              {/* Connected status message - always shown in detailed view */}
              <Alert className="bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-900 mb-2">
                <Shield className="h-4 w-4 text-green-500" />
                <AlertTitle className="text-green-700 dark:text-green-300">Connected</AlertTitle>
                <AlertDescription className="text-green-600 dark:text-green-400 text-sm">
                  Your wallet is connected and ready to use
                </AlertDescription>
              </Alert>
              
              {/* Display wallet information is now handled in a single card below */}
              
              <div className="border-2 border-[#1e1e1e] dark:border-amber-700/30 rounded-md overflow-hidden">
                <div className="bg-black/90 p-3 text-white">
                  <div className="font-medium text-lg mb-1">Connected MetaMask Wallet</div>
                  <p className="text-sm font-mono tracking-wide">{cachedAddress}</p>
                </div>
                {/* Button row with disconnect option */}
                <div className="bg-black/5 dark:bg-black/20 p-3 flex justify-between items-center">
                  <div className="text-left">
                    <p className="text-sm text-muted-foreground">Last connected: Just now</p>
                    {walletBalance && (
                      <p className="text-xl font-bold mt-1">{formatBalance(walletBalance)} DOGE</p>
                    )}
                  </div>
                  <Button
                    onClick={disconnectSnap}
                    disabled={isInitializing || isReconnecting}
                    variant="outline"
                    className="text-sm hover:bg-red-500 hover:text-white transition-colors"
                    size="sm"
                  >
                    (Click to disconnect)
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Special information for mobile users */}
              {isMobile && !isMetaMaskAvailable && (
                <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-900 mb-2">
                  <Smartphone className="h-4 w-4 text-blue-500" />
                  <AlertTitle className="text-blue-700 dark:text-blue-300">Mobile Device Detected</AlertTitle>
                  <AlertDescription className="text-blue-600 dark:text-blue-400 text-sm">
                    {isInAppBrowser ? 
                      "Click the button below to launch MetaMask directly. If it doesn't open, you may need to install the MetaMask app first." :
                      "Click the button below to directly launch the MetaMask app from here. No need to switch browsers."}
                  </AlertDescription>
                </Alert>
              )}
            
              <Button
                className="w-full mt-2 bg-amber-600 hover:bg-amber-700 text-white dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-black font-medium text-base py-6"
                onClick={() => {
                  // For mobile devices, use our direct snap deeplink approach
                  if (isMobileDevice() && !hasMetaMaskExtension()) {
                    // Use the snap-specific deep link for mobile
                    openMetaMaskMobileForSnap();
                  } else {
                    // For desktop or mobile with extension, use normal connection
                    connectSnap();
                  }
                }}
                disabled={isInitializing || isReconnecting} 
                variant="default"
              >
                {isInitializing || isReconnecting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isReconnecting ? "Reconnecting..." : "Initializing MetaMask..."}
                  </>
                ) : connectionStatus === 'cached' ? (
                  <span className="flex items-center">
                    <svg width="20" height="20" viewBox="0 0 35 33" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-2">
                      <path d="M32.9582 1L19.8241 10.7183L22.2667 5.09833L32.9582 1Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M2.65881 1L15.6674 10.809L13.3471 5.09833L2.65881 1Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M28.2021 23.5091L24.7046 28.795L32.223 30.8167L34.3612 23.6283L28.2021 23.5091Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M1.25946 23.6283L3.38612 30.8167L10.8934 28.795L7.40737 23.5091L1.25946 23.6283Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10.4704 14.5149L8.39037 17.6092L15.82 17.9283L15.5663 9.96582L10.4704 14.5149Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M25.1411 14.5149L19.9766 9.87332L19.8241 17.9283L27.2426 17.6092L25.1411 14.5149Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10.8935 28.795L15.3758 26.6367L11.4889 23.6733L10.8935 28.795Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M20.2148 26.6367L24.7047 28.795L24.0983 23.6733L20.2148 26.6367Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M24.7047 28.7949L20.2148 26.6366L20.5813 29.4833L20.5501 30.7249L24.7047 28.7949Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10.8936 28.7949L15.0482 30.7249L15.0294 29.4833L15.3759 26.6366L10.8936 28.7949Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M19.8241 17.9283L20.2148 10.3991L22.2667 5.09833H13.3471L15.3758 10.3991L15.8201 17.9283L15.9527 20.3749L15.964 26.1874H19.6265L19.6452 20.3749L19.8241 17.9283Z" fill="white" stroke="white" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="ml-1">Reconnect MetaMask Snap</span>
                  </span>
                ) : isMobile && !isMetaMaskAvailable ? (
                  <span className="flex items-center">
                    <Smartphone className="mr-2 h-5 w-5" />
                    Open MetaMask App
                  </span>
                ) : (
                  <span className="flex items-center">
                    <svg width="20" height="20" viewBox="0 0 35 33" fill="none" xmlns="http://www.w3.org/2000/svg" className="mr-2">
                      <path d="M32.9582 1L19.8241 10.7183L22.2667 5.09833L32.9582 1Z" fill="#E17726" stroke="#E17726" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M2.65881 1L15.6674 10.809L13.3471 5.09833L2.65881 1Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M28.2021 23.5091L24.7046 28.795L32.223 30.8167L34.3612 23.6283L28.2021 23.5091Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M1.25946 23.6283L3.38612 30.8167L10.8934 28.795L7.40737 23.5091L1.25946 23.6283Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10.4704 14.5149L8.39037 17.6092L15.82 17.9283L15.5663 9.96582L10.4704 14.5149Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M25.1411 14.5149L19.9766 9.87332L19.8241 17.9283L27.2426 17.6092L25.1411 14.5149Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10.8935 28.795L15.3758 26.6367L11.4889 23.6733L10.8935 28.795Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M20.2148 26.6367L24.7047 28.795L24.0983 23.6733L20.2148 26.6367Z" fill="#E27625" stroke="#E27625" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M24.7047 28.7949L20.2148 26.6366L20.5813 29.4833L20.5501 30.7249L24.7047 28.7949Z" fill="#D5BFB2" stroke="#D5BFB2" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M10.8936 28.7949L15.0482 30.7249L15.0294 29.4833L15.3759 26.6366L10.8936 28.7949Z" fill="#D5BFB2" stroke="#D5BFB2" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                      <path d="M19.8241 17.9283L20.2148 10.3991L22.2667 5.09833H13.3471L15.3758 10.3991L15.8201 17.9283L15.9527 20.3749L15.964 26.1874H19.6265L19.6452 20.3749L19.8241 17.9283Z" fill="#F5841F" stroke="#F5841F" strokeWidth="0.25" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    {error ? "Retry Connection" : "Connect MetaMask Snap"}
                  </span>
                )}
              </Button>
            </>
          )}

          {!isMetaMaskAvailable && (
            <div className="flex justify-center">
              <a 
                href="https://metamask.io/download/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-sm text-primary underline underline-offset-4 hover:text-primary/80"
              >
                Download MetaMask
              </a>
            </div>
          )}
          
          {/* Troubleshooting tips */}
          {(error || (!isConnected && connectionStatus !== 'idle')) && (
            <div className="mt-2 text-xs text-muted-foreground space-y-1 p-2 border border-muted rounded-md">
              <p className="font-medium">Connection Tips:</p>
              <ul className="list-disc pl-4 space-y-1">
                {isMobile && !isMetaMaskAvailable ? (
                  <>
                    <li>Make sure you have the MetaMask app installed on your device</li>
                    <li>If the app doesn't open when you click the button, install MetaMask first</li>
                    <li>The button should directly launch MetaMask without leaving this app</li>
                    <li>After connecting in MetaMask, switch back to this app</li>
                  </>
                ) : (
                  <>
                    <li>Ensure MetaMask is unlocked in your browser</li>
                    <li>Check if you've approved the connection in MetaMask</li>
                    <li>Try refreshing the page if MetaMask is open but not responding</li>
                    {reconnectAttempts > 0 && <li>Check if the Dogecoin Snap is installed in MetaMask</li>}
                    {reconnectAttempts > 1 && <li>Try restarting your browser if issues persist</li>}
                  </>
                )}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {isConnected && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-6 w-6" />
              Import Existing Wallet
            </CardTitle>
            <CardDescription>
              Import your existing Dogecoin wallet using your seed phrase
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert className="bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-900">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              <AlertTitle className="text-yellow-700 dark:text-yellow-300">Security Warning</AlertTitle>
              <AlertDescription className="text-yellow-600 dark:text-yellow-400 text-sm">
                Never share your seed phrase with anyone. This site stores it securely in MetaMask and never transmits it.
              </AlertDescription>
            </Alert>
            
            <Input
              type="text"
              placeholder="Enter your seed phrase (usually 12 words separated by spaces)"
              value={seedPhrase}
              onChange={(e) => setSeedPhrase(e.target.value)}
            />
            <Button 
              className="w-full"
              onClick={handleImportWallet}
              disabled={isImporting || !seedPhrase.trim()}
            >
              {isImporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                "Import Wallet"
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}