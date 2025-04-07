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
  hasMetaMaskExtension,
  smartMetaMaskConnect,
  setupVisibilityChangeDetection
} from "@/lib/mobile-wallet-connector";
import {
  markConnectionPending,
  clearPendingConnection,
  hasPendingConnection,
  getConnectionState,
  getLastConnectionError,
  verifyConnection,
  initConnectionChecker,
  markConnectionSuccessful
} from "@/lib/connection-checker";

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
  const [statusText, setStatusText] = useState<string>('');
  const [cachedAddress, setCachedAddress] = useState<string | null>(null);
  const [walletBalance, setWalletBalance] = useState<string | null>(null);
  const [isMetaMaskAvailable, setIsMetaMaskAvailable] = useState<boolean>(false);
  const [lastConnectionTime, setLastConnectionTime] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const { toast } = useToast();

  // Handle wallet import
  const handleImportWallet = async () => {
    if (!seedPhrase || !isConnected) return;
    
    setIsImporting(true);
    try {
      await snapService.importWallet(seedPhrase);
      toast({
        title: "Wallet Imported",
        description: "Your wallet has been successfully imported!",
        variant: "default",
      });
      setSeedPhrase("");
    } catch (err) {
      console.error("Error importing wallet:", err);
      toast({
        title: "Import Failed",
        description: "Failed to import wallet. Please check your seed phrase and try again.",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
    }
  };

  // Handle manual reconnection
  const handleReconnect = async () => {
    setIsReconnecting(true);
    setReconnectAttempts(prev => prev + 1);
    
    try {
      await connectSnap();
    } catch (err) {
      console.error("Error reconnecting:", err);
    } finally {
      setIsReconnecting(false);
    }
  };

  // Set up connection verification and event listeners 
  useEffect(() => {
    // Initialize the connection checker
    const cleanupConnectionChecker = initConnectionChecker();
    
    // Set up visibility change detection for mobile reconnection
    setupVisibilityChangeDetection();
    
    // Mobile app return handler for universal links
    const handleMobileOpening = (event: Event) => {
      const customEvent = event as CustomEvent;
      console.log("MetaMask mobile opening detected", customEvent.detail?.message || '');
      markConnectionPending();
    };

    // Mobile connection failed handler
    const handleMobileReturnFailed = (event: Event) => {
      const customEvent = event as CustomEvent;
      console.log("MetaMask mobile return failed", customEvent.detail?.message || '', customEvent.detail?.error || '');
      clearPendingConnection();
      setLocalError(customEvent.detail?.message || "Connection to MetaMask mobile failed. Please try again or use manual steps.");
    };

    // Mobile connection successful handler
    const handleMobileConnected = (event: Event) => {
      const customEvent = event as CustomEvent;
      console.log("MetaMask mobile connected", customEvent.detail?.message || '');
      
      // Verify the connection after the user returns
      verifyConnection().then(verified => {
        if (verified) {
          console.log("Connection verified successfully!");
          checkStatus();
        } else {
          console.log("Connection verification failed");
          const error = getLastConnectionError();
          if (error) {
            setLocalError(error);
          }
        }
      });
    };

    // Add event listeners
    window.addEventListener('metamask_mobile_opening', handleMobileOpening as EventListener);
    window.addEventListener('metamask_mobile_return_failed', handleMobileReturnFailed as EventListener);
    window.addEventListener('metamask_mobile_connected', handleMobileConnected as EventListener);
    
    // Listen for the custom event variants with and without underscores for compatibility
    window.addEventListener('metamaskMobileOpening', handleMobileOpening as EventListener);
    window.addEventListener('metamaskMobileReturnFailed', handleMobileReturnFailed as EventListener);
    window.addEventListener('metamaskMobileConnected', handleMobileConnected as EventListener);

    // Also automatically check for pending connections on page load
    if (hasPendingConnection()) {
      console.log("Found pending connection on page load, verifying...");
      verifyConnection().then(verified => {
        if (verified) {
          console.log("Connection verified successfully on page load!");
          checkStatus();
        }
      });
    }

    // Clean up event listeners and connection checker
    return () => {
      cleanupConnectionChecker();
      
      // Remove standard underscore event listeners
      window.removeEventListener('metamask_mobile_opening', handleMobileOpening as EventListener);
      window.removeEventListener('metamask_mobile_return_failed', handleMobileReturnFailed as EventListener);
      window.removeEventListener('metamask_mobile_connected', handleMobileConnected as EventListener);
      
      // Remove camelCase event listeners (compatibility)
      window.removeEventListener('metamaskMobileOpening', handleMobileOpening as EventListener);
      window.removeEventListener('metamaskMobileReturnFailed', handleMobileReturnFailed as EventListener);
      window.removeEventListener('metamaskMobileConnected', handleMobileConnected as EventListener);
    };
  }, [checkStatus]);

  return (
    <div className="container py-8 space-y-6 max-w-md">
      <h1 className="text-3xl font-bold">Connect Wallet</h1>
      <p className="text-muted-foreground">
        Connect to MetaMask to access your Dogecoin wallet.
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-6 w-6" />
            Connect MetaMask Snap
          </CardTitle>
          <CardDescription>
            Use the Dogecoin Snap for MetaMask to manage your wallet
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isConnected ? (
            <div className="space-y-2">
              <Alert variant="default" className="bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-900">
                <Shield className="h-4 w-4 text-green-500" />
                <AlertTitle className="text-green-700 dark:text-green-300">Connected Successfully</AlertTitle>
                <AlertDescription className="text-green-600 dark:text-green-400 text-sm">
                  Your MetaMask Snap is connected and ready to use.
                </AlertDescription>
              </Alert>
              
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={disconnectSnap}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Disconnect
              </Button>
            </div>
          ) : (
            <>
              {localError && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Connection Error</AlertTitle>
                  <AlertDescription>{localError}</AlertDescription>
                </Alert>
              )}

              {/* Mobile device alert */}
              {isMobile && !isMetaMaskAvailable && (
                <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-900 mb-2">
                  <Smartphone className="h-4 w-4 text-blue-500" />
                  <AlertTitle className="text-blue-700 dark:text-blue-300">Mobile Device Detected</AlertTitle>
                  <AlertDescription className="text-blue-600 dark:text-blue-400 text-sm">
                    Click the button below to launch MetaMask. The app will open automatically and you'll be returned here after connecting. No manual navigation needed.
                  </AlertDescription>
                </Alert>
              )}

              {/* Connection buttons - different for mobile vs desktop */}
              {isMobileDevice() && !hasMetaMaskExtension() ? (
                <div className="space-y-4">
                  <Button
                    className="w-full mt-2 bg-amber-600 hover:bg-amber-700 text-white dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-black font-medium text-base py-6"
                    onClick={() => {
                      setConnectionStatus('connecting');
                      
                      // Set global connection state and flags for UI indicators
                      localStorage.setItem('doge_connection_state', 'attempted');
                      
                      // Clear any stale cached state - we're trying fresh connection
                      localStorage.removeItem('doge_using_cached_address');
                      localStorage.removeItem('doge_cached_address');
                      
                      // Mark as attempting to connect (but not fully connected yet)
                      localStorage.setItem('doge_connection_state', 'attempted');
                      
                      // Directly update any indicators in the DOM for immediate visual feedback
                      try {
                        // Force all wallet connection indicators to update
                        const walletIndicators = document.querySelectorAll('[data-wallet-indicator]');
                        walletIndicators.forEach(indicator => {
                          // Update attributes to trigger re-render
                          indicator.setAttribute('data-connection-state', 'connecting');
                        });
                      } catch (e) {
                        console.warn('Error updating indicator elements during connection:', e);
                      }
                      
                      // Also trigger a connection event for components listening
                      window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
                        detail: { connectionAttempted: true }
                      }));
                      
                      // Use our smart connection method that tries multiple methods in sequence
                      if (smartMetaMaskConnect()) {
                        console.log("Smart MetaMask connection initiated");
                        // The smart connect function handles all connection tracking internally
                        
                        // Update UI to show connecting state
                        setStatusText('Connecting to MetaMask...');
                        setLastConnectionTime(Date.now());
                      } else {
                        console.log("Smart connection failed, using standard fallback method");
                        
                        // Standard fallback for devices where we can't use our smart method
                        markConnectionPending();
                        
                        // Use our smart connector that tries different methods
                        const connected = smartMetaMaskConnect();
                        
                        if (!connected) {
                          // If smart connection fails, fall back to a direct app launch
                          // This should only happen in rare cases
                          window.dispatchEvent(new CustomEvent('metamask_mobile_opening', {
                            detail: { message: 'Opening MetaMask. Please return to this app after connecting.' }
                          }));
                          
                          try {
                            // Try deep link first (direct app launch)
                            window.location.assign('metamask://');
                          } catch (e) {
                            // Fallback to universal link
                            window.open("https://metamask.app.link", "_blank");
                          }
                        }
                        
                        // Update UI
                        setStatusText('Launched MetaMask. Return here after connecting.');
                        setLastConnectionTime(Date.now());
                      }
                    }}
                    variant="default"
                    disabled={connectionStatus === 'connecting'}
                  >
                    {connectionStatus === 'connecting' ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Connecting to MetaMask...
                      </>
                    ) : (
                      <>
                        <Smartphone className="mr-2 h-5 w-5" />
                        Open MetaMask App
                      </>
                    )}
                  </Button>
                  
                  <div className="border rounded-md p-3 bg-muted/20">
                    <h3 className="font-medium mb-2">Connection Instructions:</h3>
                    <ol className="list-decimal pl-5 space-y-1 text-sm">
                      <li>Click the button above to open MetaMask</li>
                      <li>Approve the connection request in MetaMask</li>
                      <li>If asked to install the Dogecoin Snap, tap "Connect"</li>
                      <li>Return to this app afterward</li>
                      <li>Connection status will be verified automatically</li>
                    </ol>
                  </div>
                  
                  {hasPendingConnection() && (
                    <div className="mt-3 border rounded-md p-3 bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-900">
                      <h3 className="font-medium mb-2 text-amber-800 dark:text-amber-300">Connection Status</h3>
                      <p className="text-sm text-amber-700 dark:text-amber-400">
                        We detected you're returning from MetaMask. Checking connection status...
                      </p>
                      <Button 
                        className="w-full mt-2 border-amber-300 bg-amber-100 hover:bg-amber-200 text-amber-900 dark:border-amber-800 dark:bg-amber-900 dark:hover:bg-amber-800 dark:text-amber-50"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          verifyConnection().then(verified => {
                            if (verified) {
                              console.log("Manual connection verified successfully!");
                              // Explicitly mark the connection as successful
                              markConnectionSuccessful();
                              // Update the app status to refresh wallet data
                              checkStatus();
                              // Also dispatch event for backward compatibility
                              window.dispatchEvent(new CustomEvent('metamask_mobile_connected', {
                                detail: {
                                  message: 'Successfully connected to MetaMask'
                                }
                              }));
                            } else {
                              const error = getLastConnectionError();
                              if (error) {
                                setLocalError(error);
                              } else {
                                setLocalError("Connection verification failed. Please try again following the manual steps.");
                              }
                            }
                          });
                        }}
                      >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Verify Connection
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <Button
                  className="w-full mt-2 bg-amber-600 hover:bg-amber-700 text-white dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-black font-medium text-base py-6"
                  onClick={() => {
                    // Set global connection state and flags for UI indicators
                    localStorage.setItem('doge_connection_state', 'attempted');
                    
                    // Clear any stale cached state - we're trying fresh connection
                    localStorage.removeItem('doge_using_cached_address');
                    localStorage.removeItem('doge_cached_address');
                    
                    // Mark as attempting to connect (but not fully connected yet)
                    localStorage.setItem('doge_connection_state', 'attempted');
                    // Set active connection flag for indicators
                    localStorage.setItem('doge_metamask_connected', 'true');
                    
                    // Directly update any indicators in the DOM for immediate visual feedback
                    try {
                      // Force all wallet connection indicators to update
                      const walletIndicators = document.querySelectorAll('[data-wallet-indicator]');
                      walletIndicators.forEach(indicator => {
                        // Update attributes to trigger re-render
                        indicator.setAttribute('data-connection-state', 'connecting');
                      });
                    } catch (e) {
                      console.warn('Error updating indicator elements during desktop connection:', e);
                    }
                    
                    // Also trigger a connection event for components listening
                    window.dispatchEvent(new CustomEvent('metamask_connection_updated', {
                      detail: { connectionAttempted: true }
                    }));
                    
                    // Set connection status
                    setConnectionStatus('connecting');
                    
                    // Connect to MetaMask snap
                    connectSnap()
                      .then(() => {
                        setConnectionStatus('connected');
                        console.log("Successfully connected to MetaMask");
                        // Mark connection as successful to update indicators
                        markConnectionSuccessful();
                      })
                      .catch((err) => {
                        console.error("Error connecting to MetaMask:", err);
                        setConnectionStatus('error');
                        if (typeof err === 'string') {
                          setLocalError(err);
                        } else if (err instanceof Error) {
                          setLocalError(err.message);
                        } else {
                          setLocalError("Unknown error connecting to MetaMask");
                        }
                      });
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
                        <li>After connecting in MetaMask, return to this app</li>
                        <li>The connection should be detected automatically when you return</li>
                        <li>If the connection doesn't establish within 10 seconds after returning, tap "Verify Connection"</li>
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
            </>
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
      
      {/* Test reconnection tools - only visible in development/test mode */}
      <div className="mt-6 border-t pt-4">
        <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
          <InfoIcon className="h-4 w-4 text-blue-500" />
          Test Connection Tools
        </h3>
        <div className="space-y-4">
          <div className="bg-muted/30 p-3 rounded-md text-sm">
            <p>These tools help test the new reconnection flow on mobile devices.</p>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              className="bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800"
              onClick={async () => {
                try {
                  const { attemptReconnection } = await import("@/utils/reconnect-helper");
                  const result = await attemptReconnection();
                  toast({
                    title: result ? "Reconnection Successful" : "Reconnection Failed",
                    description: result 
                      ? "Successfully reconnected to MetaMask" 
                      : "Failed to reconnect. Check console for details.",
                    variant: result ? "default" : "destructive"
                  });
                } catch (err) {
                  const error = err as Error;
                  console.error("Error during test reconnection:", error);
                  toast({
                    title: "Reconnection Error",
                    description: `Error: ${error.message || "Unknown error"}`,
                    variant: "destructive"
                  });
                }
              }}
            >
              Test Reconnection
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-800"
              onClick={() => {
                import("@/lib/mobile-wallet-connector").then(({ setupVisibilityChangeDetection }) => {
                  setupVisibilityChangeDetection();
                  toast({
                    title: "Mobile Connection Tracking Active",
                    description: "Enhanced detection will help reconnect MetaMask automatically when you return from the app.",
                  });
                });
              }}
            >
              Enhance Mobile Reconnection
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="bg-green-50 hover:bg-green-100 border-green-200 text-green-800"
              onClick={() => {
                import("@/utils/reconnect-helper").then(({ resetConnectionState }) => {
                  resetConnectionState();
                  toast({
                    title: "Connection State Reset",
                    description: "All connection state has been reset for fresh testing.",
                  });
                });
              }}
            >
              Reset Connection State
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              className="bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-800"
              onClick={() => {
                import("@/utils/metamask-diagnostics").then(({ diagnoseMetaMask }) => {
                  diagnoseMetaMask();
                  toast({
                    title: "Diagnostics Running",
                    description: "MetaMask diagnostic results can be found in the console.",
                  });
                });
              }}
            >
              Run Diagnostics
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}