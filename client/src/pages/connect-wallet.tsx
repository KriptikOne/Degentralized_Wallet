import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useMetaMaskSnap } from "@/hooks/use-metamask-snap";
import { AlertTriangle, Download, Loader2, RefreshCw, Shield, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { snapService } from "@/lib/snap-service";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function ConnectWallet() {
  const { isConnected, isInstalled, error, isInitializing, connectSnap, disconnectSnap } = useMetaMaskSnap();
  const [seedPhrase, setSeedPhrase] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [cachedAddress, setCachedAddress] = useState<string | null>(null);
  const { toast } = useToast();

  // Check for cached address on page load
  useEffect(() => {
    const savedAddress = localStorage.getItem('doge_cached_address');
    if (savedAddress) {
      setCachedAddress(savedAddress);
    }
  }, []);
  
  // Auto-reconnect logic
  useEffect(() => {
    if (error && !isConnected && reconnectAttempts < 3 && !isReconnecting) {
      const attemptReconnect = async () => {
        setIsReconnecting(true);
        setConnectionStatus('connecting');
        console.log(`Attempting auto-reconnect (attempt ${reconnectAttempts + 1}/3)...`);
        
        try {
          // First try to disconnect (cleanup) then reconnect
          await disconnectSnap();
          // Small delay before reconnecting
          await new Promise(resolve => setTimeout(resolve, 1000));
          await connectSnap();
          
          // Verify connection by requesting address
          try {
            const address = await snapService.getAddress();
            if (address) {
              console.log("Reconnection successful, address verified:", address);
              setConnectionStatus('connected');
              // Reset reconnect attempts on success
              setReconnectAttempts(0);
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
      }, 2000);
      
      return () => clearTimeout(timer);
    }
  }, [error, isConnected, reconnectAttempts, isReconnecting, connectSnap, disconnectSnap]);
  
  // Update connection status based on isConnected
  useEffect(() => {
    if (isConnected) {
      setConnectionStatus('connected');
    } else if (error) {
      setConnectionStatus('error');
    } else if (isInitializing) {
      setConnectionStatus('connecting');
    }
  }, [isConnected, error, isInitializing]);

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
          {connectionStatus === 'connected' && (
            <Alert className="bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-900">
              <Shield className="h-4 w-4 text-green-500" />
              <AlertTitle className="text-green-700 dark:text-green-300">Connected</AlertTitle>
              <AlertDescription className="text-green-600 dark:text-green-400 text-sm">
                Your wallet is connected and ready to use
              </AlertDescription>
            </Alert>
          )}
          
          {connectionStatus === 'connecting' && (
            <Alert className="bg-yellow-50 border-yellow-200 dark:bg-yellow-950 dark:border-yellow-900">
              <Loader2 className="h-4 w-4 text-yellow-500 animate-spin" />
              <AlertTitle className="text-yellow-700 dark:text-yellow-300">Connecting...</AlertTitle>
              <AlertDescription className="text-yellow-600 dark:text-yellow-400 text-sm">
                {isReconnecting 
                  ? `Reconnection attempt ${reconnectAttempts + 1}/3 in progress...` 
                  : "Establishing connection to MetaMask..."}
              </AlertDescription>
            </Alert>
          )}
          
          {error && (
            <Alert className="bg-red-50 border-red-200 dark:bg-red-950 dark:border-red-900">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <AlertTitle className="text-red-700 dark:text-red-300">Connection Error</AlertTitle>
              <AlertDescription className="text-red-600 dark:text-red-400 text-sm space-y-2">
                <p>{error}</p>
                {reconnectAttempts >= 3 && (
                  <p className="text-xs">Auto-reconnect failed after multiple attempts. Please try manually reconnecting.</p>
                )}
              </AlertDescription>
            </Alert>
          )}
          
          {/* Cached address indicator */}
          {cachedAddress && !isConnected && (
            <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-900">
              <RefreshCw className="h-4 w-4 text-blue-500" />
              <AlertTitle className="text-blue-700 dark:text-blue-300">Cached Wallet Data Available</AlertTitle>
              <AlertDescription className="text-blue-600 dark:text-blue-400 text-sm">
                <p>Address: {cachedAddress.substring(0, 10)}...</p>
                <p className="text-xs mt-1">Reconnect to access your wallet</p>
              </AlertDescription>
            </Alert>
          )}

          {/* Connect/Disconnect button */}
          <Button
            className="w-full"
            onClick={isConnected ? disconnectSnap : connectSnap}
            disabled={isInitializing || isReconnecting}
          >
            {isInitializing || isReconnecting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {isReconnecting ? "Reconnecting..." : "Initializing MetaMask..."}
              </>
            ) : isConnected ? (
              "Disconnect MetaMask"
            ) : !isInstalled && !error ? (
              "Connect MetaMask"
            ) : (
              <>
                {error ? "Retry Connection" : "Connect MetaMask"}
              </>
            )}
          </Button>

          {!isInstalled && !isInitializing && !error && (
            <p className="text-sm text-muted-foreground text-center">
              Please install MetaMask and the Dogecoin Snap to continue
            </p>
          )}
          
          {/* Connection details when connected */}
          {isConnected && cachedAddress && (
            <div className="mt-4 p-3 bg-muted/50 rounded-md">
              <p className="text-sm font-medium">Connected Address</p>
              <p className="text-xs font-mono break-all mt-1">{cachedAddress}</p>
            </div>
          )}
          
          {/* Troubleshooting tips */}
          {error && reconnectAttempts >= 2 && (
            <div className="mt-2 text-xs text-muted-foreground space-y-1">
              <p className="font-medium">Troubleshooting Tips:</p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Ensure MetaMask is unlocked</li>
                <li>Try refreshing the page</li>
                <li>Check if the Dogecoin Snap is installed in MetaMask</li>
                <li>Try disconnecting and reconnecting manually</li>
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
              placeholder="Enter your seed phrase"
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