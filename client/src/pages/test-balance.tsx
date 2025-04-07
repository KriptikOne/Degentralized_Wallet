import { useEffect, useState } from 'react';
// Import UI components
import { Button } from '@/components/ui/button';
import { snapService } from '@/lib/snap-service';
import { useToast } from '@/hooks/use-toast';

export function TestBalance() {
  const [address, setAddress] = useState<string>('');
  const [balance, setBalance] = useState<string>('');
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Test our connection to MetaMask + Kobosu snap
  async function testConnection() {
    setIsConnecting(true);
    setError(null);
    try {
      await snapService.connectSnap();
      toast({
        title: "Connected to MetaMask",
        description: "Successfully connected to Kobosu snap",
      });
      return true;
    } catch (err) {
      console.error("Connection error:", err);
      setError(`Connection error: ${err instanceof Error ? err.message : String(err)}`);
      toast({
        title: "Connection Failed",
        description: "Could not connect to MetaMask Kobosu snap",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsConnecting(false);
    }
  }

  // Test getting balance
  async function fetchBalance() {
    setIsLoading(true);
    setError(null);
    try {
      const balanceResult = await snapService.getBalance();
      console.log("Balance result:", balanceResult);
      setBalance(balanceResult || 'Error: No balance returned');
      toast({
        title: "Balance Retrieved",
        description: `Balance: ${balanceResult} DOGE`,
      });
    } catch (err) {
      console.error("Balance fetch error:", err);
      setError(`Balance error: ${err instanceof Error ? err.message : String(err)}`);
      toast({
        title: "Balance Fetch Failed",
        description: "Could not retrieve balance from Kobosu snap",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }
  
  // Test using direct API call with multiple parameter formats
  async function testDirectApiCall() {
    setIsLoading(true);
    setError(null);
    try {
      // Get Ethereum object from window
      const { ethereum } = window;
      if (!ethereum) {
        throw new Error("MetaMask is not installed");
      }
      
      // First connect if needed and wait
      await testConnection();
      
      // Wait 3 seconds before making API request to avoid throttling
      toast({
        title: "Waiting for throttle period",
        description: "Waiting 3 seconds to avoid MetaMask throttling...",
      });
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Clear any existing requests that might be pending
      localStorage.setItem('doge_last_balance_request', '0');
      
      // Try multiple approaches to get the balance
      toast({
        title: "Trying multiple API formats",
        description: "Testing different parameter formats to find working one...",
      });
      
      // Try approach 1: Standard format with object parameter
      try {
        const balance1 = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: "npm:@doggyfi-official/kobosu",
            request: { 
              method: "doge_getBalance", 
              params: { addressIndex: 0 }
            },
          },
        });
        
        if (balance1) {
          setBalance(String(balance1) || 'Error: No balance returned');
          toast({
            title: "Format 1 Success",
            description: `Balance from standard format: ${balance1} DOGE`,
          });
          return;
        }
      } catch (err1) {
        console.warn("Format 1 failed:", err1);
      }
      
      // Try approach 2: Direct number parameter
      try {
        toast({
          title: "Trying Format 2", 
          description: "Using direct number parameter"
        });
        
        const balance2 = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: "npm:@doggyfi-official/kobosu",
            request: { 
              method: "doge_getBalance", 
              params: 0
            },
          },
        });
        
        if (balance2) {
          setBalance(String(balance2) || 'Error: No balance returned');
          toast({
            title: "Format 2 Success",
            description: `Balance from direct number format: ${balance2} DOGE`,
          });
          return;
        }
      } catch (err2) {
        console.warn("Format 2 failed:", err2);
      }
      
      // Try approach 3: Array parameter format
      try {
        toast({
          title: "Trying Format 3", 
          description: "Using array parameter format"
        });
        
        const balance3 = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: "npm:@doggyfi-official/kobosu",
            request: { 
              method: "doge_getBalance", 
              params: [0]
            },
          },
        });
        
        if (balance3) {
          setBalance(String(balance3) || 'Error: No balance returned');
          toast({
            title: "Format 3 Success",
            description: `Balance from array parameter format: ${balance3} DOGE`,
          });
          return;
        }
      } catch (err3) {
        console.warn("Format 3 failed:", err3);
      }
      
      // Try approach 4: Empty parameters
      try {
        toast({
          title: "Trying Format 4", 
          description: "Using no parameters"
        });
        
        const balance4 = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: "npm:@doggyfi-official/kobosu",
            request: { 
              method: "doge_getBalance", 
              // No params at all
            },
          },
        });
        
        if (balance4) {
          setBalance(String(balance4) || 'Error: No balance returned');
          toast({
            title: "Format 4 Success",
            description: `Balance without params: ${balance4} DOGE`,
          });
          return;
        }
      } catch (err4) {
        console.warn("Format 4 failed:", err4);
      }
      
      // Try approach 5: Empty object parameters
      try {
        toast({
          title: "Trying Format 5", 
          description: "Using empty object as parameters"
        });
        
        const balance5 = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: "npm:@doggyfi-official/kobosu",
            request: { 
              method: "doge_getBalance", 
              params: {}
            },
          },
        });
        
        if (balance5) {
          setBalance(String(balance5) || 'Error: No balance returned');
          toast({
            title: "Format 5 Success",
            description: `Balance with empty params: ${balance5} DOGE`,
          });
          return;
        }
      } catch (err5) {
        console.warn("Format 5 failed:", err5);
      }
      
      // Try approach 6: Use addressParams type format 
      try {
        toast({
          title: "Trying Format 6", 
          description: "Using addressParams type formatting"
        });
        
        const balance6 = await ethereum.request({
          method: "wallet_invokeSnap",
          params: {
            snapId: "npm:@doggyfi-official/kobosu",
            request: { 
              method: "doge_getBalance", 
              params: { 
                addressIndex: 0 
              }
            },
          },
        });
        
        if (balance6) {
          setBalance(String(balance6) || 'Error: No balance returned');
          toast({
            title: "Format 6 Success",
            description: `Balance with addressParams: ${balance6} DOGE`,
          });
          return;
        }
      } catch (err6) {
        console.warn("Format 6 failed:", err6);
      }
      
      // If we get here, all approaches failed
      throw new Error("All parameter formats failed to retrieve balance");
      
    } catch (err) {
      console.error("Direct API call error:", err);
      setError(`Direct API error: ${err instanceof Error ? err.message : String(err)}`);
      toast({
        title: "Direct API Call Failed",
        description: "Could not retrieve balance with any parameter format",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }
  
  // Reset all MetaMask connection state and clear cached data
  async function resetWalletState() {
    setIsLoading(true);
    setError(null);
    try {
      // Clear all localStorage data related to wallet connections
      const keysToRemove = [
        'doge_metamask_connected',
        'doge_cached_address',
        'doge_using_cached_address',
        'doge_last_balance_request',
        'doge_balance_updated',
        'doge_disconnected_address',
        'doge_disconnected_at',
        'doge_connection_state',
        'doge_mm_disconnection_timestamp'
      ];
      
      keysToRemove.forEach(key => localStorage.removeItem(key));
      
      // Reset the snap service
      snapService.resetCache(false);
      
      // Reset UI state
      setAddress('');
      setBalance('');
      
      toast({
        title: "Wallet State Reset",
        description: "All connection data has been cleared. You can now reconnect.",
      });
      
      console.log("Application state has been completely reset");
    } catch (err) {
      console.error("Reset error:", err);
      setError(`Reset error: ${err instanceof Error ? err.message : String(err)}`);
      toast({
        title: "Reset Failed",
        description: "Could not fully reset application state",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Test getting address
  async function fetchAddress() {
    setIsLoading(true);
    setError(null);
    try {
      const addressResult = await snapService.getAddress();
      console.log("Address result:", addressResult);
      setAddress(addressResult || 'Error: No address returned');
      toast({
        title: "Address Retrieved",
        description: `Address: ${addressResult.substring(0, 10)}...`,
      });
    } catch (err) {
      console.error("Address fetch error:", err);
      setError(`Address error: ${err instanceof Error ? err.message : String(err)}`);
      toast({
        title: "Address Fetch Failed",
        description: "Could not retrieve address from Kobosu snap",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Run all tests in sequence
  async function runAllTests() {
    setIsLoading(true);
    setError(null);
    try {
      const isConnected = await testConnection();
      if (!isConnected) return;
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      await fetchAddress();
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      await fetchBalance();
      
      toast({
        title: "All Tests Completed",
        description: "Connection, address, and balance tests completed",
      });
    } catch (err) {
      console.error("Test sequence error:", err);
      setError(`Test sequence error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6">Balance API Tests</h1>
      
      <div className="grid gap-6 mb-8">
        <div className="p-6 bg-card rounded-lg shadow-lg">
          <h2 className="text-xl font-semibold mb-4">Test Results</h2>
          <div className="space-y-2">
            <p><strong>Address:</strong> {address || 'Not fetched yet'}</p>
            <p><strong>Balance:</strong> {balance || 'Not fetched yet'} {balance ? 'DOGE' : ''}</p>
            {error && (
              <div className="p-3 bg-destructive/10 text-destructive rounded">
                <p className="font-medium">Error:</p>
                <p className="whitespace-pre-wrap break-all">{error}</p>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex flex-wrap gap-3">
          <Button onClick={testConnection} disabled={isConnecting || isLoading}>
            {isConnecting ? 'Connecting...' : 'Connect to MetaMask'}
          </Button>
          <Button onClick={fetchAddress} disabled={isConnecting || isLoading}>
            Get Address
          </Button>
          <Button onClick={fetchBalance} disabled={isConnecting || isLoading}>
            Get Balance
          </Button>
          <Button 
            variant="secondary"
            onClick={testDirectApiCall} 
            disabled={isConnecting || isLoading}
          >
            Test Direct API Call
          </Button>
          <Button 
            variant="outline"
            onClick={resetWalletState} 
            disabled={isConnecting || isLoading}
            className="border-destructive text-destructive hover:bg-destructive/10"
          >
            Reset Wallet State
          </Button>
          <Button 
            variant="default" 
            className="bg-primary text-primary-foreground" 
            onClick={runAllTests} 
            disabled={isConnecting || isLoading}
          >
            {isLoading ? 'Running Tests...' : 'Run All Tests'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default TestBalance;