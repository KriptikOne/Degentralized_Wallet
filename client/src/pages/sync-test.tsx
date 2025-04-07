/**
 * Wallet Sync Test Page
 * 
 * This page provides buttons to test wallet synchronization features
 * and displays logs of the synchronization process.
 */
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { triggerWalletSync } from '@/utils/connection-utils';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useSyncManager, SyncEvent } from '@/lib/wallet-sync-manager';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function SyncTestPage() {
  const [logs, setLogs] = useState<Array<{message: string, timestamp: number}>>([]);
  const [connected, setConnected] = useState<boolean>(false);
  const syncManager = useSyncManager();
  
  // Add a log message to the console
  const addLog = (message: string) => {
    setLogs(prevLogs => [
      { message, timestamp: Date.now() },
      ...prevLogs.slice(0, 99) // Keep only the last 100 logs
    ]);
  };
  
  // Run a full wallet sync
  const runFullSync = () => {
    addLog('🚀 Running full wallet sync test with CORRECT FLOW:');
    addLog('1. Balance retrieval');
    addLog('2. Update wallet indicator to green');
    addLog('3. Transaction history');
    addLog('4. DRC-20 tokens');
    addLog('5. Dunes tokens');
    console.log('==== MANUALLY TRIGGERED FULL WALLET SYNC ====');
    
    // Use setTimeout to make sure the log entry appears before sync logs
    setTimeout(() => {
      triggerWalletSync(true);
    }, 100);
  };
  
  // Run a critical data sync only
  const runCriticalSync = () => {
    addLog('🚀 Running critical data sync test with CORRECT FLOW:');
    addLog('1. Balance retrieval');
    addLog('2. Update wallet indicator to green');
    addLog('3. Transaction history');
    console.log('==== MANUALLY TRIGGERED CRITICAL WALLET SYNC ====');
    
    // Use setTimeout to make sure the log entry appears before sync logs
    setTimeout(() => {
      (window as any).testCriticalSync();
    }, 100);
  };
  
  // Clear the logs
  const clearLogs = () => {
    setLogs([]);
    addLog('Logs cleared');
  };
  
  // Run connection diagnostics
  const runDiagnostics = () => {
    addLog('🔍 Running connection diagnostics...');
    console.log('==== RUNNING CONNECTION DIAGNOSTICS ====');
    
    setTimeout(() => {
      if (typeof (window as any).checkConnectionStatus === 'function') {
        (window as any).checkConnectionStatus();
      } else {
        console.log('Diagnostic function not available');
        addLog('❌ Diagnostic function not available');
      }
    }, 100);
  };
  
  // Set up test functions in window
  useEffect(() => {
    // Register wallet testing functions globally
    (window as any).testWalletSync = () => {
      addLog('🔄 Starting full wallet sync test...');
      runFullSync();
    };
    
    (window as any).testCriticalSync = () => {
      addLog('🔄 Starting critical data sync test...');
      runCriticalSync();
    };
    
    (window as any).checkConnectionStatus = () => {
      addLog('🔍 Running connection status check...');
      runDiagnostics();
    };
    
    console.log('✅ Test functions registered and available in console:');
    console.log('- window.testWalletSync() - Test full wallet sync sequence');
    console.log('- window.testCriticalSync() - Test critical data sync');
    console.log('- window.checkConnectionStatus() - Check connection details');
    
    // Clean up on unmount
    return () => {
      delete (window as any).testWalletSync;
      delete (window as any).testCriticalSync;
      delete (window as any).checkConnectionStatus;
    };
  }, []);
  
  // Process console logs to display them in the UI
  useEffect(() => {
    // Keep a reference to the original console methods
    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;
    
    // Override console.log to capture messages
    console.log = (...args) => {
      // Call the original console.log
      originalLog(...args);
      
      // Format the log message
      const message = args.map(arg => {
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg);
          } catch (e) {
            return String(arg);
          }
        }
        return String(arg);
      }).join(' ');
      
      // Filter for wallet sync related logs (broader filter)
      if (message.includes('sync') || 
          message.includes('wallet') || 
          message.includes('fetch') || 
          message.includes('MetaMask') ||
          message.includes('connection') ||
          message.includes('connect') ||
          message.includes('balance') ||
          message.includes('address') ||
          message.includes('transaction') ||
          message.includes('Request') ||
          message.includes('ethereum') ||
          message.includes('🚨') ||
          message.includes('📊') ||
          message.includes('📥') ||
          message.includes('Step') ||
          message.includes('snap') ||
          message.includes('getAddress') ||
          message.includes('getBalance')) {
        addLog(message);
      }
    };
    
    // Also capture warnings
    console.warn = (...args) => {
      // Call the original console.warn
      originalWarn(...args);
      
      // Format the warning message
      const message = "⚠️ " + args.map(arg => {
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg);
          } catch (e) {
            return String(arg);
          }
        }
        return String(arg);
      }).join(' ');
      
      // Add all warnings to log
      addLog(message);
    };
    
    // Also capture errors
    console.error = (...args) => {
      // Call the original console.error
      originalError(...args);
      
      // Format the error message
      const message = "❌ " + args.map(arg => {
        if (typeof arg === 'object') {
          try {
            return JSON.stringify(arg);
          } catch (e) {
            return String(arg);
          }
        }
        return String(arg);
      }).join(' ');
      
      // Add all errors to log
      addLog(message);
    };
    
    // Check connection state
    const checkConnection = () => {
      const isConnected = localStorage.getItem('doge_metamask_connected') === 'true';
      setConnected(isConnected);
    };
    
    // Listen for connection state changes
    const handleConnectionUpdate = () => {
      checkConnection();
      addLog('Connection state changed');
    };
    
    // Subscribe to wallet sync events
    const handleSyncStarted = () => {
      addLog('📊 Wallet sync started');
    };
    
    const handleSyncCompleted = () => {
      addLog('✅ Wallet sync completed');
    };
    
    const handleSyncError = (error: Error) => {
      addLog(`❌ Wallet sync error: ${error.message}`);
    };
    
    // Register event listeners
    window.addEventListener('metamask_connection_updated', handleConnectionUpdate);
    syncManager.subscribe(SyncEvent.SYNC_STARTED, handleSyncStarted);
    syncManager.subscribe(SyncEvent.SYNC_COMPLETED, handleSyncCompleted);
    syncManager.subscribe(SyncEvent.SYNC_ERROR, handleSyncError);
    
    // Check initial connection state
    checkConnection();
    
    // Clean up
    return () => {
      console.log = originalLog;
      console.warn = originalWarn;
      console.error = originalError;
      window.removeEventListener('metamask_connection_updated', handleConnectionUpdate);
      // No need to unsubscribe from syncManager events as they return cleanup functions
    };
  }, [syncManager]);
  
  return (
    <div className="container mx-auto py-8">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Wallet Sync Test Dashboard</CardTitle>
          <CardDescription>
            Test and monitor wallet synchronization processes
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          <Alert className={`mb-4 ${connected ? 'bg-green-100' : 'bg-red-100'}`}>
            <AlertTitle>
              {connected ? '✅ Connected to MetaMask' : '❌ Not connected to MetaMask'}
            </AlertTitle>
            <AlertDescription>
              {connected 
                ? 'Wallet synchronization features are available' 
                : 'Connect to MetaMask to enable synchronization features'}
            </AlertDescription>
          </Alert>
          
          <div className="space-y-4 mb-6">
            <div className="p-4 rounded-md bg-gray-50">
              <h3 className="text-sm font-medium mb-2">Synchronization Flow</h3>
              <p className="text-xs mb-2">The wallet synchronization follows this exact sequence:</p>
              <ol className="text-xs list-decimal pl-5 space-y-1">
                <li>Fetch wallet address (internal preparation step)</li>
                <li>Fetch wallet balance</li>
                <li>Update wallet indicator to green (connected)</li>
                <li>Fetch transaction history</li>
                <li>Fetch DRC-20 tokens</li>
                <li>Fetch Dunes tokens</li>
              </ol>
              <div className="mt-3 pt-2 border-t border-gray-200">
                <h4 className="text-xs font-semibold">Common Errors Handled:</h4>
                <ul className="text-xs list-disc pl-5 space-y-1 mt-1">
                  <li>Retry logic for "undefined.reduce" errors in balance fetch</li>
                  <li>Recovery from "failed to respond in time" timeout errors</li>
                  <li>Fallback to cached data when live data cannot be fetched</li>
                  <li>Backoff strategy for repeated errors</li>
                </ul>
              </div>
              <div className="mt-3 pt-2 border-t border-gray-200">
                <h4 className="text-xs font-semibold text-blue-600">Mobile Testing Instructions:</h4>
                <ol className="text-xs list-decimal pl-5 space-y-1 mt-1">
                  <li>Connect your wallet with MetaMask mobile app</li>
                  <li>After connection, you should see the green wallet indicator</li>
                  <li>If you navigate away and return, the wallet should show the yellow (cached) state</li>
                  <li>Tap the "Connect Wallet" button to refresh connection</li>
                  <li>After reconnection, the indicator should turn green again</li>
                </ol>
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <Button onClick={runFullSync} variant="default">
                Run Full Sync
              </Button>
              <Button onClick={runCriticalSync} variant="outline">
                Run Critical Sync
              </Button>
              <Button onClick={runDiagnostics} variant="outline" className="bg-blue-50">
                Run Diagnostics
              </Button>
              <Button onClick={clearLogs} variant="secondary">
                Clear Logs
              </Button>
            </div>
          </div>
          
          <div className="border rounded-md p-2">
            <h3 className="font-medium mb-2">Sync Logs</h3>
            <ScrollArea className="h-[400px] w-full rounded-md border p-4">
              {logs.map((log, index) => (
                <div key={index} className="mb-1 text-sm font-mono break-words">
                  <span className="text-gray-500 mr-2">
                    {new Date(log.timestamp).toLocaleTimeString()}:
                  </span>
                  {log.message}
                </div>
              ))}
              {logs.length === 0 && (
                <p className="text-center text-gray-500 italic">No logs available</p>
              )}
            </ScrollArea>
          </div>
        </CardContent>
        
        <CardFooter className="flex justify-between">
          <p className="text-sm text-gray-500">
            Use the browser console for more detailed logs
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}